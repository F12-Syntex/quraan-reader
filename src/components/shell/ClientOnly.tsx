'use client';

import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/** Renders children only after mount (settings/IndexedDB do not exist during prerender). */
export function ClientOnly({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }): React.JSX.Element {
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return <>{mounted ? children : fallback}</>;
}
