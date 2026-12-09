'use client';

import { toast } from 'sonner';
import { SESSION_IDLE_MS, startSession } from '@/lib/db/actions';
import type { Session, SessionRange } from '@/lib/db/schema';
import { JUZS, pagesOfJuz, SURAHS } from '@/lib/quran/meta';

/**
 * Routine toasts from this feature share one slot (a new mark replaces the previous "Undo"), each
 * with a fresh id: sonner drops a toast created with the id of one still animating out, which lost
 * the Undo of a range started right after a mark.
 */
let toastSeq = 0;
let currentToastId: string | null = null;
function nextToastId(): string {
  if (currentToastId) toast.dismiss(currentToastId);
  currentToastId = `memorise-${++toastSeq}`;
  return currentToastId;
}
const UNDO_TOAST_MS = 2500;
/** Undo of a destructive action (Clear marks): long enough to notice, and never replaced. */
const DESTRUCTIVE_UNDO_MS = 8000;
/** The destructive Undo on screen, if any. It sits top-centre, apart from routine toasts. */
let protectedToastId: string | null = null;

/**
 * The Toaster sits bottom-centre, where the session bar lives; lift our toasts above the bar.
 * (Absolute `bottom: 0` + margin-bottom moves the toast up without touching sonner's transforms.)
 */
const LIFT = { marginBottom: 'calc(3.75rem + env(safe-area-inset-bottom))', pointerEvents: 'none' } as const;
/** Only the toast's button takes taps, so a toast never swallows a tap meant for a word under it. */
const CLASSES = { actionButton: 'pointer-events-auto', cancelButton: 'pointer-events-auto' } as const;

/**
 * `top`: for toasts raised from the open live-marks panel, which fills the space above the bar
 * (unless a destructive Undo holds the top; then it goes to the bottom like the rest).
 */
export function undoToast(message: string, onUndo: () => void, opts?: { top?: boolean }): void {
  const top = opts?.top && protectedToastId === null;
  toast(message, {
    id: nextToastId(),
    duration: UNDO_TOAST_MS,
    position: top ? 'top-center' : undefined,
    style: top ? { pointerEvents: 'none' } : LIFT,
    classNames: CLASSES,
    action: { label: 'Undo', onClick: onUndo },
  });
}

/**
 * Undo for an action that deletes history: shown for 8 s at the top, where routine toasts (marks,
 * notices) never go, so the next mark cannot push it away.
 */
export function destructiveUndoToast(message: string, onUndo: () => void): void {
  if (protectedToastId) toast.dismiss(protectedToastId);
  const id = `memorise-keep-${++toastSeq}`;
  protectedToastId = id;
  const release = () => {
    if (protectedToastId === id) protectedToastId = null;
  };
  toast(message, {
    id,
    duration: DESTRUCTIVE_UNDO_MS,
    position: 'top-center',
    style: { pointerEvents: 'none' },
    classNames: CLASSES,
    action: {
      label: 'Undo',
      onClick: () => {
        release();
        onUndo();
      },
    },
    onDismiss: release,
    onAutoClose: release,
  });
}

export function infoToast(message: string, opts?: { action?: { label: string; onClick(): void }; duration?: number }): void {
  toast(message, { id: nextToastId(), duration: opts?.duration ?? 4000, style: LIFT, classNames: CLASSES, action: opts?.action });
}

/** Clears this feature's toast (e.g. so the range chip never sits under a stale "Marked · Undo"). */
export function dismissMemoriseToast(): void {
  if (currentToastId) toast.dismiss(currentToastId);
}

/** Never fail silently when a write did not reach IndexedDB. */
export function saveFailed(e: unknown): void {
  console.warn('memorise: write failed', e);
  toast.error('Could not save that change. Please try again.', { id: nextToastId(), style: LIFT, duration: 5000 });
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
