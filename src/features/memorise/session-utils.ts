'use client';

import { SESSION_IDLE_MS, startSession } from '@/lib/db/actions';
import type { Session, SessionRange } from '@/lib/db/schema';
import { JUZS, pagesOfJuz, SURAHS } from '@/lib/quran/meta';
import { destructiveUndoStatus, dismissStatus, errorStatus, infoStatus, undoStatus } from './status';

/*
 * The feature's messages. On the reader they go to the status line (status.ts, ReaderStatusLine);
 * the names are kept from the toast era so every call site reads the same.
 */

/** "Marked ×2 · Undo" and friends: one slot, a new message replaces the previous Undo (F105). */
export function undoToast(message: string, onUndo: () => void, opts?: { long?: boolean }): void {
  undoStatus(message, onUndo, opts);
}

/** Undo of an action that deletes history (Clear marks): 8 s, and the next mark cannot push it away. */
export function destructiveUndoToast(message: string, onUndo: () => void): void {
  destructiveUndoStatus(message, onUndo);
}

export function infoToast(message: string, opts?: { duration?: number }): void {
  infoStatus(message, { durationMs: opts?.duration });
}

/** Clears the routine message (e.g. when the marks sheet opens over it). */
export function dismissMemoriseToast(): void {
  dismissStatus();
}

/** Never fail silently when a write did not reach IndexedDB. */
export function saveFailed(e: unknown): void {
  console.warn('memorise: write failed', e);
  errorStatus('Could not save that change. Please try again.');
}

export function rangeLabel(range: SessionRange | null | undefined): string | null {
  if (!range) return null;
  switch (range.kind) {
    case 'surah':
      return SURAHS[range.surah - 1]?.name ?? `Surah ${range.surah}`;
    case 'juz':
      return `Juz ${range.juz}`;
    case 'pages':
      return range.from === range.to ? `Page ${range.from}` : `Pages ${range.from}–${range.to}`;
  }
}

export function sessionTitle(s: Pick<Session, 'label' | 'range'>): string {
  return s.label ?? rangeLabel(s.range) ?? 'Free recitation';
}

export function firstPageOfRange(range: SessionRange): number {
  switch (range.kind) {
    case 'surah':
      return SURAHS[range.surah - 1].page;
    case 'juz':
      return JUZS[range.juz - 1] ? pagesOfJuz(range.juz).from : 1;
    case 'pages':
      return Math.min(range.from, range.to);
  }
}

/** "4:07" / "1:02:09" */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** "45 s" / "12 min" / "1 h 5 min" */
export function formatDuration(ms: number): string {
  const sec = Math.max(0, Math.round(ms / 1000));
  if (sec < 60) return `${sec} s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const rest = min % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

/** [1,2,3,7,9,10] -> "1–3, 7, 9–10" */
export function formatPages(pages: number[]): string {
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i];
    let end = start;
    while (i + 1 < sorted.length && sorted[i + 1] === end + 1) end = sorted[++i];
    parts.push(start === end ? String(start) : `${start}–${end}`);
  }
  return parts.join(', ');
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** An active session nobody has touched for longer than the idle limit (e.g. tab left open overnight). */
export function isStale(s: Pick<Session, 'endedAt' | 'lastActiveAt'>, now: number = Date.now()): boolean {
  return s.endedAt === null && now - s.lastActiveAt > SESSION_IDLE_MS;
}

/**
 * Starts a fresh session with the same scope as a stale one. startSession closes the stale session
 * at its last activity (closingTime) and adds the new one in ONE transaction, so the live query
 * never reports "no session" in between and a tap after a long idle never stretches the old
 * session overnight. The caller says so in the toast of the mark that triggered it.
 */
export async function replaceStaleSession(s: Session): Promise<Session> {
  return startSession({ range: s.range, label: s.label });
}
