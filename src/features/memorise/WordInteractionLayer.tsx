'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/system/ConfirmDialog';
import {
  addSessionMistake,
  deleteMistakes,
  markMistake,
  markRange,
  removeWordMistakes,
  restoreMistakes,
  SessionClosedError,
  undoMistake,
} from '@/lib/db/actions';
import { useActiveSession } from '@/lib/db/hooks';
import type { Session } from '@/lib/db/schema';
import { verseKeyOf } from '@/lib/quran/meta';
import type { WordKey } from '@/lib/quran/types';
import { useUi } from '@/lib/store/ui';
import { destructiveUndoToast, infoToast, isStale, plural, replaceStaleSession, saveFailed, undoToast } from './session-utils';
import { WordPopover, type PopoverTarget } from './WordPopover';

const NEW_SESSION_NOTE = 'new session (the earlier one ended after 30 idle min)';

const LONG_PRESS_MS = 450;
const MOVE_TOLERANCE_PX = 8;
const WORD_SELECTOR = '[data-word-key]';

interface Gesture {
  pointerId: number;
  pointerType: string;
  x: number;
  y: number;
  moved: boolean;
  longPressed: boolean;
  timer: number | undefined;
  /** The session as it was when the finger went down (it may be closed as idle a moment later). */
  session: Session | null | undefined;
}

interface WordHit {
  el: HTMLElement;
  wordKey: WordKey;
  page: number;
  isEnd: boolean;
}

function readWord(el: HTMLElement): WordHit | null {
  const wordKey = el.dataset.wordKey as WordKey | undefined;
  const page = Number(el.dataset.page);
  if (!wordKey || !Number.isInteger(page)) return null;
  return { el, wordKey, page, isEnd: el.hasAttribute('data-end') };
}

function vibrate(ms: number): void {
  try {
    navigator.vibrate?.(ms);
  } catch {
    // not supported / not allowed: ignore
  }
}

/**
 * The one delegated interaction layer around a reader view. Renderers only emit WordToken spans
 * (data-word-key, data-page, data-end); every tap, long-press and shift-click is handled here.
 *
 * In a session: every tap = one more mark on that word (×2, ×3 …), with an Undo in the status
 * line; single marks are removed from the live marks sheet. The range hint lives in the status line. Long-press / shift-click =
 * range start; the next tap marks every word in between. Ayah markers open the ayah sheet.
 * Outside a session: tap opens a small popover (gloss, count, Mark mistake, Clear marks).
 * A pointer that moved more than 8 px (scroll, swipe) never marks anything.
 */
export function WordInteractionLayer({ children }: { children: React.ReactNode }): React.JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);
  const active = useActiveSession();
  const activeRef = useRef<Session | null | undefined>(active);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  const anchor = useUi((s) => s.rangeAnchor);
  const setRangeAnchor = useUi((s) => s.setRangeAnchor);
  const openAyah = useUi((s) => s.openAyah);

  const [popover, setPopover] = useState<PopoverTarget | null>(null);
  const [clearTarget, setClearTarget] = useState<{ wordKey: WordKey; count: number } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const replacing = useRef<Promise<Session> | null>(null);

  /**
   * The session a write should go to; a session idle past the limit is closed and replaced first
   * (`replaced` = true, so the mark's toast can say so: one toast, not two racing for one slot).
   */
  const liveSession = useCallback(async (s: Session | null | undefined): Promise<{ session: Session | null; replaced: boolean }> => {
    if (!s) return { session: null, replaced: false };
    if (!isStale(s)) return { session: s, replaced: false };
    replacing.current ??= replaceStaleSession(s).finally(() => {
      replacing.current = null;
    });
    const next = await replacing.current;
    activeRef.current = next;
    return { session: next, replaced: true };
  }, []);

  const markInSession = useCallback(
    async (w: WordHit, s: Session) => {
      try {
        const { session, replaced } = await liveSession(s);
        if (!session) return;
        vibrate(8);
        const { event, count } = await addSessionMistake(w.wordKey, w.page, session.id);
        const marked = count > 1 ? `Marked ×${count}` : 'Marked';
        undoToast(
          replaced ? `${marked} · ${NEW_SESSION_NOTE}` : marked,
          () => {
            undoMistake(event.id).catch(saveFailed);
          },
          { long: replaced },
        );
      } catch (e) {
        if (e instanceof SessionClosedError) infoToast('That session has ended. Start a new one to keep marking.');
        else saveFailed(e);
      }
    },
    [liveSession],
  );

  const completeRange = useCallback(
    async (anchorKey: WordKey, target: WordHit, s: Session | null | undefined) => {
      setRangeAnchor(null);
      const root = rootRef.current;
      if (!root) return;
      const tokens = Array.from(root.querySelectorAll<HTMLElement>(WORD_SELECTOR));
      const a = tokens.findIndex((t) => t.dataset.wordKey === anchorKey);
      const b = tokens.indexOf(target.el);
      if (a < 0 || b < 0) {
        infoToast('The first word of the range is no longer on this page.');
        return;
      }
      const words = tokens
        .slice(Math.min(a, b), Math.max(a, b) + 1)
        .map(readWord)
        .filter((w): w is WordHit => w !== null && !w.isEnd)
        .map((w) => ({ wordKey: w.wordKey, page: w.page }));
      if (words.length === 0) return;
      try {
        const { session, replaced } = await liveSession(s);
        vibrate(12);
        const added = await markRange(words, session?.id ?? null);
        if (added.length === 0) return;
        const ids = added.map((e) => e.id);
        const msg = `Marked ${plural(added.length, 'word')}`;
        undoToast(
          replaced ? `${msg} · ${NEW_SESSION_NOTE}` : msg,
          () => {
            deleteMistakes(ids).catch(saveFailed);
          },
          { long: replaced },
        );
      } catch (e) {
        if (e instanceof SessionClosedError) infoToast('That session has ended. Start a new one to keep marking.');
        else saveFailed(e);
      }
    },
    [liveSession, setRangeAnchor],
  );

  /** Long-press / shift-click: set the range start, cancel it (same word), or finish the range. */
  const rangeGesture = useCallback(
    (w: WordHit, s: Session | null | undefined) => {
      const current = useUi.getState().rangeAnchor;
      if (current === w.wordKey) {
        setRangeAnchor(null);
      } else if (current) {
        void completeRange(current, w, s);
      } else if (!w.isEnd) {
        setPopover(null);
        vibrate(15);
        setRangeAnchor(w.wordKey);
      }
    },
    [completeRange, setRangeAnchor],
  );

  const tap = useCallback(
    (w: WordHit, s: Session | null | undefined) => {
      const current = useUi.getState().rangeAnchor;
      if (current) {
        void completeRange(current, w, s);
        return;
      }
      if (w.isEnd) {
        setPopover(null);
        openAyah(verseKeyOf(w.wordKey));
        return;
      }
      if (s === undefined) return; // session state still loading: do nothing rather than guess
      if (s) void markInSession(w, s);
      else setPopover({ el: w.el, wordKey: w.wordKey, page: w.page });
    },
    [completeRange, openAyah, markInSession],
  );

  const wordFrom = (target: EventTarget | null): WordHit | null => {
    const root = rootRef.current;
    if (!(target instanceof Element) || !root) return null;
    const el = target.closest<HTMLElement>(WORD_SELECTOR);
    return el && root.contains(el) ? readWord(el) : null;
  };

  const clearGestureTimer = () => {
    const g = gesture.current;
    if (g?.timer !== undefined) {
      window.clearTimeout(g.timer);
      g.timer = undefined;
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!e.isPrimary) {
      // a second finger (pinch) cancels everything
      clearGestureTimer();
      if (g) g.moved = true;
      return;
    }
    clearGestureTimer();
    if (e.pointerType === 'mouse' && e.button !== 0) {
      gesture.current = null;
      return;
    }
    const next: Gesture = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      longPressed: false,
      timer: undefined,
      session: activeRef.current,
    };
    gesture.current = next;
    const w = wordFrom(e.target);
    if (!w || w.isEnd) return;
    next.timer = window.setTimeout(() => {
      next.timer = undefined;
      if (next.moved || gesture.current !== next) return;
      next.longPressed = true;
      rangeGesture(w, next.session);
    }, LONG_PRESS_MS);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId || g.moved) return;
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > MOVE_TOLERANCE_PX) {
      g.moved = true;
      clearGestureTimer();
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.pointerId !== e.pointerId) return;
    clearGestureTimer();
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > MOVE_TOLERANCE_PX) g.moved = true;
  };

  const onPointerCancel = () => {
    clearGestureTimer();
    if (gesture.current) gesture.current.moved = true;
  };

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const g = gesture.current;
    gesture.current = null;
    if (g && (g.moved || g.longPressed)) return;
    const w = wordFrom(e.target);
    if (!w) return;
    e.preventDefault();
    // Decide with the session as it was at pointer-down: the keep-alive may close an idle session
    // on that same pointer-down, and the tap must then go to a fresh session, not to the popover.
    const s = g && g.session !== undefined ? g.session : activeRef.current;
    if (e.shiftKey) rangeGesture(w, s);
    else tap(w, s);
  };

  /** Keyboard: Enter / Space on a focused word or ayah marker acts like a tap (Shift = range). */
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const target = e.target instanceof HTMLElement && e.target.matches(WORD_SELECTOR) ? e.target : null;
    const w = target && rootRef.current?.contains(target) ? readWord(target) : null;
    if (!w) return;
    e.preventDefault();
    if (e.shiftKey) rangeGesture(w, activeRef.current);
    else tap(w, activeRef.current);
  };

  const onContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    // a touch long-press on a word is ours (range start), not the browser's menu
    const type = gesture.current?.pointerType;
    if ((type === 'touch' || type === 'pen') && wordFrom(e.target)) e.preventDefault();
  };

  // Esc cancels a pending range.
  useEffect(() => {
    if (!anchor) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRangeAnchor(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [anchor, setRangeAnchor]);

  // Starting or finishing a session closes an open popover (taps now mean something else).
  // (State adjusted during render, React's recommended alternative to a syncing effect.)
  const activeId = active?.id ?? null;
  const [popoverSession, setPopoverSession] = useState(activeId);
  if (popoverSession !== activeId) {
    setPopoverSession(activeId);
    setPopover(null);
  }

  useEffect(
    () => () => {
      const t = gesture.current?.timer;
      if (t !== undefined) window.clearTimeout(t);
    },
    [],
  );

  const markFromPopover = useCallback(async (t: PopoverTarget) => {
    setPopover(null);
    try {
      const e = await markMistake({ wordKey: t.wordKey, page: t.page, sessionId: null });
      vibrate(8);
      undoToast('Marked', () => {
        undoMistake(e.id).catch(saveFailed);
      });
    } catch (err) {
      saveFailed(err);
    }
  }, []);

  const confirmClear = useCallback(async () => {
    const t = clearTarget;
    setClearTarget(null);
    if (!t) return;
    try {
      const removed = await removeWordMistakes(t.wordKey);
      destructiveUndoToast(`Cleared ${plural(removed.length, 'mark')}`, () => {
        restoreMistakes(removed).catch(saveFailed);
      });
    } catch (err) {
      saveFailed(err);
    }
  }, [clearTarget]);

  return (
    <div
      ref={rootRef}
      data-memorise={activeId ? 'session' : 'reading'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onContextMenu={onContextMenu}
      className="[&_[data-word-key]]:cursor-pointer"
    >
      {children}
      <WordPopover
        target={popover}
        onClose={() => setPopover(null)}
        onMark={markFromPopover}
        onClear={(wordKey, count) => {
          setPopover(null);
          setClearTarget({ wordKey, count });
        }}
        onMeaning={(wordKey) => {
          setPopover(null);
          openAyah(verseKeyOf(wordKey));
        }}
      />
      {/* The clear-marks confirm (LAYOUT_PLAN §3.15, F143): deletes every recorded mistake of one
          word (its whole history). Keep is focused so Enter never destroys. */}
      <ConfirmDialog
        open={clearTarget !== null}
        onOpenChange={(open) => {
          if (!open) setClearTarget(null);
        }}
        title="Clear this word’s marks?"
        message={
          clearTarget
            ? `This deletes all ${plural(clearTarget.count, 'recorded mistake')} on ${clearTarget.wordKey}, from every session. You can undo this right after.`
            : ''
        }
        cancelLabel="Keep"
        confirmLabel="Clear marks"
        destructive
        onConfirm={() => void confirmClear()}
        data={{ 'data-clear-marks-dialog': true }}
      />
    </div>
  );
}
