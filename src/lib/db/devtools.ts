/**
 * Attaches window.__hifz = { db, actions, derive, backup, stores, seedDemo, clearAll } in the browser.
 * Used by the smoke script, Phase 2 check scripts and reviewers. Not gated on NODE_ENV on
 * purpose: checks run against the production preview too.
 */
import { addDays, startOfDay } from 'date-fns';
import { fetchPage } from '@/lib/quran/data';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import type { WordKey } from '@/lib/quran/types';
import * as actions from './actions';
import * as backup from './backup';
import * as derive from './derive';
import { db, type MistakeEvent, type Session } from './schema';
import { dayKey } from './validate';

export interface HifzDevtools {
  db: typeof db;
  actions: typeof actions;
  derive: typeof derive;
  backup: typeof backup;
  /** zustand stores, e.g. __hifz.stores.ui.getState().setRangeAnchor('3:7:1') */
  stores: { ui: typeof useUi; settings: typeof useSettings };
  seedDemo(): Promise<{ sessions: number; mistakes: number }>;
  clearAll(): Promise<void>;
}

declare global {
  interface Window {
    __hifz?: HifzDevtools;
  }
}

/** Deletes every session and mistake event (kv is kept). */
export async function clearAll(): Promise<void> {
  await db.transaction('rw', db.sessions, db.mistakes, async () => {
    await db.mistakes.clear();
    await db.sessions.clear();
  });
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MIN = 60 * 1000;

/**
 * Replaces all data with a deterministic demo history (seeded PRNG; dates relative to now):
 * 45 finished sessions over the last 90 days, ~400 events on pages 1–60 and 582–604, ~40 words
 * marked repeatedly, >= 12 events on page 50. Word keys are real (taken from the page data).
 */
export async function seedDemo(): Promise<{ sessions: number; mistakes: number }> {
  const rnd = mulberry32(0x5eed);
  const int = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
  const pick = <T>(xs: T[]): T => xs[Math.floor(rnd() * xs.length)];
  const now = Date.now();

  // pages: always 1, 2, 50, 604 plus a deterministic sample of the two ranges
  const pool: number[] = [];
  for (let p = 1; p <= 60; p++) pool.push(p);
  for (let p = 582; p <= 604; p++) pool.push(p);
  const chosen = new Set<number>([1, 2, 50, 604]);
  while (chosen.size < 26) chosen.add(pick(pool));
  const pageList = [...chosen].sort((a, b) => a - b);
  const pageData = await Promise.all(pageList.map((p) => fetchPage(p)));
  const wordsByPage = new Map<number, WordKey[]>();
  pageData.forEach((pd) => wordsByPage.set(pd.p, pd.words.filter((w) => !w.e).map((w) => w.k)));

  // sessions: a 5-day streak ending yesterday, then distinct random days within 90 days
  const offsets = new Set<number>([1, 2, 3, 4, 5]);
  while (offsets.size < 45) offsets.add(int(6, 89));
  const sessions: Session[] = [...offsets]
    .sort((a, b) => b - a)
    .map((off, i) => {
      const dayStart = startOfDay(addDays(now, -off)).getTime();
      const startedAt = dayStart + int(5 * 60, 21 * 60) * MIN + int(0, 59) * 1000;
      const endedAt = startedAt + int(6, 55) * MIN;
      const s: Session = {
        id: `demo-session-${String(i + 1).padStart(2, '0')}`,
        startedAt,
        endedAt,
        lastActiveAt: endedAt,
        day: dayKey(startedAt),
        range: i % 5 === 0 ? { kind: 'juz', juz: 30 } : i % 7 === 0 ? { kind: 'pages', from: 50, to: 52 } : null,
        pages: [],
      };
      if (i % 9 === 0) s.label = 'Morning review';
      return s;
    });

  const events: MistakeEvent[] = [];
  const marked = new Set<string>(); // `${sessionId}|${wordKey}`
  let n = 0;
  const addEvent = (wordKey: WordKey, page: number, session: Session | null) => {
    const sid = session?.id ?? null;
    if (sid && marked.has(`${sid}|${wordKey}`)) return false;
    const at = session
      ? session.startedAt + Math.floor(rnd() * ((session.endedAt ?? session.lastActiveAt) - session.startedAt))
      : startOfDay(addDays(now, -int(1, 89))).getTime() + int(6 * 60, 22 * 60) * MIN;
    const [surah, ayah, word] = wordKey.split(':').map(Number);
    events.push({
      id: `demo-mistake-${String(++n).padStart(4, '0')}`,
      wordKey,
      verseKey: `${surah}:${ayah}`,
      surah,
      ayah,
      word,
      page,
      sessionId: sid,
      at,
      day: dayKey(at),
    });
    if (sid) marked.add(`${sid}|${wordKey}`);
    if (session && !session.pages.includes(page)) session.pages.push(page);
    return true;
  };

  // ~40 recurring words: 8 on page 50, the rest spread over the chosen pages
  const weak: { k: WordKey; p: number }[] = [];
  const weakSet = new Set<WordKey>();
  const p50 = wordsByPage.get(50) ?? [];
  while (weak.length < 8) {
    const k = pick(p50);
    if (weakSet.has(k)) continue;
    weakSet.add(k);
    weak.push({ k, p: 50 });
  }
  while (weak.length < 40) {
    const p = pick(pageList);
    const k = pick(wordsByPage.get(p) ?? []);
    if (!k || weakSet.has(k)) continue;
    weakSet.add(k);
    weak.push({ k, p });
  }
  for (const w of weak) {
    const times = int(2, 8);
    let guard = 0;
    for (let t = 0; t < times && guard < 50; guard++) if (addEvent(w.k, w.p, pick(sessions))) t++;
  }
  // single marks up to ~400 events; ~8% outside any session
  while (events.length < 400) {
    const p = pick(pageList);
    const k = pick(wordsByPage.get(p) ?? []);
    if (!k || weakSet.has(k)) continue;
    addEvent(k, p, rnd() < 0.08 ? null : pick(sessions));
  }
  for (const s of sessions) s.pages.sort((a, b) => a - b);

  await db.transaction('rw', db.sessions, db.mistakes, async () => {
    await db.mistakes.clear();
    await db.sessions.clear();
    await db.sessions.bulkAdd(sessions);
    await db.mistakes.bulkAdd(events);
  });
  return { sessions: sessions.length, mistakes: events.length };
}

if (typeof window !== 'undefined') {
  window.__hifz = { db, actions, derive, backup, stores: { ui: useUi, settings: useSettings }, seedDemo, clearAll };
}
