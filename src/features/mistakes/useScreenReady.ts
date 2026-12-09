'use client';

import { useEffect, useState } from 'react';

/**
 * Ready contract: true once `dataReady` holds and the fonts the rendered screen asked for have
 * finished loading (so `[data-screen-ready]` never precedes a pending Arabic/surah-name font).
 */
export function useScreenReady(dataReady: boolean): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!dataReady) return;
    let alive = true;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.fonts.ready.then(() => {
          if (alive) setReady(true);
        });
      }),
    );
    return () => {
      alive = false;
    };
  }, [dataReady]);
  return ready && dataReady;
}
