import { format } from 'date-fns';
import { parseWordKey } from '@/lib/quran/meta';
import type { VerseKey } from '@/lib/quran/types';
import { db, type MistakeEvent, type Session } from './schema';
import { requestPersistence } from './actions';
import { cleanRange, isCalendarDay, isFiniteNumber, isPage, isRealWordKey, isSaneTime, isSessionRange, isWordKey, pageOfWord } from './validate';

export interface BackupFile { app: 'hifz-reader'; version: 1; exportedAt: number; sessions: Session[]; mistakes: MistakeEvent[] }

export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupError';
  }
}

/**
 * Every row, except rows that could not be imported again (parseBackup is all-or-nothing, so one
 * such row would make the whole file useless). Those are left out and reported in the console.
 */
export async function exportBackup(): Promise<BackupFile> {
  return db.transaction('r', db.sessions, db.mistakes, async () => {
    const [allSessions, allMistakes] = await Promise.all([db.sessions.toArray(), db.mistakes.toArray()]);
    const now = Date.now();
    const importable = <T>(rows: T[], parse: (raw: unknown, i: number, now: number) => unknown): T[] =>
      rows.filter((r, i) => {
        try {
          parse(r, i, now);
          return true;
        } catch {
          return false;
        }
      });
    const sessions = importable(allSessions, parseSession);
    const mistakes = importable(allMistakes, parseMistake);
    const left = allSessions.length - sessions.length + allMistakes.length - mistakes.length;
    if (left > 0) console.warn(`backup: ${left} damaged row(s) left out of the export`);
    sessions.sort((a, b) => a.startedAt - b.startedAt);
    mistakes.sort((a, b) => a.at - b.at);
    return { app: 'hifz-reader' as const, version: 1 as const, exportedAt: now, sessions, mistakes };
  });
}

/** Downloads the backup as hifz-backup-YYYY-MM-DD.json. */
export async function downloadBackup(): Promise<void> {
  const file = await exportBackup();
  const blob = new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hifz-backup-${format(file.exportedAt, 'yyyy-MM-dd')}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function optString(o: Obj, key: string, where: string): string | undefined {
  const v = o[key];
  if (v === undefined) return undefined;
  if (typeof v !== 'string') throw new BackupError(`${where}: ${key} must be a string`);
  return v;
}

function optNumber(o: Obj, key: string, where: string): number | undefined {
  const v = o[key];
  if (v === undefined) return undefined;
  if (!isFiniteNumber(v)) throw new BackupError(`${where}: ${key} must be a finite number`);
  return v;
}

function reqId(o: Obj, where: string): string {
  if (typeof o.id !== 'string' || !o.id) throw new BackupError(`${where}: id must be a non-empty string`);
  return o.id;
}

/** A time between 2000-01-01 and a day after now (anything else cannot be a real mark). */
function reqTime(o: Obj, key: string, where: string, now: number): number {
  if (!isFiniteNumber(o[key])) throw new BackupError(`${where}: ${key} must be a finite number`);
  if (!isSaneTime(o[key], now)) throw new BackupError(`${where}: ${key} is not a plausible date`);
  return o[key] as number;
}

function reqDay(o: Obj, where: string): string {
  if (!isCalendarDay(o.day)) throw new BackupError(`${where}: day must be a real yyyy-MM-dd date`);
  return o.day;
}

function parseSession(raw: unknown, i: number, now: number): Session {
  const where = `sessions[${i}]`;
  if (!isObj(raw)) throw new BackupError(`${where}: not an object`);
  const id = reqId(raw, where);
  const startedAt = reqTime(raw, 'startedAt', where, now);
  const lastActiveAt = reqTime(raw, 'lastActiveAt', where, now);
  const endedAt = raw.endedAt === null ? null : reqTime(raw, 'endedAt', where, now);
  if (endedAt !== null && endedAt < startedAt) throw new BackupError(`${where}: ends before it starts`);
  const day = reqDay(raw, where);
  if (raw.range !== null && !isSessionRange(raw.range)) throw new BackupError(`${where}: invalid range`);
  if (!Array.isArray(raw.pages) || !raw.pages.every(isPage)) throw new BackupError(`${where}: pages must be page numbers`);
  const s: Session = {
    id,
    startedAt,
    endedAt,
    lastActiveAt,
    day,
    range: raw.range === null ? null : cleanRange(raw.range),
    pages: [...new Set(raw.pages as number[])].sort((a, b) => a - b),
  };
  const label = optString(raw, 'label', where);
  if (label !== undefined) s.label = label;
  return s;
}

function parseMistake(raw: unknown, i: number, now: number): MistakeEvent {
  const where = `mistakes[${i}]`;
  if (!isObj(raw)) throw new BackupError(`${where}: not an object`);
  const id = reqId(raw, where);
  if (!isWordKey(raw.wordKey)) throw new BackupError(`${where}: invalid wordKey ${JSON.stringify(raw.wordKey)}`);
  const wordKey = raw.wordKey;
  if (!isRealWordKey(wordKey)) throw new BackupError(`${where}: ${wordKey} is not a word of that verse`);
  const { surah, ayah, word } = parseWordKey(wordKey);
  const verseKey = `${surah}:${ayah}` as VerseKey;
  if (raw.verseKey !== verseKey) throw new BackupError(`${where}: verseKey does not match wordKey`);
  if (raw.surah !== surah || raw.ayah !== ayah || raw.word !== word) throw new BackupError(`${where}: surah/ayah/word do not match wordKey`);
  if (!isPage(raw.page)) throw new BackupError(`${where}: invalid page`);
  if (raw.page !== pageOfWord(wordKey)) throw new BackupError(`${where}: ${wordKey} is not on page ${raw.page}`);
  if (raw.sessionId !== null && (typeof raw.sessionId !== 'string' || !raw.sessionId)) {
    throw new BackupError(`${where}: sessionId must be a string or null`);
  }
  const e: MistakeEvent = {
    id,
    wordKey,
    verseKey,
    surah,
    ayah,
    word,
    page: raw.page,
    sessionId: raw.sessionId,
    at: reqTime(raw, 'at', where, now),
    day: reqDay(raw, where),
  };
  const note = optString(raw, 'note', where);
  const type = optString(raw, 'type', where);
  const charStart = optNumber(raw, 'charStart', where);
  const charEnd = optNumber(raw, 'charEnd', where);
  if (note !== undefined) e.note = note;
  if (type !== undefined) e.type = type;
  if (charStart !== undefined) e.charStart = charStart;
  if (charEnd !== undefined) e.charEnd = charEnd;
  return e;
}

/** Parses and validates every row; throws BackupError on anything malformed or foreign. */
export function parseBackup(text: string): BackupFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('Not a JSON file');
  }
  if (!isObj(raw)) throw new BackupError('Not a Hifz Reader backup');
  if (raw.app !== 'hifz-reader') throw new BackupError('Not a Hifz Reader backup');
  if (raw.version !== 1) throw new BackupError(`Unsupported backup version ${String(raw.version)}`);
  const now = Date.now();
  if (!isSaneTime(raw.exportedAt, now)) throw new BackupError('exportedAt must be a plausible date');
  if (!Array.isArray(raw.sessions) || !Array.isArray(raw.mistakes)) throw new BackupError('sessions and mistakes must be arrays');
  return {
    app: 'hifz-reader',
    version: 1,
    exportedAt: raw.exportedAt,
    sessions: raw.sessions.map((r, i) => parseSession(r, i, now)),
    mistakes: raw.mistakes.map((r, i) => parseMistake(r, i, now)),
  };
}

/**
 * MERGE ONLY: rows whose id already exists (or repeats within the file) are skipped, never
 * overwritten; nothing is ever deleted. An imported session with endedAt === null is stored with
 * endedAt = lastActiveAt. Single transaction: all or nothing.
 */
export async function importBackup(
  file: BackupFile,
): Promise<{ sessionsAdded: number; mistakesAdded: number; skipped: number; unlinked: number }> {
  const res = await db.transaction('rw', db.sessions, db.mistakes, async () => {
    let skipped = 0;
    const fresh = async <T extends { id: string }>(rows: T[], existingOf: (ids: string[]) => Promise<unknown[]>): Promise<T[]> => {
      const seen = new Set<string>();
      const unique: T[] = [];
      for (const r of rows) {
        if (seen.has(r.id)) {
          skipped++;
          continue;
        }
        seen.add(r.id);
        unique.push(r);
      }
      const existing = await existingOf(unique.map((r) => r.id));
      return unique.filter((r, i) => {
        if (existing[i] !== undefined) {
          skipped++;
          return false;
        }
        return true;
      });
    };
    const sessions = (await fresh(file.sessions, (ids) => db.sessions.bulkGet(ids))).map((s) =>
      s.endedAt === null ? { ...s, endedAt: Math.max(s.startedAt, s.lastActiveAt) } : s,
    );
    const mistakes = await fresh(file.mistakes, (ids) => db.mistakes.bulkGet(ids));
    // marks that point at a session neither in the file nor in the database: kept, but reported
    const fileSessions = new Set(file.sessions.map((x) => x.id));
    const linkIds = [...new Set(mistakes.map((m) => m.sessionId).filter((id): id is string => id !== null && !fileSessions.has(id)))];
    const known = await db.sessions.bulkGet(linkIds);
    const missing = new Set(linkIds.filter((_, i) => known[i] === undefined));
    const unlinked = mistakes.filter((m) => m.sessionId !== null && missing.has(m.sessionId)).length;
    if (sessions.length) await db.sessions.bulkAdd(sessions);
    if (mistakes.length) await db.mistakes.bulkAdd(mistakes);
    return { sessionsAdded: sessions.length, mistakesAdded: mistakes.length, skipped, unlinked };
  });
  if (res.sessionsAdded + res.mistakesAdded > 0) void requestPersistence();
  return res;
}

/** What importBackup would add (rows whose id is new) and skip, without writing anything. */
export async function previewImport(file: BackupFile): Promise<{ sessions: number; mistakes: number; skipped: number }> {
  return db.transaction('r', db.sessions, db.mistakes, async () => {
    const count = async (ids: string[], get: (ids: string[]) => Promise<unknown[]>) => {
      const unique = [...new Set(ids)];
      const existing = await get(unique);
      return { fresh: existing.filter((x) => x === undefined).length, dupes: ids.length - unique.length };
    };
    const s = await count(file.sessions.map((x) => x.id), (ids) => db.sessions.bulkGet(ids));
    const m = await count(file.mistakes.map((x) => x.id), (ids) => db.mistakes.bulkGet(ids));
    const total = file.sessions.length + file.mistakes.length;
    return { sessions: s.fresh, mistakes: m.fresh, skipped: total - s.fresh - m.fresh };
  });
}
