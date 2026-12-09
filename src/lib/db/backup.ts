import { format } from 'date-fns';
import { parseWordKey } from '@/lib/quran/meta';
import type { VerseKey } from '@/lib/quran/types';
import { db, type MistakeEvent, type Session } from './schema';
import { cleanRange, DAY_RE, isFiniteNumber, isPage, isSessionRange, isWordKey } from './validate';

export interface BackupFile { app: 'hifz-reader'; version: 1; exportedAt: number; sessions: Session[]; mistakes: MistakeEvent[] }

export class BackupError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackupError';
  }
}

export async function exportBackup(): Promise<BackupFile> {
  return db.transaction('r', db.sessions, db.mistakes, async () => {
    const [sessions, mistakes] = await Promise.all([db.sessions.toArray(), db.mistakes.toArray()]);
    sessions.sort((a, b) => a.startedAt - b.startedAt);
    mistakes.sort((a, b) => a.at - b.at);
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

function reqNumber(o: Obj, key: string, where: string): number {
  if (!isFiniteNumber(o[key])) throw new BackupError(`${where}: ${key} must be a finite number`);
  return o[key] as number;
}

function reqDay(o: Obj, where: string): string {
  if (typeof o.day !== 'string' || !DAY_RE.test(o.day)) throw new BackupError(`${where}: day must be yyyy-MM-dd`);
  return o.day;
}

function parseSession(raw: unknown, i: number): Session {
  const where = `sessions[${i}]`;
  if (!isObj(raw)) throw new BackupError(`${where}: not an object`);
  const id = reqId(raw, where);
  const startedAt = reqNumber(raw, 'startedAt', where);
  const lastActiveAt = reqNumber(raw, 'lastActiveAt', where);
  const endedAt = raw.endedAt === null ? null : reqNumber(raw, 'endedAt', where);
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

function parseMistake(raw: unknown, i: number): MistakeEvent {
  const where = `mistakes[${i}]`;
  if (!isObj(raw)) throw new BackupError(`${where}: not an object`);
  const id = reqId(raw, where);
  if (!isWordKey(raw.wordKey)) throw new BackupError(`${where}: invalid wordKey ${JSON.stringify(raw.wordKey)}`);
  const wordKey = raw.wordKey;
  const { surah, ayah, word } = parseWordKey(wordKey);
  const verseKey = `${surah}:${ayah}` as VerseKey;
  if (raw.verseKey !== verseKey) throw new BackupError(`${where}: verseKey does not match wordKey`);
  if (raw.surah !== surah || raw.ayah !== ayah || raw.word !== word) throw new BackupError(`${where}: surah/ayah/word do not match wordKey`);
  if (!isPage(raw.page)) throw new BackupError(`${where}: invalid page`);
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
    at: reqNumber(raw, 'at', where),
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
  if (!isFiniteNumber(raw.exportedAt)) throw new BackupError('exportedAt must be a number');
  if (!Array.isArray(raw.sessions) || !Array.isArray(raw.mistakes)) throw new BackupError('sessions and mistakes must be arrays');
  return {
    app: 'hifz-reader',
    version: 1,
    exportedAt: raw.exportedAt,
    sessions: raw.sessions.map(parseSession),
    mistakes: raw.mistakes.map(parseMistake),
  };
}

/**
 * MERGE ONLY: rows whose id already exists (or repeats within the file) are skipped, never
 * overwritten; nothing is ever deleted. An imported session with endedAt === null is stored with
 * endedAt = lastActiveAt. Single transaction: all or nothing.
 */
export async function importBackup(file: BackupFile): Promise<{ sessionsAdded: number; mistakesAdded: number; skipped: number }> {
  return db.transaction('rw', db.sessions, db.mistakes, async () => {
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
    if (sessions.length) await db.sessions.bulkAdd(sessions);
    if (mistakes.length) await db.mistakes.bulkAdd(mistakes);
    return { sessionsAdded: sessions.length, mistakesAdded: mistakes.length, skipped };
  });
}
