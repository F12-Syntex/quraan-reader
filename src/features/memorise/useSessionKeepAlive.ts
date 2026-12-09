'use client';

import { useEffect, useRef } from 'react';
import { reconcileActiveSession, touchSession } from '@/lib/db/actions';
import type { Session } from '@/lib/db/schema';
import { infoToast, isStale } from './session-utils';

const TICK_MS = 30_000;
const TOUCH_EVERY_MS = 60_000;

/**
 * Keeps the active session's `lastActiveAt` honest while the reader is open:
 *  - while the user is interacting (pointer, keys, scroll), touch the session about once a minute,
 *    so reading one page for a long time without marking never looks idle;
 *  - when the tab comes back, on the first interaction, or on a tick, a session whose stored
 *    lastActiveAt is > 30 min old is finished at that time (the rule reconcileActiveSession applies
 *    on app start), so a tab left open overnight never produces a 10-hour session.
 */
export function useSessionKeepAlive(session: Session | null | undefined): void {
  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
  }, [session]);

  const id = session?.id;
  useEffect(() => {
    if (!id) return;
    let lastInteraction = Date.now();
    let lastTouch = Date.now();
    let closing = false;
    let touching = false;

    /** Staleness is judged on the stored lastActiveAt alone, BEFORE any interaction can touch it. */
    const closeIfStale = (): boolean => {
      const s = latest.current;
      if (!s || s.id !== id || !isStale(s)) return false;
      if (!closing) {
        closing = true;
        reconcileActiveSession()
          .then(() => infoToast('Your session ended after 30 idle minutes.', { duration: 6000 }))
          .catch((e: unknown) => console.warn('memorise: closing an idle session failed', e))
          .finally(() => {
            closing = false;
          });
      }
      return true;
    };

    // Capture phase on window: runs before any page-turn or tap handler can write to the session.
    const onActivity = () => {
      lastInteraction = Date.now();
      closeIfStale();
    };
    const tick = () => {
      if (document.visibilityState !== 'visible' || closeIfStale()) return;
      const now = Date.now();
      if (touching || now - lastInteraction >= TOUCH_EVERY_MS || now - lastTouch < TOUCH_EVERY_MS) return;
      touching = true;
      lastTouch = now;
      touchSession(id)
        .catch((e: unknown) => console.warn('memorise: keep-alive failed', e))
        .finally(() => {
          touching = false;
        });
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    const opts = { passive: true, capture: true } as const;
    const kinds = ['pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'] as const;
    for (const k of kinds) window.addEventListener(k, onActivity, opts);
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(tick, TICK_MS);
    return () => {
      for (const k of kinds) window.removeEventListener(k, onActivity, opts);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, [id]);
}
