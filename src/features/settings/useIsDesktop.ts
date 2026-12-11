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

/** True at >= 768 px (the tablet and desktop forms). The settings inspector itself starts at 1024 (Sheet's INSPECTOR_MIN). */
export function useIsDesktop(): boolean {
  return useMatchMedia('(min-width: 768px)');
}

/** True on phone-width screens, where the glyph mushaf page always fills the width. */
export function useIsNarrow(): boolean {
  return useMatchMedia('(max-width: 639px)');
}
