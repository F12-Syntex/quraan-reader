import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addSessionMistake,
  deleteMistakes,
  deleteSession,
  finishSession,
  markMistake,
  markRange,
  reconcileActiveSession,
  removeLatestSessionMistake,
  removeWordMistakes,
  renameSession,
  requestPersistence,
  resetPersistenceMemo,
  restoreMistakes,
  SESSION_IDLE_MS,
  SessionClosedError,
  startSession,
  touchSession,
  undoMistake,
} from './actions';
import { BackupError, exportBackup, importBackup, parseBackup, parseBackupReport, previewImport, type BackupFile } from './backup';
import { aggregateByWord, juzCounts } from './derive';
import { isCalendarDay, isDateTime, isSaneTime, isWordKey, saneEvents, saneSessions } from './validate';
import { clearAll } from './devtools';
import { db, HifzDB, type MistakeEvent, type Session } from './schema';

const MIN = 60 * 1000;

async function activeSessions(): Promise<Session[]> {
  return db.sessions.filter((s) => s.endedAt === null).toArray();
}

beforeEach(async () => {
  await clearAll();
  await db.kv.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  resetPersistenceMemo();
});

describe('addSessionMistake (every tap adds a mark)', () => {
  it('tapping the same word twice records two marks and reports the in-session count', async () => {
    const s = await startSession();
    const a = await addSessionMistake('2:255:3', 42, s.id);
    expect(a.count).toBe(1);
    const b = await addSessionMistake('2:255:3', 42, s.id);
    expect(b.count).toBe(2);
    expect(b.event.id).not.toBe(a.event.id);
    const c = await addSessionMistake('2:255:3', 42, s.id);
    expect(c.count).toBe(3);
    expect(await db.mistakes.count()).toBe(3);
    const stat = aggregateByWord(await db.mistakes.toArray(), Date.now()).get('2:255:3');
    expect(stat?.count).toBe(3);
    expect(stat?.sessions).toBe(1);
  });

  it('counts per session: the same word in another session starts at 1', async () => {
    const s1 = await startSession();
    await addSessionMistake('2:255:3', 42, s1.id);
    await addSessionMistake('2:255:3', 42, s1.id);
    const s2 = await startSession();
    expect((await addSessionMistake('2:255:3', 42, s2.id)).count).toBe(1);
    const stat = aggregateByWord(await db.mistakes.toArray(), Date.now()).get('2:255:3');
    expect(stat?.count).toBe(3);
    expect(stat?.sessions).toBe(2);
  });

  it('records the parsed key and the local day', async () => {
    const s = await startSession();
    const { event } = await addSessionMistake('3:7:12', 50, s.id);
    expect(event).toMatchObject({ verseKey: '3:7', surah: 3, ayah: 7, word: 12, page: 50, sessionId: s.id });
    expect(event.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('rejects invalid keys, unknown sessions and finished sessions without writing', async () => {
    const s = await startSession();
    await expect(addSessionMistake('115:1:1', 1, s.id)).rejects.toThrow(RangeError);
    await expect(addSessionMistake('1:1:1', 1, 'nope')).rejects.toThrow(SessionClosedError);
    await finishSession(s.id);
    await expect(addSessionMistake('1:1:1', 1, s.id)).rejects.toThrow(SessionClosedError);
    await expect(markMistake({ wordKey: '1:1:1', page: 1, sessionId: s.id })).rejects.toThrow(SessionClosedError);
    await expect(markRange([{ wordKey: '1:1:1', page: 1 }], s.id)).rejects.toThrow(SessionClosedError);
    expect(await db.mistakes.count()).toBe(0);
  });

  it('removeLatestSessionMistake removes one mark of that word in that session only', async () => {
    const s1 = await startSession();
    const old = await addSessionMistake('1:2:1', 1, s1.id);
    const s2 = await startSession();
    const first = await addSessionMistake('1:2:1', 1, s2.id);
    const second = await addSessionMistake('1:2:1', 1, s2.id);
    const other = await addSessionMistake('1:2:2', 1, s2.id);
    // two taps in the same millisecond would tie; make the second one clearly later
    await db.mistakes.update(second.event.id, { at: first.event.at + 1 });
    const removed = await removeLatestSessionMistake('1:2:1', s2.id);
    expect(removed?.id).toBe(second.event.id);
    const ids = (await db.mistakes.toArray()).map((e) => e.id).sort();
    expect(ids).toEqual([old.event.id, first.event.id, other.event.id].sort());
    expect(await removeLatestSessionMistake('1:2:3', s2.id)).toBeNull();
  });
});

describe('persistence', () => {
  function stubStorage(opts: { persisted?: boolean; grant?: boolean; ua?: string } = {}) {
    const storage = {
      persisted: vi.fn(async () => opts.persisted ?? false),
      persist: vi.fn(async () => opts.grant ?? false),
    };
    vi.stubGlobal('navigator', { storage, userAgent: opts.ua ?? 'Mozilla/5.0 Chrome/140' });
    return storage;
  }

  it('is requested after the first write of any kind (a popover mark, an import)', async () => {
    const storage = stubStorage();
    await markMistake({ wordKey: '1:2:1', page: 1 });
    await vi.waitFor(() => expect(storage.persist).toHaveBeenCalledTimes(1));
    resetPersistenceMemo();
    await importBackup(parseBackup(JSON.stringify(sampleFile())));
    await vi.waitFor(() => expect(storage.persist).toHaveBeenCalledTimes(2));
  });

  it('asks again on a later app run after an earlier "no" (silent browsers)', async () => {
    const storage = stubStorage({ grant: false });
    expect(await requestPersistence()).toBe(false);
    resetPersistenceMemo(); // a new app run
    stubStorage({ grant: true });
    expect(await requestPersistence()).toBe(true);
    expect(storage.persist).toHaveBeenCalledTimes(1);
    expect((await db.kv.get('persistence'))?.value).toMatchObject({ granted: true });
  });

  it('browsers that prompt (Firefox) are asked at most once a day unless forced', async () => {
    const ff = 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0';
    const storage = stubStorage({ grant: false, ua: ff });
    expect(await requestPersistence()).toBe(false);
    resetPersistenceMemo();
    expect(await requestPersistence()).toBe(false);
    expect(storage.persist).toHaveBeenCalledTimes(1);
    resetPersistenceMemo();
    await requestPersistence({ force: true });
    expect(storage.persist).toHaveBeenCalledTimes(2);
  });

  it('does not ask when storage is already persisted', async () => {
    const storage = stubStorage({ persisted: true });
    expect(await requestPersistence()).toBe(true);
    expect(storage.persist).not.toHaveBeenCalled();
  });
});

describe('markMistake / undo / remove', () => {
  it('marks outside a session with sessionId null; undo deletes the event', async () => {
    const e = await markMistake({ wordKey: '1:2:1', page: 1 });
    expect(e.sessionId).toBeNull();
    expect(await db.mistakes.count()).toBe(1);
    await undoMistake(e.id);
    expect(await db.mistakes.count()).toBe(0);
  });

  it('removeWordMistakes deletes every event of one word only and returns them', async () => {
    const a = await markMistake({ wordKey: '1:2:1', page: 1 });
    const b = await markMistake({ wordKey: '1:2:1', page: 1, note: 'n' });
    await markMistake({ wordKey: '1:2:2', page: 1 });
    const removed = await removeWordMistakes('1:2:1');
    expect(removed.map((e) => e.id).sort()).toEqual([a.id, b.id].sort());
    expect((await db.mistakes.toArray()).map((e) => e.wordKey)).toEqual(['1:2:2']);
  });

  it('restoreMistakes puts removed rows back exactly and never overwrites', async () => {
    const s = await startSession();
    await addSessionMistake('1:2:1', 1, s.id);
    await markMistake({ wordKey: '1:2:1', page: 1, note: 'kept' });
    const before = await db.mistakes.toArray();
    const removed = await removeWordMistakes('1:2:1');
    expect(await db.mistakes.count()).toBe(0);
    expect(await restoreMistakes(removed)).toBe(2);
    const sortById = (xs: MistakeEvent[]) => [...xs].sort((x, y) => (x.id < y.id ? -1 : 1));
    expect(sortById(await db.mistakes.toArray())).toEqual(sortById(before));
    expect(await restoreMistakes(removed)).toBe(0);
    expect(await db.mistakes.count()).toBe(2);
  });
});

describe('markRange', () => {
  it('adds one mark per word every time, even for words already marked in the session', async () => {
    const s = await startSession();
    await addSessionMistake('1:2:2', 1, s.id);
    const added = await markRange(
      [
        { wordKey: '1:2:1', page: 1 },
        { wordKey: '1:2:2', page: 1 },
        { wordKey: '1:2:3', page: 1 },
        { wordKey: '1:2:3', page: 1 },
      ],
      s.id,
    );
    expect(added.map((e) => e.wordKey)).toEqual(['1:2:1', '1:2:2', '1:2:3']);
    expect(await db.mistakes.count()).toBe(4);
    const again = await markRange([{ wordKey: '1:2:1', page: 1 }, { wordKey: '1:2:2', page: 1 }], s.id);
    expect(again).toHaveLength(2);
    expect(await db.mistakes.where('wordKey').equals('1:2:2').count()).toBe(3);
    // Undo of a batch removes exactly that batch
    await deleteMistakes(again.map((e) => e.id));
    expect(await db.mistakes.count()).toBe(4);
    expect(await db.mistakes.where('wordKey').equals('1:2:2').count()).toBe(2);
  });

  it('is all-or-nothing: an invalid key writes nothing', async () => {
    const s = await startSession();
    await expect(
      markRange(
        [
          { wordKey: '1:2:1', page: 1 },
          { wordKey: '115:1:1', page: 1 },
        ],
        s.id,
      ),
    ).rejects.toThrow();
    expect(await db.mistakes.count()).toBe(0);
  });

  it('is all-or-nothing: a failing write rolls back the whole transaction', async () => {
    const s = await startSession();
    const before = await db.sessions.get(s.id);
    vi.spyOn(db.mistakes, 'bulkAdd').mockRejectedValueOnce(new Error('disk full'));
    await expect(markRange([{ wordKey: '1:2:1', page: 1 }, { wordKey: '1:2:2', page: 1 }], s.id)).rejects.toThrow('disk full');
    expect(await db.mistakes.count()).toBe(0);
    expect(await db.sessions.get(s.id)).toEqual(before);
  });
});

describe('sessions', () => {
  it('startSession finishes the active one; exactly one active', async () => {
    const a = await startSession();
    const b = await startSession({ range: { kind: 'juz', juz: 30 }, label: '  Juz Amma ' });
    const prev = await db.sessions.get(a.id);
    expect(prev?.endedAt).not.toBeNull();
    const active = await activeSessions();
    expect(active).toHaveLength(1);
    expect(active[0].id).toBe(b.id);
    expect(active[0].range).toEqual({ kind: 'juz', juz: 30 });
    expect(active[0].label).toBe('Juz Amma');
  });

  it('touchSession leaves a session idle past the limit alone (it is closed elsewhere)', async () => {
    const s = await startSession();
    const lastActiveAt = Date.now() - 31 * MIN;
    await db.sessions.update(s.id, { startedAt: lastActiveAt - MIN, lastActiveAt });
    const before = await db.sessions.get(s.id);
    await touchSession(s.id, 51);
    expect(await db.sessions.get(s.id)).toEqual(before);
  });

  it('rejects an invalid range', async () => {
    await expect(startSession({ range: { kind: 'juz', juz: 31 } })).rejects.toThrow(RangeError);
    expect(await db.sessions.count()).toBe(0);
  });

  it('touchSession adds distinct sorted pages; finishSession ends it; rename trims', async () => {
    const s = await startSession();
    await touchSession(s.id, 51);
    await touchSession(s.id, 50);
    await touchSession(s.id, 51);
    expect((await db.sessions.get(s.id))?.pages).toEqual([50, 51]);
    await renameSession(s.id, '  Evening  ');
    expect((await db.sessions.get(s.id))?.label).toBe('Evening');
    await renameSession(s.id, '   ');
    expect((await db.sessions.get(s.id))?.label).toBeUndefined();
    await finishSession(s.id);
    const done = await db.sessions.get(s.id);
    expect(done?.endedAt).toBeGreaterThanOrEqual(s.startedAt);
    await touchSession(s.id, 52);
    expect((await db.sessions.get(s.id))?.pages).toEqual([50, 51]);
  });

  it('deleteSession without deleteMistakes keeps events with sessionId null', async () => {
    const s = await startSession();
    await addSessionMistake('1:2:1', 1, s.id);
    await addSessionMistake('1:2:2', 1, s.id);
    const other = await markMistake({ wordKey: '1:3:1', page: 1 });
    await deleteSession(s.id, { deleteMistakes: false });
    expect(await db.sessions.get(s.id)).toBeUndefined();
    const events = await db.mistakes.toArray();
    expect(events).toHaveLength(3);
    expect(events.every((e) => e.sessionId === null)).toBe(true);
    expect(events.some((e) => e.id === other.id)).toBe(true);
  });

  it('deleteSession with deleteMistakes removes exactly that session\'s events', async () => {
    const s1 = await startSession();
    await addSessionMistake('1:2:1', 1, s1.id);
    await addSessionMistake('1:2:2', 1, s1.id);
    const s2 = await startSession();
    await addSessionMistake('1:2:1', 1, s2.id);
    const loose = await markMistake({ wordKey: '1:3:1', page: 1 });
    await deleteSession(s1.id, { deleteMistakes: true });
    const left = await db.mistakes.toArray();
    expect(left).toHaveLength(2);
    expect(left.map((e) => e.sessionId).sort()).toEqual([null, s2.id].sort());
    expect(left.some((e) => e.id === loose.id)).toBe(true);
    expect(await db.sessions.count()).toBe(1);
  });
});

describe('reconcileActiveSession', () => {
  it('finishes a session idle for 31 min at lastActiveAt', async () => {
    const s = await startSession();
    const now = Date.now();
    const lastActiveAt = now - 31 * MIN;
    await db.sessions.update(s.id, { startedAt: now - 60 * MIN, lastActiveAt });
    await reconcileActiveSession(now);
    expect((await db.sessions.get(s.id))?.endedAt).toBe(lastActiveAt);
    expect(await activeSessions()).toHaveLength(0);
  });

  it('leaves a session idle for 5 min untouched', async () => {
    const s = await startSession();
    const now = Date.now();
    await db.sessions.update(s.id, { lastActiveAt: now - 5 * MIN });
    const before = await db.sessions.get(s.id);
    await reconcileActiveSession(now);
    expect(await db.sessions.get(s.id)).toEqual(before);
    expect(SESSION_IDLE_MS).toBe(30 * MIN);
  });
});

function sampleFile(): BackupFile {
  const at = new Date(2026, 2, 12, 10, 0).getTime();
  return {
    app: 'hifz-reader',
    version: 1,
    exportedAt: at + 60 * MIN,
    sessions: [
      { id: 's1', startedAt: at, endedAt: at + 20 * MIN, lastActiveAt: at + 20 * MIN, day: '2026-03-12', range: { kind: 'surah', surah: 3 }, label: 'A', pages: [50] },
      { id: 's2', startedAt: at + 30 * MIN, endedAt: null, lastActiveAt: at + 40 * MIN, day: '2026-03-12', range: null, pages: [] },
    ],
    mistakes: [
      { id: 'm1', wordKey: '3:1:1', verseKey: '3:1', surah: 3, ayah: 1, word: 1, page: 50, sessionId: 's1', at: at + MIN, day: '2026-03-12' },
      { id: 'm2', wordKey: '3:2:1', verseKey: '3:2', surah: 3, ayah: 2, word: 1, page: 50, sessionId: null, at: at + 2 * MIN, day: '2026-03-12', note: 'n' },
    ],
  };
}

describe('backup', () => {
  it('parseBackup rejects malformed and foreign files', () => {
    expect(() => parseBackup('{}')).toThrow(BackupError);
    expect(() => parseBackup('not json')).toThrow(BackupError);
    expect(() => parseBackup('[]')).toThrow(BackupError);
    expect(() => parseBackup(JSON.stringify({ ...sampleFile(), app: 'other' }))).toThrow(BackupError);
    expect(() => parseBackup(JSON.stringify({ ...sampleFile(), version: 2 }))).toThrow(BackupError);
    expect(() => parseBackup(JSON.stringify({ ...sampleFile(), sessions: 'x' }))).toThrow(BackupError);
    expect(() => parseBackup(JSON.stringify({ ...sampleFile(), exportedAt: 'today' }))).toThrow(BackupError);
  });

  it('leaves out only structurally broken rows, counts them, and keeps the rest', () => {
    type RawRows = { mistakes: Record<string, unknown>[]; sessions: Record<string, unknown>[] };
    const cases: [string, (f: RawRows) => void][] = [
      ['unknown surah', (f) => (f.mistakes[0] = { ...f.mistakes[0], wordKey: '115:1:1', verseKey: '115:1', surah: 115 })],
      ['at not a number', (f) => (f.mistakes[0].at = 'yesterday')],
      ['session id not a string', (f) => (f.sessions[0].id = 7)],
      ['verseKey contradicts wordKey', (f) => (f.mistakes[0].verseKey = '3:2')],
      ['row not an object', (f) => ((f.mistakes as unknown[])[0] = 5)],
    ];
    for (const [label, mutate] of cases) {
      const f = JSON.parse(JSON.stringify(sampleFile()));
      mutate(f);
      const r = parseBackupReport(JSON.stringify(f));
      expect(r.rejected, label).toBe(1);
      expect(r.file.sessions.length + r.file.mistakes.length, label).toBe(3);
    }
  });

  it('normalises impossible dates instead of rejecting the row, and says how many', () => {
    const now = Date.now();
    const cases: [string, (f: BackupFile) => void][] = [
      ['at time 0', (f) => (f.mistakes[0].at = 0)],
      ['at too large', (f) => (f.mistakes[0].at = 8.64e15 + 1)],
      ['at far past', (f) => (f.mistakes[0].at = -1e17)],
      ['at before 2000', (f) => (f.mistakes[0].at = Date.UTC(1999, 11, 31))],
      ['at days ahead', (f) => (f.mistakes[0].at = now + 3 * 24 * 60 * MIN)],
      ['day month 00', (f) => (f.mistakes[0].day = '2026-00-00')],
      ['day 30 Feb', (f) => (f.mistakes[0].day = '2026-02-30')],
      ['session day', (f) => (f.sessions[0].day = '2026-13-01')],
      ['startedAt huge', (f) => (f.sessions[0].startedAt = 8.64e15 + 1)],
      ['endedAt huge', (f) => (f.sessions[0].endedAt = 1e300)],
      ['lastActiveAt huge', (f) => (f.sessions[1].lastActiveAt = 1e300)],
      ['ended before it started', (f) => (f.sessions[0].endedAt = f.sessions[0].startedAt - MIN)],
    ];
    for (const [label, mutate] of cases) {
      const f = sampleFile();
      mutate(f);
      const r = parseBackupReport(JSON.stringify(f));
      expect(r.rejected, label).toBe(0);
      expect(r.adjusted, label).toBe(1);
      expect(r.file.mistakes).toHaveLength(2);
      expect(r.file.sessions).toHaveLength(2);
      for (const m of r.file.mistakes) {
        expect(isSaneTime(m.at), label).toBe(true);
        expect(isCalendarDay(m.day), label).toBe(true);
      }
      for (const x of r.file.sessions) {
        expect(isSaneTime(x.startedAt) && isSaneTime(x.lastActiveAt), label).toBe(true);
        expect(x.endedAt === null || (isSaneTime(x.endedAt) && x.endedAt >= x.startedAt), label).toBe(true);
        expect(isCalendarDay(x.day), label).toBe(true);
      }
    }
    const silly = { ...sampleFile(), exportedAt: -1 };
    expect(() => parseBackup(JSON.stringify(silly))).not.toThrow();
    expect(parseBackupReport(JSON.stringify(sampleFile()))).toMatchObject({ adjusted: 0, rejected: 0 });
  });

  it('rejects words that do not exist, ayah-end markers, wrong pages and non-canonical keys', () => {
    const word = (wordKey: string, page: number, verseKey?: string) => {
      const [surah, ayah, w] = wordKey.split(':').map(Number);
      const f = sampleFile();
      f.mistakes[0] = { ...f.mistakes[0], wordKey: wordKey as never, verseKey: (verseKey ?? `${surah}:${ayah}`) as never, surah, ayah, word: w, page };
      return parseBackupReport(JSON.stringify(f)).rejected;
    };
    expect(word('1:1:99', 1)).toBe(1); // beyond the verse
    expect(word('1:1:5', 1)).toBe(1); // the ayah-end marker of 1:1
    expect(word('1:1:1', 300)).toBe(1); // page that does not hold it
    expect(word('2:255:01', 42, '2:255')).toBe(1); // leading zero
    expect(word('002:255:1', 42, '2:255')).toBe(1);
    expect(word('1:1:4', 1)).toBe(0); // last real word
    expect(word('2:282:128', 48)).toBe(0);
  });

  it('derives verseKey, surah, ayah, word and page from the word key when missing', () => {
    const f = JSON.parse(JSON.stringify(sampleFile()));
    for (const k of ['verseKey', 'surah', 'ayah', 'word', 'page']) delete f.mistakes[0][k];
    const r = parseBackupReport(JSON.stringify(f));
    expect(r).toMatchObject({ rejected: 0, adjusted: 1 });
    expect(r.file.mistakes[0]).toMatchObject({ wordKey: '3:1:1', verseKey: '3:1', surah: 3, ayah: 1, word: 1, page: 50 });
  });

  it('isWordKey accepts canonical keys only', () => {
    expect(isWordKey('2:255:1')).toBe(true);
    expect(isWordKey('2:255:01')).toBe(false);
    expect(isWordKey('002:255:1')).toBe(false);
    expect(isWordKey('2:0255:1')).toBe(false);
    expect(isWordKey('2:255:0')).toBe(false);
  });

  it('counts imported marks whose session is in neither the file nor the database', async () => {
    const f = sampleFile();
    f.mistakes[1] = { ...f.mistakes[1], sessionId: 'gone' };
    const res = await importBackup(parseBackup(JSON.stringify(f)));
    expect(res).toEqual({ sessionsAdded: 2, mistakesAdded: 2, skipped: 0, unlinked: 1 });
    expect((await db.mistakes.get('m2'))?.sessionId).toBe('gone');
  });

  it('previewImport reports what a merge would add without writing', async () => {
    const file = parseBackup(JSON.stringify(sampleFile()));
    expect(await previewImport(file)).toEqual({ sessions: 2, mistakes: 2, skipped: 0 });
    expect(await db.mistakes.count()).toBe(0);
    await importBackup(file);
    expect(await previewImport(file)).toEqual({ sessions: 0, mistakes: 0, skipped: 4 });
  });

  it('export keeps every stored row, even ones stamped while the clock was wrong', async () => {
    await importBackup(parseBackup(JSON.stringify(sampleFile())));
    await db.mistakes.add({ ...sampleFile().mistakes[0], id: 'huge', at: 8.64e15 + 1 });
    await db.sessions.add({ ...sampleFile().sessions[0], id: 'bad-day', day: '2026-00-00' });
    const file = await exportBackup();
    expect(file.mistakes.map((m) => m.id).sort()).toEqual(['huge', 'm1', 'm2']);
    expect(file.sessions.map((x) => x.id).sort()).toEqual(['bad-day', 's1', 's2']);
    const r = parseBackupReport(JSON.stringify(file));
    expect(r).toMatchObject({ rejected: 0, adjusted: 2 });
  });

  it('a time-0 mark and a mark days ahead survive export -> clearAll -> import (0 rows lost)', async () => {
    const s = await startSession();
    await addSessionMistake('3:1:1', 50, s.id);
    await finishSession(s.id);
    // written while the device clock was wrong
    await markMistake({ wordKey: '3:2:1', page: 50, at: 0 });
    await markMistake({ wordKey: '3:3:1', page: 50, at: Date.now() + 5 * 24 * 60 * MIN });
    const before = { s: await db.sessions.count(), m: await db.mistakes.count() };
    const text = JSON.stringify(await exportBackup());
    await clearAll();
    const report = parseBackupReport(text);
    expect(report).toMatchObject({ rejected: 0, adjusted: 2 });
    const res = await importBackup(report.file);
    expect(res).toMatchObject({ sessionsAdded: before.s, mistakesAdded: before.m, skipped: 0 });
    expect(await db.mistakes.count()).toBe(before.m);
    for (const m of await db.mistakes.toArray()) expect(isSaneTime(m.at)).toBe(true);
  });

  it('parseBackup drops unknown fields', () => {
    const raw = JSON.parse(JSON.stringify(sampleFile()));
    raw.mistakes[0].evil = '<script>';
    raw.sessions[0].range.extra = 1;
    const parsed = parseBackup(JSON.stringify(raw));
    expect(parsed.mistakes[0]).not.toHaveProperty('evil');
    expect(parsed.sessions[0].range).toEqual({ kind: 'surah', surah: 3 });
  });

  it('import merges, never overwrites, and is idempotent', async () => {
    const file = parseBackup(JSON.stringify(sampleFile()));
    const first = await importBackup(file);
    expect(first).toEqual({ sessionsAdded: 2, mistakesAdded: 2, skipped: 0, unlinked: 0 });
    // an imported active session is stored finished at lastActiveAt
    const s2 = await db.sessions.get('s2');
    expect(s2?.endedAt).toBe(s2?.lastActiveAt);
    // local edit must survive a re-import
    await db.mistakes.update('m2', { note: 'local' });
    const snapshot = { s: await db.sessions.toArray(), m: await db.mistakes.toArray() };
    const second = await importBackup(file);
    expect(second).toEqual({ sessionsAdded: 0, mistakesAdded: 0, skipped: 4, unlinked: 0 });
    expect({ s: await db.sessions.toArray(), m: await db.mistakes.toArray() }).toEqual(snapshot);
    expect((await db.mistakes.get('m2'))?.note).toBe('local');
  });

  it('import never deletes existing rows and skips duplicate ids inside the file', async () => {
    const mine = await markMistake({ wordKey: '1:1:1', page: 1 });
    const file = sampleFile();
    file.mistakes.push({ ...file.mistakes[0] });
    const res = await importBackup(parseBackup(JSON.stringify(file)));
    expect(res).toEqual({ sessionsAdded: 2, mistakesAdded: 2, skipped: 1, unlinked: 0 });
    expect(await db.mistakes.get(mine.id)).toBeTruthy();
    expect(await db.mistakes.count()).toBe(3);
  });

  it('export -> clearAll -> import round-trips to deep-equal data', async () => {
    const s = await startSession({ range: { kind: 'pages', from: 50, to: 52 }, label: 'R' });
    await touchSession(s.id, 50);
    await addSessionMistake('3:1:1', 50, s.id);
    await markRange([{ wordKey: '3:2:1', page: 50 }, { wordKey: '3:2:2', page: 50 }], s.id);
    await finishSession(s.id);
    await markMistake({ wordKey: '3:3:1', page: 50, note: 'x', type: 'tashkeel' });
    const before = { s: await db.sessions.toArray(), m: await db.mistakes.toArray() };
    const exported = await exportBackup();
    const text = JSON.stringify(exported);
    await clearAll();
    expect(await db.mistakes.count()).toBe(0);
    const res = await importBackup(parseBackup(text));
    expect(res.skipped).toBe(0);
    const sortById = <T extends { id: string }>(xs: T[]) => [...xs].sort((a, b) => (a.id < b.id ? -1 : 1));
    expect(sortById(await db.sessions.toArray())).toEqual(sortById(before.s));
    expect(sortById(await db.mistakes.toArray())).toEqual(sortById(before.m));
  });
});

describe('rows already in the database are read defensively', () => {
  it('saneEvents / saneSessions keep rows with odd dates (made safe to show) and drop only rows naming no word', () => {
    const good = sampleFile();
    const events: MistakeEvent[] = [
      ...good.mistakes,
      { ...good.mistakes[0], id: 'x1', at: 8.64e15 + 1 },
      { ...good.mistakes[0], id: 'x2', day: '2026-00-00' },
      { ...good.mistakes[0], id: 'x3', at: Number.NaN },
      { ...good.mistakes[0], id: 'x4', wordKey: '1:1:99' as never },
      { ...good.mistakes[0], id: 'x5', page: 0 },
      { ...good.mistakes[0], id: 'x6', at: 0, day: '1970-01-01' },
      { ...good.mistakes[0], id: 'x7', verseKey: undefined as never },
    ];
    const read = saneEvents(events);
    expect(read.map((e) => e.id)).toEqual(['m1', 'm2', 'x1', 'x2', 'x3', 'x5', 'x6', 'x7']);
    for (const e of read) {
      expect(isDateTime(e.at)).toBe(true);
      expect(isCalendarDay(e.day)).toBe(true);
      expect(e.verseKey).toBe(`${e.surah}:${e.ayah}`);
      expect(e.page).toBe(50);
    }
    expect(read.find((e) => e.id === 'x6')?.at).toBe(0); // a formattable odd time is shown as stored
    expect(() => juzCounts(read)).not.toThrow();
    const sessions: Session[] = [
      ...good.sessions,
      { ...good.sessions[0], id: 'y1', startedAt: 8.64e15 + 1 },
      { ...good.sessions[0], id: 'y2', endedAt: 1e300 },
      { ...good.sessions[0], id: 'y3', day: 'yesterday' },
      { ...good.sessions[0], id: 'y4', pages: null as never },
      { ...good.sessions[0], id: 7 as never },
    ];
    const rs = saneSessions(sessions);
    expect(rs.map((x) => x.id)).toEqual(['s1', 's2', 'y1', 'y2', 'y3', 'y4']);
    for (const x of rs) {
      expect(isDateTime(x.startedAt) && isDateTime(x.lastActiveAt)).toBe(true);
      expect(x.endedAt === null || isDateTime(x.endedAt)).toBe(true);
      expect(isCalendarDay(x.day)).toBe(true);
      expect(Array.isArray(x.pages)).toBe(true);
    }
  });

  it('isCalendarDay accepts real local days only', () => {
    expect(isCalendarDay('2026-12-09')).toBe(true);
    expect(isCalendarDay('2024-02-29')).toBe(true);
    expect(isCalendarDay('2026-02-29')).toBe(false);
    expect(isCalendarDay('2026-00-10')).toBe(false);
    expect(isCalendarDay('26-1-1')).toBe(false);
    expect(isCalendarDay(20261209 as never)).toBe(false);
  });
});

describe('migration guard', () => {
  it('rows written under schema v1 are intact when opened with the current schema', async () => {
    const name = 'hifz-migration-test';
    await Dexie.delete(name);
    // Frozen copy of the shipped v1 schema. Do not edit when adding versions.
    const v1 = new Dexie(name);
    v1.version(1).stores({
      mistakes: 'id, wordKey, verseKey, sessionId, at, day, page, surah',
      sessions: 'id, startedAt, endedAt, day',
      kv: 'key',
    });
    const session: Session = { id: 'old-s', startedAt: 1, endedAt: 2, lastActiveAt: 2, day: '2025-01-01', range: null, pages: [1] };
    const event: MistakeEvent = {
      id: 'old-m', wordKey: '1:1:1', verseKey: '1:1', surah: 1, ayah: 1, word: 1, page: 1, sessionId: 'old-s', at: 1, day: '2025-01-01',
    };
    await v1.table('sessions').add(session);
    await v1.table('mistakes').add(event);
    await v1.table('kv').put({ key: 'k', value: 1 });
    v1.close();

    const current = new HifzDB(name);
    expect(await current.sessions.get('old-s')).toEqual(session);
    expect(await current.mistakes.get('old-m')).toEqual(event);
    expect(await current.mistakes.where('sessionId').equals('old-s').count()).toBe(1);
    expect((await current.kv.get('k'))?.value).toBe(1);
    current.close();
    await Dexie.delete(name);
  });
});
