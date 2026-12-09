import { describe, expect, it } from 'vitest';
import {
  aggregateByWord,
  dailyActivity,
  intensityLevel,
  isTrivialSession,
  juzCounts,
  pageDensity,
  sessionMinutes,
  surahCounts,
  totals,
  type DayActivity,
} from './derive';
import type { MistakeEvent, Session } from './schema';
import type { WordKey } from '@/lib/quran/types';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 9, 12, 0).getTime();

describe('intensityLevel', () => {
  it.each([
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 3],
    [5, 4],
    [12, 4],
  ])('count %i -> level %i when recent', (count, level) => {
    expect(intensityLevel(count, NOW - DAY, NOW)).toBe(level);
  });

  it.each([
    [1, 1],
    [2, 1],
    [3, 2],
    [4, 2],
    [5, 3],
  ])('count %i -> level %i when older than 60 days', (count, level) => {
    expect(intensityLevel(count, NOW - 61 * DAY, NOW)).toBe(level);
  });

  it('exactly 60 days is still recent', () => {
    expect(intensityLevel(2, NOW - 60 * DAY, NOW)).toBe(2);
  });
});

function ev(p: Partial<MistakeEvent> & { wordKey: WordKey }): MistakeEvent {
  const [surah, ayah, word] = p.wordKey.split(':').map(Number);
  return {
    id: Math.random().toString(36).slice(2),
    verseKey: `${surah}:${ayah}`,
    surah,
    ayah,
    word,
    page: 1,
    sessionId: null,
    at: NOW,
    day: '2026-12-09',
    ...p,
  };
}

function days(list: string[]): Map<string, DayActivity> {
  return new Map(list.map((d) => [d, { day: d, sessions: 1, minutes: 10, mistakes: 0 }]));
}

describe('totals', () => {
  const noStats = new Map();
  it('empty', () => {
    expect(totals(new Map(), noStats, '2026-12-09')).toEqual({
      current: 0, longest: 0, activeDays: 0, sessions: 0, minutes: 0, mistakes: 0, words: 0,
    });
  });
  it('counts back from today when today is active', () => {
    const t = totals(days(['2026-12-07', '2026-12-08', '2026-12-09']), noStats, '2026-12-09');
    expect(t.current).toBe(3);
    expect(t.longest).toBe(3);
  });
  it('counts back from yesterday when today is inactive', () => {
    const t = totals(days(['2026-12-07', '2026-12-08']), noStats, '2026-12-09');
    expect(t.current).toBe(2);
  });
  it('a gap day breaks the streak', () => {
    const t = totals(days(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07', '2026-12-08']), noStats, '2026-12-09');
    expect(t.current).toBe(2);
    expect(t.longest).toBe(4);
    expect(t.activeDays).toBe(6);
    expect(t.sessions).toBe(6);
    expect(t.minutes).toBe(60);
  });
  it('a streak older than yesterday is not current', () => {
    expect(totals(days(['2026-12-05', '2026-12-06']), noStats, '2026-12-09').current).toBe(0);
  });
  it('crosses month and DST boundaries by calendar day', () => {
    const t = totals(days(['2026-03-28', '2026-03-29', '2026-03-30', '2026-10-31', '2026-11-01']), noStats, '2026-11-01');
    expect(t.longest).toBe(3);
    expect(t.current).toBe(2);
  });
  it('a day with only mistakes is active', () => {
    const m = new Map([['2026-12-09', { day: '2026-12-09', sessions: 0, minutes: 0, mistakes: 2 }]]);
    const t = totals(m, noStats, '2026-12-09');
    expect(t.current).toBe(1);
    expect(t.mistakes).toBe(2);
  });
});

describe('aggregation and activity', () => {
  it('aggregateByWord counts, sessions, first/last', () => {
    const stats = aggregateByWord(
      [
        ev({ wordKey: '2:255:3', at: NOW - 3 * DAY, sessionId: 'a' }),
        ev({ wordKey: '2:255:3', at: NOW - DAY, sessionId: 'b' }),
        ev({ wordKey: '2:255:3', at: NOW - 2 * DAY, sessionId: 'b' }),
        ev({ wordKey: '2:255:3', at: NOW - 2 * DAY, sessionId: null }),
        ev({ wordKey: '1:1:1' }),
      ],
      NOW,
    );
    const s = stats.get('2:255:3');
    expect(s).toMatchObject({ count: 4, sessions: 2, firstAt: NOW - 3 * DAY, lastAt: NOW - DAY, level: 3, verseKey: '2:255' });
    expect(stats.get('1:1:1')?.level).toBe(1);
  });

  it('dailyActivity buckets sessions on their start day and caps active sessions', () => {
    const sessions: Session[] = [
      { id: 'a', startedAt: NOW - DAY, endedAt: NOW - DAY + 25 * 60000, lastActiveAt: NOW - DAY + 25 * 60000, day: '2026-12-08', range: null, pages: [] },
      { id: 'b', startedAt: NOW - 30 * 60000, endedAt: null, lastActiveAt: NOW - 10 * 60000, day: '2026-12-09', range: null, pages: [] },
    ];
    expect(sessionMinutes(sessions[1], NOW)).toBe(20);
    const act = dailyActivity(sessions, [ev({ wordKey: '1:1:1', day: '2026-12-07' })], NOW);
    expect(act.get('2026-12-08')).toEqual({ day: '2026-12-08', sessions: 1, minutes: 25, mistakes: 0 });
    expect(act.get('2026-12-09')).toEqual({ day: '2026-12-09', sessions: 1, minutes: 20, mistakes: 0 });
    expect(act.get('2026-12-07')).toEqual({ day: '2026-12-07', sessions: 0, minutes: 0, mistakes: 1 });
  });

  it('an accidental session (no marks, under 30 s, finished) is not activity', () => {
    const base = { range: null, pages: [] as number[] };
    const sessions: Session[] = [
      { ...base, id: 'blip', startedAt: NOW - DAY, endedAt: NOW - DAY + 4000, lastActiveAt: NOW - DAY + 4000, day: '2026-12-08' },
      { ...base, id: 'marked', startedAt: NOW - 2 * DAY, endedAt: NOW - 2 * DAY + 5000, lastActiveAt: NOW - 2 * DAY + 5000, day: '2026-12-07' },
      { ...base, id: 'quiet', startedAt: NOW - 3 * DAY, endedAt: NOW - 3 * DAY + 5 * 60000, lastActiveAt: NOW - 3 * DAY + 5 * 60000, day: '2026-12-06' },
      { ...base, id: 'live', startedAt: NOW - 2000, endedAt: null, lastActiveAt: NOW - 2000, day: '2026-12-09' },
    ];
    expect(isTrivialSession(sessions[0], 0)).toBe(true);
    expect(isTrivialSession(sessions[1], 1)).toBe(false);
    expect(isTrivialSession(sessions[2], 0)).toBe(false);
    expect(isTrivialSession(sessions[3], 0)).toBe(false); // still running
    const act = dailyActivity(sessions, [ev({ wordKey: '1:1:1', day: '2026-12-07', sessionId: 'marked' })], NOW);
    expect(act.has('2026-12-08')).toBe(false);
    expect(act.get('2026-12-07')?.sessions).toBe(1);
    expect(act.get('2026-12-06')?.sessions).toBe(1);
    expect(act.get('2026-12-09')?.sessions).toBe(1);
  });

  it('juzCounts uses the verse, so a juz that starts mid-page is exact', () => {
    // page 62 holds 3:92 (juz 3) and 3:93.. (juz 4)
    const juzs = juzCounts([ev({ wordKey: '3:92:1', page: 62 }), ev({ wordKey: '3:93:1', page: 62 })]);
    expect(juzs[2]).toBe(1);
    expect(juzs[3]).toBe(1);
  });

  it('juzCounts falls back to the word key when a row has no verseKey, and never throws', () => {
    const rows = [
      { ...ev({ wordKey: '3:93:1', page: 62 }), verseKey: undefined as never },
      { ...ev({ wordKey: '3:93:1', page: 62 }), verseKey: 'nonsense' as never },
      { ...ev({ wordKey: '3:93:1', page: 62 }), verseKey: undefined as never, wordKey: 'x' as never },
    ];
    let juzs: number[] = [];
    expect(() => (juzs = juzCounts(rows))).not.toThrow();
    expect(juzs[3]).toBe(2);
    expect(juzs.reduce((a, b) => a + b, 0)).toBe(2);
  });

  it('density arrays have fixed lengths', () => {
    const events = [ev({ wordKey: '3:1:1', page: 50 }), ev({ wordKey: '114:1:1', page: 604 }), ev({ wordKey: '114:2:1', page: 604 })];
    const pages = pageDensity(events);
    expect(pages).toHaveLength(604);
    expect(pages[49]).toBe(1);
    expect(pages[603]).toBe(2);
    const surahs = surahCounts(events);
    expect(surahs).toHaveLength(114);
    expect(surahs[113]).toBe(2);
    const juzs = juzCounts(events);
    expect(juzs).toHaveLength(30);
    expect(juzs[2]).toBe(1);
    expect(juzs[29]).toBe(2);
  });
});
