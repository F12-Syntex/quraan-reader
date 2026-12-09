import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteSession,
  finishSession,
  markMistake,
  markRange,
  reconcileActiveSession,
  removeWordMistakes,
  renameSession,
  SESSION_IDLE_MS,
  startSession,
  toggleSessionMistake,
  touchSession,
  undoMistake,
} from './actions';
import { BackupError, exportBackup, importBackup, parseBackup, type BackupFile } from './backup';
import { aggregateByWord } from './derive';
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
});

describe('toggleSessionMistake', () => {
  it('toggling twice leaves no event', async () => {
    const s = await startSession();
    const a = await toggleSessionMistake('2:255:3', 42, s.id);
    expect(a.action).toBe('added');
    expect(await db.mistakes.count()).toBe(1);
    const b = await toggleSessionMistake('2:255:3', 42, s.id);
    expect(b.action).toBe('removed');
    expect(b.event.id).toBe(a.event.id);
    expect(await db.mistakes.count()).toBe(0);
  });

  it('same word in two sessions counts twice across two sessions', async () => {
    const s1 = await startSession();
    await toggleSessionMistake('2:255:3', 42, s1.id);
    const s2 = await startSession();
    await toggleSessionMistake('2:255:3', 42, s2.id);
    const events = await db.mistakes.toArray();
    expect(events).toHaveLength(2);
    const stat = aggregateByWord(events, Date.now()).get('2:255:3');
    expect(stat?.count).toBe(2);
    expect(stat?.sessions).toBe(2);
    expect(stat?.level).toBe(2);
  });

  it('records the parsed key and the local day', async () => {
    const s = await startSession();
    const { event } = await toggleSessionMistake('3:7:12', 50, s.id);
    expect(event).toMatchObject({ verseKey: '3:7', surah: 3, ayah: 7, word: 12, page: 50, sessionId: s.id });
    expect(event.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('rejects invalid keys and unknown sessions', async () => {
    const s = await startSession();
    await expect(toggleSessionMistake('115:1:1', 1, s.id)).rejects.toThrow(RangeError);
    await expect(toggleSessionMistake('1:1:1', 1, 'nope')).rejects.toThrow();
    expect(await db.mistakes.count()).toBe(0);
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

  it('removeWordMistakes deletes every event of one word only', async () => {
    await markMistake({ wordKey: '1:2:1', page: 1 });
    await markMistake({ wordKey: '1:2:1', page: 1 });
    await markMistake({ wordKey: '1:2:2', page: 1 });
    expect(await removeWordMistakes('1:2:1')).toBe(2);
    expect((await db.mistakes.toArray()).map((e) => e.wordKey)).toEqual(['1:2:2']);
  });
});

describe('markRange', () => {
  it('skips words already marked in the session and returns only added events', async () => {
    const s = await startSession();
    await toggleSessionMistake('1:2:2', 1, s.id);
    const added = await markRange(
      [
        { wordKey: '1:2:1', page: 1 },
        { wordKey: '1:2:2', page: 1 },
        { wordKey: '1:2:3', page: 1 },
        { wordKey: '1:2:3', page: 1 },
      ],
      s.id,
    );
    expect(added.map((e) => e.wordKey)).toEqual(['1:2:1', '1:2:3']);
    expect(await db.mistakes.count()).toBe(3);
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
    await toggleSessionMistake('1:2:1', 1, s.id);
    await toggleSessionMistake('1:2:2', 1, s.id);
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
    await toggleSessionMistake('1:2:1', 1, s1.id);
    await toggleSessionMistake('1:2:2', 1, s1.id);
    const s2 = await startSession();
    await toggleSessionMistake('1:2:1', 1, s2.id);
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
    const bad = sampleFile();
    bad.mistakes[0] = { ...bad.mistakes[0], wordKey: '115:1:1', verseKey: '115:1', surah: 115 };
    expect(() => parseBackup(JSON.stringify(bad))).toThrow(BackupError);
    const badNum = JSON.parse(JSON.stringify(sampleFile()));
    badNum.mistakes[0].at = 'yesterday';
    expect(() => parseBackup(JSON.stringify(badNum))).toThrow(BackupError);
    const badId = JSON.parse(JSON.stringify(sampleFile()));
    badId.sessions[0].id = 7;
    expect(() => parseBackup(JSON.stringify(badId))).toThrow(BackupError);
    const mismatch = JSON.parse(JSON.stringify(sampleFile()));
    mismatch.mistakes[0].verseKey = '3:2';
    expect(() => parseBackup(JSON.stringify(mismatch))).toThrow(BackupError);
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
    expect(first).toEqual({ sessionsAdded: 2, mistakesAdded: 2, skipped: 0 });
    // an imported active session is stored finished at lastActiveAt
    const s2 = await db.sessions.get('s2');
    expect(s2?.endedAt).toBe(s2?.lastActiveAt);
    // local edit must survive a re-import
    await db.mistakes.update('m2', { note: 'local' });
    const snapshot = { s: await db.sessions.toArray(), m: await db.mistakes.toArray() };
    const second = await importBackup(file);
    expect(second).toEqual({ sessionsAdded: 0, mistakesAdded: 0, skipped: 4 });
    expect({ s: await db.sessions.toArray(), m: await db.mistakes.toArray() }).toEqual(snapshot);
    expect((await db.mistakes.get('m2'))?.note).toBe('local');
  });

  it('import never deletes existing rows and skips duplicate ids inside the file', async () => {
    const mine = await markMistake({ wordKey: '1:1:1', page: 1 });
    const file = sampleFile();
    file.mistakes.push({ ...file.mistakes[0] });
    const res = await importBackup(parseBackup(JSON.stringify(file)));
    expect(res).toEqual({ sessionsAdded: 2, mistakesAdded: 2, skipped: 1 });
    expect(await db.mistakes.get(mine.id)).toBeTruthy();
    expect(await db.mistakes.count()).toBe(3);
  });

  it('export -> clearAll -> import round-trips to deep-equal data', async () => {
    const s = await startSession({ range: { kind: 'pages', from: 50, to: 52 }, label: 'R' });
    await touchSession(s.id, 50);
    await toggleSessionMistake('3:1:1', 50, s.id);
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
