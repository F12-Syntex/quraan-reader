'use client';

import { useEffect, useRef } from 'react';
import { reconcileActiveSession, SESSION_IDLE_MS, touchSession } from '@/lib/db/actions';
import type { Session } from '@/lib/db/schema';
import { infoToast, isStale } from './session-utils';

const TICK_MS = 30_000;
const TOUCH_EVERY_MS = 60_000;

/**
 * Keeps the active session's `lastActiveAt` honest while the reader is open:
 *  - while the user is interacting (pointer, keys, scroll), touch the session about once a minute,
 *    so reading one page for a long time without marking never looks idle;
 *  - when the tab comes back (or a tick finds) a session untouched for > 30 min with no
 *    interaction, finish it at its last activity (the same rule reconcileActiveSession applies on
 *    app start), so a tab left open overnight never produces a 10-hour session.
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
    let busy = false;
    const onActivity = () => {
      lastInteraction = Date.now();
    };
    const tick = async () => {
      const s = latest.current;
      if (busy || !s || s.id !== id || document.visibilityState !== 'visible') return;
      const now = Date.now();
      busy = true;
      try {
        if (now - lastInteraction < TOUCH_EVERY_MS) {
          if (now - lastTouch >= TOUCH_EVERY_MS) {
            lastTouch = now;
            await touchSession(id);
          }
        } else if (isStale(s, now) && now - lastInteraction > SESSION_IDLE_MS) {
          await reconcileActiveSession(now);
          infoToast('Your session ended after 30 idle minutes.', { duration: 6000 });
        }
      } catch (e) {
        console.warn('memorise: keep-alive failed', e);
      } finally {
        busy = false;
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void tick();
    };
    const opts = { passive: true, capture: true } as const;
    const kinds = ['pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'] as const;
    for (const k of kinds) window.addEventListener(k, onActivity, opts);
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(() => void tick(), TICK_MS);
    return () => {
      for (const k of kinds) window.removeEventListener(k, onActivity, opts);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, [id]);
}
