import Dexie, { type Table } from 'dexie';
import type { VerseKey, WordKey } from '@/lib/quran/types';

export const DB_NAME = 'hifz-reader';

export interface MistakeEvent {
  id: string;                       // crypto.randomUUID()
  wordKey: WordKey; verseKey: VerseKey;
  surah: number; ayah: number; word: number;   // parsed from wordKey
  page: number;                     // Madani page of the word (constant; convenience for heatmaps)
  sessionId: string | null;         // null = marked outside a session
  at: number;                       // epoch ms
  day: string;                      // local 'yyyy-MM-dd' of `at`
  note?: string; type?: string;
  charStart?: number; charEnd?: number;        // reserved for letter-level; unused in v1
}

export type SessionRange =
  | { kind: 'surah'; surah: number } | { kind: 'juz'; juz: number }
  | { kind: 'pages'; from: number; to: number };

export interface Session {
  id: string; startedAt: number; endedAt: number | null;   // null = active (at most one)
  lastActiveAt: number; day: string;                       // day = local day of startedAt
  range: SessionRange | null; label?: string;
  pages: number[];                                         // distinct pages viewed, ascending
}

export interface KvRow {
  key: string;
  value: unknown;
}

/**
 * Shipped schema versions. NEVER edit a shipped entry: add `version(n+1)` with an upgrade
 * function, and extend the migration test in db.test.ts.
 */
export const SCHEMA_V1 = {
  mistakes: 'id, wordKey, verseKey, sessionId, at, day, page, surah',
  sessions: 'id, startedAt, endedAt, day',
  kv: 'key',
} as const;

export class HifzDB extends Dexie {
  mistakes!: Table<MistakeEvent, string>;
  sessions!: Table<Session, string>;
  kv!: Table<KvRow, string>;

  constructor(name: string = DB_NAME) {
    super(name);
    this.version(1).stores(SCHEMA_V1);
  }
}

/** The app database. Opening is lazy (first query), so importing this during prerender is safe. */
export const db: HifzDB = new HifzDB();
