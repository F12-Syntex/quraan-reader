'use client';

import { createContext, useContext, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { WordKey } from '@/lib/quran/types';
import { db, type MistakeEvent, type Session } from './schema';
import {
  aggregateByWord,
  dailyActivity,
  juzCounts,
  pageDensity,
  surahCounts,
  totals,
  type DayActivity,
  type Totals,
  type WordStat,
} from './derive';
import { dayKey, readStoredSession, saneEvents, saneSessions } from './validate';

// Every query below reads stored rows through saneEvents / saneSessions, so one damaged row can
// never crash a screen (it is simply not shown).

// `undefined` everywhere below = the live query is still loading.

interface MistakeStatsValue {
  events: MistakeEvent[] | undefined; // newest first
  stats: Map<WordKey, WordStat> | undefined;
}

const MistakeStatsContext = createContext<MistakeStatsValue | null>(null);

function useStatsContext(): MistakeStatsValue {
  const v = useContext(MistakeStatsContext);
  if (!v) throw new Error('MistakeStatsProvider is missing above this component');
  return v;
}

/** One live query over all mistake events; every stats hook below reads from it. */
export function MistakeStatsProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  // Derivation runs inside the querier (not during render): `now` is read when the data changes.
  const result = useLiveQuery(async () => {
    const rows = saneEvents(await db.mistakes.toArray());
    rows.sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1));
    return { events: rows, stats: aggregateByWord(rows, Date.now()) };
  }, []);
  const value = useMemo<MistakeStatsValue>(
    () => ({ events: result?.events, stats: result?.stats }),
    [result],
  );
  return <MistakeStatsContext.Provider value={value}>{children}</MistakeStatsContext.Provider>;
}

export function useWordStats(): Map<WordKey, WordStat> | undefined {
  return useStatsContext().stats;
}

export function useWordStat(k: WordKey): WordStat | undefined {
  return useStatsContext().stats?.get(k);
}

/** All mistake events, newest first. */
export function useMistakeEvents(): MistakeEvent[] | undefined {
  return useStatsContext().events;
}

/** The active session (endedAt === null), `null` when none. */
export function useActiveSession(): Session | null | undefined {
  return useLiveQuery(async () => {
    const active = saneSessions(await db.sessions.filter((s) => s.endedAt === null).toArray());
    if (active.length === 0) return null;
    return active.reduce((a, b) => (b.startedAt > a.startedAt ? b : a));
  }, []);
}

const EMPTY_KEYS: Set<WordKey> = new Set();

/** Words marked in that session (empty while loading or when no session). */
export function useSessionWordKeys(sessionId: string | null | undefined): Set<WordKey> {
  const keys = useLiveQuery(
    async () => (sessionId ? (await db.mistakes.where('sessionId').equals(sessionId).toArray()).map((e) => e.wordKey) : []),
    [sessionId],
  );
  return useMemo(() => (keys && keys.length ? new Set(keys) : EMPTY_KEYS), [keys]);
}

/** All sessions, newest first, with their mistake counts. */
export function useSessions(): (Session & { mistakeCount: number })[] | undefined {
  return useLiveQuery(async () => {
    const [sessions, sessionKeys] = await Promise.all([
      db.sessions.toArray().then(saneSessions),
      db.mistakes.orderBy('sessionId').keys(),
    ]);
    const counts = new Map<string, number>();
    for (const k of sessionKeys) if (typeof k === 'string') counts.set(k, (counts.get(k) ?? 0) + 1);
    return sessions
      .sort((a, b) => b.startedAt - a.startedAt)
      .map((s) => ({ ...s, mistakeCount: counts.get(s.id) ?? 0 }));
  }, []);
}

/** One session with its mistakes in reading order; `null` when it does not exist. */
export function useSession(id: string): (Session & { mistakes: MistakeEvent[] }) | null | undefined {
  return useLiveQuery(async () => {
    const stored = await db.sessions.get(id);
    const s = stored ? readStoredSession(stored) : null;
    if (!s) return null;
    const mistakes = saneEvents(await db.mistakes.where('sessionId').equals(id).toArray());
    mistakes.sort((a, b) => a.surah - b.surah || a.ayah - b.ayah || a.word - b.word || a.at - b.at);
    return { ...s, mistakes };
  }, [id]);
}

export function useActivity(): { days: Map<string, DayActivity>; totals: Totals } | undefined {
  return useLiveQuery(async () => {
    const [sessions, events] = await Promise.all([db.sessions.toArray().then(saneSessions), db.mistakes.toArray().then(saneEvents)]);
    const now = Date.now();
    const days = dailyActivity(sessions, events, now);
    return { days, totals: totals(days, aggregateByWord(events, now), dayKey(now)) };
  }, []);
}

export function useDensity(): { pages: number[]; surahs: number[]; juzs: number[] } | undefined {
  const { events } = useStatsContext();
  return useMemo(
    () => (events ? { pages: pageDensity(events), surahs: surahCounts(events), juzs: juzCounts(events) } : undefined),
    [events],
  );
}
