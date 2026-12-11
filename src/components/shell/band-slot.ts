'use client';

import { useSyncExternalStore } from 'react';

/**
 * Slots in the top band (tablet and desktop, off the reader). The band registers each element with
 * a callback ref; TabHeader portals into them, so the screen still owns what is drawn there:
 *
 *  - leading: a pushed view's back capsule (`‹ Progress`, LAYOUT_PLAN §1.3, §1.7);
 *  - title: the compact title that names the screen once its large title has scrolled away;
 *  - actions: the screen's own actions (Recite again, ⋯), kept reachable in the band then.
 *
 * Only one TabHeader owns the title and actions slots: the last one in document order, so in the
 * Sessions split view the detail column's header names the band, not the list pane's.
 */
function makeSlot() {
  let el: HTMLElement | null = null;
  const listeners = new Set<() => void>();
  return {
    set(next: HTMLElement | null): void {
      if (el === next) return;
      el = next;
      listeners.forEach((l) => l());
    },
    use(): HTMLElement | null {
      return useSyncExternalStore(
        (cb) => {
          listeners.add(cb);
          return () => listeners.delete(cb);
        },
        () => el,
        () => null,
      );
    },
  };
}

const leading = makeSlot();
const title = makeSlot();
const actions = makeSlot();

export const setBandLeadingSlot = (el: HTMLElement | null): void => leading.set(el);
export const useBandLeadingSlot = (): HTMLElement | null => leading.use();
export const setBandTitleSlot = (el: HTMLElement | null): void => title.set(el);
export const useBandTitleSlot = (): HTMLElement | null => title.use();
export const setBandActionsSlot = (el: HTMLElement | null): void => actions.set(el);
export const useBandActionsSlot = (): HTMLElement | null => actions.use();

/* ----- which TabHeader owns the title and actions slots ----- */
const headers = new Set<HTMLElement>();
const ownerListeners = new Set<() => void>();
let owner: HTMLElement | null = null;

function electOwner(): void {
  let last: HTMLElement | null = null;
  for (const h of headers) {
    if (!last || last.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING) last = h;
  }
  if (last !== owner) {
    owner = last;
    ownerListeners.forEach((l) => l());
  }
}

/** Registers a wide TabHeader row; returns the unregister function. */
export function registerBandHeader(el: HTMLElement): () => void {
  headers.add(el);
  electOwner();
  return () => {
    headers.delete(el);
    electOwner();
  };
}

/** True when `el` is the TabHeader row that names the band. */
export function useIsBandOwner(el: HTMLElement | null): boolean {
  return useSyncExternalStore(
    (cb) => {
      ownerListeners.add(cb);
      return () => ownerListeners.delete(cb);
    },
    () => el !== null && owner === el,
    () => false,
  );
}
