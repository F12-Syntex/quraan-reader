import { parseWordKey } from '@/lib/quran/meta';
import type { VerseKey, WordKey } from '@/lib/quran/types';
import { db, type MistakeEvent, type Session, type SessionRange } from './schema';
import { cleanRange, dayKey, isPage, isSessionRange, isWordKey } from './validate';

/** A session idle for longer than this is finished by reconcileActiveSession. */
export const SESSION_IDLE_MS = 30 * 60 * 1000;

const PERSIST_KEY = 'persistence';

/** A write aimed at a session that has ended (or does not exist). Nothing was written. */
export class SessionClosedError extends Error {
  constructor(sessionId: string) {
    super(`Session ${sessionId} has ended`);
    this.name = 'SessionClosedError';
  }
}

function newId(): string {
  return crypto.randomUUID();
}

function buildEvent(i: {
  wordKey: WordKey;
  page: number;
  sessionId: string | null;
  at: number;
  note?: string;
  type?: string;
}): MistakeEvent {
  if (!isWordKey(i.wordKey)) throw new RangeError(`Invalid word key ${String(i.wordKey)}`);
  if (!isPage(i.page)) throw new RangeError(`Invalid page ${String(i.page)}`);
  const { surah, ayah, word } = parseWordKey(i.wordKey);
  const e: MistakeEvent = {
    id: newId(),
    wordKey: i.wordKey,
    verseKey: `${surah}:${ayah}` as VerseKey,
    surah,
    ayah,
    word,
    page: i.page,
    sessionId: i.sessionId,
    at: i.at,
    day: dayKey(i.at),
  };
  if (i.note !== undefined) e.note = i.note;
  if (i.type !== undefined) e.type = i.type;
  return e;
}

/**
 * Inside an rw transaction over sessions: marks activity on the session a mark is written to.
 * Marks are only ever attached to an active session; anything else throws SessionClosedError, so
 * the whole write rolls back (e.g. a tap racing a Finish from another tab).
 */
async function bumpSession(sessionId: string, at: number, page?: number): Promise<Session> {
  const s = await db.sessions.get(sessionId);
  if (!s || s.endedAt !== null) throw new SessionClosedError(sessionId);
  const pages = page !== undefined && isPage(page) && !s.pages.includes(page) ? [...s.pages, page].sort((a, b) => a - b) : s.pages;
  const lastActiveAt = Math.max(s.lastActiveAt, at);
  await db.sessions.update(sessionId, { lastActiveAt, pages });
  return { ...s, lastActiveAt, pages };
}

export async function markMistake(i: {
  wordKey: WordKey;
  page: number;
  sessionId?: string | null;
  note?: string;
  type?: string;
  at?: number;
}): Promise<MistakeEvent> {
  const sessionId = i.sessionId ?? null;
  const e = buildEvent({ wordKey: i.wordKey, page: i.page, sessionId, at: i.at ?? Date.now(), note: i.note, type: i.type });
  await db.transaction('rw', db.mistakes, db.sessions, async () => {
    if (sessionId !== null) await bumpSession(sessionId, e.at);
    await db.mistakes.add(e);
  });
  afterWrite();
  return e;
}

export async function undoMistake(id: string): Promise<void> {
  await db.mistakes.delete(id);
}

/**
 * In a session every tap is a mark: adds one event for wordKey (the same word can be marked
 * several times in one session) and returns it with the word's count in this session, read inside
 * the same transaction so fast taps never report a stale count.
 */
export async function addSessionMistake(
  wordKey: WordKey,
  page: number,
  sessionId: string,
): Promise<{ event: MistakeEvent; count: number }> {
  const at = Date.now();
  const event = buildEvent({ wordKey, page, sessionId, at });
  const count = await db.transaction('rw', db.mistakes, db.sessions, async () => {
    await bumpSession(sessionId, at);
    await db.mistakes.add(event);
    return db.mistakes.where('wordKey').equals(wordKey).filter((e) => e.sessionId === sessionId).count();
  });
  afterWrite();
  return { event, count };
}

/** Deletes the latest mark of wordKey in that session (the live session's mistake list); null if none. */
export async function removeLatestSessionMistake(wordKey: WordKey, sessionId: string): Promise<MistakeEvent | null> {
  return db.transaction('rw', db.mistakes, async () => {
    const rows = await db.mistakes.where('wordKey').equals(wordKey).filter((e) => e.sessionId === sessionId).toArray();
    if (rows.length === 0) return null;
    const latest = rows.reduce((a, b) => (b.at > a.at || (b.at === a.at && b.id > a.id) ? b : a));
    await db.mistakes.delete(latest.id);
    return latest;
  });
}

/**
 * Adds one event per word not already marked in this session (duplicates in the input count once).
 * With sessionId null only input duplicates are skipped. All-or-nothing. Returns the added events.
 */
export async function markRange(words: { wordKey: WordKey; page: number }[], sessionId: string | null): Promise<MistakeEvent[]> {
  const at = Date.now();
  // validate everything before writing anything
  const unique: { wordKey: WordKey; page: number }[] = [];
  const seen = new Set<WordKey>();
  for (const w of words) {
    buildEvent({ wordKey: w.wordKey, page: w.page, sessionId, at });
    if (seen.has(w.wordKey)) continue;
    seen.add(w.wordKey);
    unique.push(w);
  }
  return db.transaction('rw', db.mistakes, db.sessions, async () => {
    let already = new Set<WordKey>();
    if (sessionId !== null) {
      await bumpSession(sessionId, at);
      const rows = await db.mistakes.where('sessionId').equals(sessionId).toArray();
      already = new Set(rows.map((r) => r.wordKey));
    }
    const added = unique
      .filter((w) => !already.has(w.wordKey))
      .map((w) => buildEvent({ wordKey: w.wordKey, page: w.page, sessionId, at }));
    if (added.length) await db.mistakes.bulkAdd(added);
    return added;
  }).then((added) => {
    if (added.length) afterWrite();
    return added;
  });
}

export async function deleteMistakes(ids: string[]): Promise<void> {
  if (!ids.length) return;
  await db.transaction('rw', db.mistakes, async () => {
    await db.mistakes.bulkDelete(ids);
  });
}

/** Deletes all events of a word; returns the deleted rows (for Undo with restoreMistakes). */
export async function removeWordMistakes(wordKey: WordKey): Promise<MistakeEvent[]> {
  return db.transaction('rw', db.mistakes, async () => {
    const rows = await db.mistakes.where('wordKey').equals(wordKey).toArray();
    await db.mistakes.bulkDelete(rows.map((r) => r.id));
    return rows;
  });
}

/** Puts deleted rows back exactly as they were (Undo). Rows whose id exists again are skipped. */
export async function restoreMistakes(rows: MistakeEvent[]): Promise<number> {
  if (!rows.length) return 0;
  return db.transaction('rw', db.mistakes, async () => {
    const existing = await db.mistakes.bulkGet(rows.map((r) => r.id));
    const fresh = rows.filter((_, i) => existing[i] === undefined);
    if (fresh.length) await db.mistakes.bulkAdd(fresh);
    return fresh.length;
  });
}

async function activeSessions(): Promise<Session[]> {
  return db.sessions.filter((s) => s.endedAt === null).toArray();
}

/** End time for a session being closed: its last activity if it went idle, otherwise `now`. */
function closingTime(s: Session, now: number): number {
  const end = now - s.lastActiveAt > SESSION_IDLE_MS ? s.lastActiveAt : now;
  return Math.max(s.startedAt, end);
}

/** Starts a new session, finishing any active one first. */
export async function startSession(i?: { range?: SessionRange | null; label?: string }): Promise<Session> {
  const range = i?.range ?? null;
  if (range !== null && !isSessionRange(range)) throw new RangeError('Invalid session range');
  const label = i?.label?.trim() || undefined;
  const now = Date.now();
  const s: Session = {
    id: newId(),
    startedAt: now,
    endedAt: null,
    lastActiveAt: now,
    day: dayKey(now),
    range: range ? cleanRange(range) : null,
    pages: [],
  };
  if (label) s.label = label;
  await db.transaction('rw', db.sessions, async () => {
    for (const a of await activeSessions()) await db.sessions.update(a.id, { endedAt: closingTime(a, now) });
    await db.sessions.add(s);
  });
  afterWrite();
  return s;
}

export async function finishSession(id: string, endedAt?: number): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    const s = await db.sessions.get(id);
    if (!s) throw new Error(`Unknown session ${id}`);
    if (s.endedAt !== null) return;
    const end = Math.max(s.startedAt, endedAt ?? Date.now());
    await db.sessions.update(id, { endedAt: end, lastActiveAt: Math.max(s.lastActiveAt, Math.min(end, Date.now())) });
  });
}

/**
 * lastActiveAt = now; adds the page to the session's pages. No-op for finished sessions and for a
 * session idle past SESSION_IDLE_MS: touching that one would stretch it over the idle time
 * (reconcileActiveSession / the reader's keep-alive close it at its last activity instead).
 */
export async function touchSession(id: string, page?: number): Promise<void> {
  const now = Date.now();
  await db.transaction('rw', db.sessions, async () => {
    const s = await db.sessions.get(id);
    if (!s || s.endedAt !== null || now - s.lastActiveAt > SESSION_IDLE_MS) return;
    await bumpSession(id, now, page);
  });
}

export async function renameSession(id: string, label: string): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    const s = await db.sessions.get(id);
    if (!s) throw new Error(`Unknown session ${id}`);
    const trimmed = label.trim();
    if (trimmed) await db.sessions.update(id, { label: trimmed });
    else await db.sessions.update(id, { label: undefined });
  });
}

/**
 * Deletes a session. deleteMistakes=false (the UI default) KEEPS its events with sessionId = null;
 * deleteMistakes=true removes exactly that session's events.
 */
export async function deleteSession(id: string, opts: { deleteMistakes: boolean }): Promise<void> {
  await db.transaction('rw', db.sessions, db.mistakes, async () => {
    const events = db.mistakes.where('sessionId').equals(id);
    if (opts.deleteMistakes) await events.delete();
    else await events.modify({ sessionId: null });
    await db.sessions.delete(id);
  });
}

/**
 * Called once on app start: an active session idle for more than 30 min is finished with
 * endedAt = lastActiveAt. If several are active (should not happen), only the newest may stay open.
 */
export async function reconcileActiveSession(now: number = Date.now()): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    const active = (await activeSessions()).sort((a, b) => b.startedAt - a.startedAt);
    for (const [i, s] of active.entries()) {
      const idle = now - s.lastActiveAt > SESSION_IDLE_MS;
      if (idle) await db.sessions.update(s.id, { endedAt: Math.max(s.startedAt, s.lastActiveAt) });
      else if (i > 0) await db.sessions.update(s.id, { endedAt: closingTime(s, now) });
    }
  });
}

let persistPromise: Promise<boolean> | null = null;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Browsers that show the user a permission prompt for persist() (Chromium and Safari decide silently). */
function promptsForPersistence(): boolean {
  return typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent ?? '');
}

/**
 * navigator.storage.persist(), asked once per app run (memoised) and recorded in kv. Chromium
 * grants silently once the site is engaged or installed, so after an earlier "no" it is asked
 * again on the next run; browsers that prompt (Firefox) are asked at most once a day unless
 * `force` (an explicit user action).
 */
export function requestPersistence(opts?: { force?: boolean }): Promise<boolean> {
  if (persistPromise && !opts?.force) return persistPromise;
  const run = async (): Promise<boolean> => {
    const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
    if (!storage?.persist || !storage.persisted) return false;
    if (await storage.persisted()) {
      await db.kv.put({ key: PERSIST_KEY, value: { granted: true, at: Date.now() } });
      return true;
    }
    const prev = (await db.kv.get(PERSIST_KEY))?.value as { granted?: boolean; at?: number } | undefined;
    const recentNo = prev?.granted === false && typeof prev.at === 'number' && Date.now() - prev.at < DAY_MS;
    if (recentNo && promptsForPersistence() && !opts?.force) return false;
    const granted = await storage.persist();
    await db.kv.put({ key: PERSIST_KEY, value: { granted, at: Date.now() } });
    return granted;
  };
  persistPromise = run().catch(() => false);
  return persistPromise;
}

/** After the first successful write of any kind, ask for persistent storage (STACK pitfall 8). */
function afterWrite(): void {
  void requestPersistence();
}

/** Forgets the per-run memo (tests; a new app run). */
export function resetPersistenceMemo(): void {
  persistPromise = null;
}
