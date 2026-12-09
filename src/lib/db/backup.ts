import { format } from 'date-fns';
import { parseWordKey } from '@/lib/quran/meta';
import type { VerseKey } from '@/lib/quran/types';
import { db, type MistakeEvent, type Session, type SessionRange } from './schema';
import { requestPersistence } from './actions';
import { cleanRange, dayKey, isCalendarDay, isFiniteNumber, isPage, isRealWordKey, isSaneTime, isSessionRange, isWordKey, MIN_TIME, pageOfWord } from './validate';

export interface BackupFile { app: 'hifz-reader'; version: 1; exportedAt: number; sessions: Session[]; mistakes: MistakeEvent[] }

export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupError';
  }
}

/**
 * Every stored row, exactly as stored. Nothing is ever left out: a row with an odd date (written
 * while the device clock was wrong) is normalised when it is imported, not dropped here.
 */
export async function exportBackup(): Promise<BackupFile> {
  return db.transaction('r', db.sessions, db.mistakes, async () => {
    const [sessions, mistakes] = await Promise.all([db.sessions.toArray(), db.mistakes.toArray()]);
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
    sessions.sort((a, b) => num(a.startedAt) - num(b.startedAt));
    mistakes.sort((a, b) => num(a.at) - num(b.at));
    return { app: 'hifz-reader' as const, version: 1 as const, exportedAt: Date.now(), sessions, mistakes };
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

/** A row that cannot be imported at all (wrong types, no such word, contradicting fields). */
class RowError extends Error {}

/** Collects what parsing changed or left out, for the confirm dialog. */
interface Notes {
  now: number;
  adjusted: boolean;
}

function optString(o: Obj, key: string, where: string): string | undefined {
  const v = o[key];
  if (v === undefined) return undefined;
  if (typeof v !== 'string') throw new RowError(`${where}: ${key} must be a string`);
  return v;
}

function optNumber(o: Obj, key: string, where: string): number | undefined {
  const v = o[key];
  if (v === undefined) return undefined;
  if (!isFiniteNumber(v)) throw new RowError(`${where}: ${key} must be a finite number`);
  return v;
}

function reqId(o: Obj, where: string): string {
  if (typeof o.id !== 'string' || !o.id) throw new RowError(`${where}: id must be a non-empty string`);
  return o.id;
}

/** Earliest/latest plausible time: before 2000 becomes 2000-01-01, later than now becomes now. */
function clampTime(v: number, n: Notes): number {
  if (isSaneTime(v, n.now)) return v;
  n.adjusted = true;
  return v < MIN_TIME ? MIN_TIME : n.now;
}

/** A number is required (structure); an implausible one is clamped (a wrong device clock). */
function reqTime(o: Obj, key: string, where: string, n: Notes): number {
  if (!isFiniteNumber(o[key])) throw new RowError(`${where}: ${key} must be a finite number`);
  return clampTime(o[key] as number, n);
}

/** The stored day if it is a real day and the time was kept; otherwise the day of the time. */
function dayOf(o: Obj, time: number, timeKept: boolean, n: Notes): string {
  if (timeKept && isCalendarDay(o.day)) return o.day;
  if (timeKept) n.adjusted = true;
  return dayKey(time);
}

function parseSession(raw: unknown, where: string, n: Notes): Session {
  if (!isObj(raw)) throw new RowError(`${where}: not an object`);
  const id = reqId(raw, where);
  const startedAt = reqTime(raw, 'startedAt', where, n);
  let lastActiveAt = raw.lastActiveAt === undefined ? startedAt : reqTime(raw, 'lastActiveAt', where, n);
  let endedAt = raw.endedAt === null || raw.endedAt === undefined ? null : reqTime(raw, 'endedAt', where, n);
  if (endedAt !== null && endedAt < startedAt) {
    endedAt = startedAt;
    n.adjusted = true;
  }
  if (lastActiveAt < startedAt) {
    lastActiveAt = startedAt;
    n.adjusted = true;
  }
  const day = dayOf(raw, startedAt, startedAt === raw.startedAt, n);
  let range: SessionRange | null = null;
  if (raw.range !== null && raw.range !== undefined) {
    if (isSessionRange(raw.range)) range = cleanRange(raw.range);
    else n.adjusted = true; // unknown scope: kept as a free recitation
  }
  let pages: number[] = [];
  if (Array.isArray(raw.pages)) {
    pages = [...new Set(raw.pages.filter(isPage))].sort((a, b) => a - b);
    if (pages.length !== raw.pages.length && raw.pages.some((p) => !isPage(p))) n.adjusted = true;
  } else if (raw.pages !== undefined) n.adjusted = true;
  const s: Session = { id, startedAt, endedAt, lastActiveAt, day, range, pages };
  const label = optString(raw, 'label', where);
  if (label !== undefined) s.label = label;
  return s;
}

function parseMistake(raw: unknown, where: string, n: Notes): MistakeEvent {
  if (!isObj(raw)) throw new RowError(`${where}: not an object`);
  const id = reqId(raw, where);
  if (!isWordKey(raw.wordKey)) throw new RowError(`${where}: invalid wordKey ${JSON.stringify(raw.wordKey)}`);
  const wordKey = raw.wordKey;
  if (!isRealWordKey(wordKey)) throw new RowError(`${where}: ${wordKey} is not a word of that verse`);
  const { surah, ayah, word } = parseWordKey(wordKey);
  const verseKey = `${surah}:${ayah}` as VerseKey;
  // derived fields: filled in when missing, but a row that contradicts its own word key is ambiguous
  const derived: [string, unknown][] = [['verseKey', verseKey], ['surah', surah], ['ayah', ayah], ['word', word], ['page', pageOfWord(wordKey)]];
  for (const [key, value] of derived) {
    if (raw[key] === undefined) n.adjusted = true;
    else if (raw[key] !== value) throw new RowError(`${where}: ${key} does not match ${wordKey}`);
  }
  if (raw.sessionId !== null && raw.sessionId !== undefined && (typeof raw.sessionId !== 'string' || !raw.sessionId)) {
    throw new RowError(`${where}: sessionId must be a string or null`);
  }
  const at = reqTime(raw, 'at', where, n);
  const e: MistakeEvent = {
    id,
    wordKey,
    verseKey,
    surah,
    ayah,
    word,
    page: pageOfWord(wordKey),
    sessionId: typeof raw.sessionId === 'string' ? raw.sessionId : null,
    at,
    day: dayOf(raw, at, at === raw.at, n),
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

export interface BackupReport {
  file: BackupFile;
  /** Rows kept with a corrected date or a filled-in field. */
  adjusted: number;
  /** Rows left out because they cannot be imported (no such word, wrong types, contradictions). */
  rejected: number;
  /** One message per rejected row (for the console). */
  problems: string[];
}

/**
 * Parses a backup. Throws BackupError only when the file itself is not a Hifz Reader backup.
 * Rows are taken one by one: impossible dates are clamped (before 2000 → 2000-01-01, ahead of now →
 * now) and missing derivable fields filled in (counted as adjusted); only structurally broken rows
 * are left out (counted as rejected).
 */
export function parseBackupReport(text: string): BackupReport {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('Not a JSON file');
  }
  if (!isObj(raw)) throw new BackupError('Not a Hifz Reader backup');
  if (raw.app !== 'hifz-reader') throw new BackupError('Not a Hifz Reader backup');
  if (raw.version !== 1) throw new BackupError(`Unsupported backup version ${String(raw.version)}`);
  if (!isFiniteNumber(raw.exportedAt)) throw new BackupError('exportedAt must be a number');
  if (!Array.isArray(raw.sessions) || !Array.isArray(raw.mistakes)) throw new BackupError('sessions and mistakes must be arrays');
  const now = Date.now();
  let adjusted = 0;
  const problems: string[] = [];
  const take = <T>(rows: unknown[], name: string, parse: (r: unknown, where: string, n: Notes) => T): T[] => {
    const out: T[] = [];
    rows.forEach((r, i) => {
      const n: Notes = { now, adjusted: false };
      try {
        out.push(parse(r, `${name}[${i}]`, n));
        if (n.adjusted) adjusted++;
      } catch (e) {
        if (!(e instanceof RowError)) throw e;
        problems.push(e.message);
      }
    });
    return out;
  };
  const sessions = take(raw.sessions, 'sessions', parseSession);
  const mistakes = take(raw.mistakes, 'mistakes', parseMistake);
  const exportedAt = isSaneTime(raw.exportedAt, now) ? raw.exportedAt : now;
  return { file: { app: 'hifz-reader', version: 1, exportedAt, sessions, mistakes }, adjusted, rejected: problems.length, problems };
}

/** parseBackupReport without the report. */
export function parseBackup(text: string): BackupFile {
  return parseBackupReport(text).file;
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
