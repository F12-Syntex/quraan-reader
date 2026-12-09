'use client';

import { useCallback, useSyncExternalStore } from 'react';

function useMatchMedia(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/** True at >= 768 px (right-hand Sheet); false on phones (bottom Drawer). */
export function useIsDesktop(): boolean {
  return useMatchMedia('(min-width: 768px)');
}

/** True on phone-width screens, where the glyph mushaf page always fills the width. */
export function useIsNarrow(): boolean {
  return useMatchMedia('(max-width: 639px)');
}
