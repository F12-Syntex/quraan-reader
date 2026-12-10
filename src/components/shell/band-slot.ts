'use client';

import { useSyncExternalStore } from 'react';

/**
 * The top band's leading slot (tablet and desktop, off the reader). The band registers the element
 * with a callback ref; TabHeader portals the screen's back capsule into it, so a pushed view's
 * `‹ Progress` sits in the band (LAYOUT_PLAN §1.3, §1.7) while the screen still owns the link.
 */
let slot: HTMLElement | null = null;
const listeners = new Set<() => void>();

export function setBandLeadingSlot(el: HTMLElement | null): void {
  if (slot === el) return;
  slot = el;
  listeners.forEach((l) => l());
}

export function useBandLeadingSlot(): HTMLElement | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => slot,
    () => null,
  );
}
