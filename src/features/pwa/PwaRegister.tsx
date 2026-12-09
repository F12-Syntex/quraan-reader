'use client';

import { useEffect } from 'react';

const WARM = /^\/(_next\/static|fonts|data)\//;
const MAX_WARM = 300;

/** Same-origin static resources the page already loaded before the worker controlled it. */
function loadedResources(): string[] {
  const urls = new Set<string>();
  for (const e of performance.getEntriesByType('resource')) {
    try {
      const u = new URL(e.name);
      if (u.origin === location.origin && WARM.test(u.pathname)) urls.add(u.pathname + u.search);
    } catch {
      // ignore unparsable entries
    }
    if (urls.size >= MAX_WARM) break;
  }
  return [...urls];
}

async function register(): Promise<void> {
  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
  await navigator.serviceWorker.ready;
  // The first visit is not controlled yet; hand the worker what this load fetched so an offline
  // reload after one visit has its scripts, fonts and data.
  reg.active?.postMessage({ type: 'warm', urls: loadedResources() });
}

/**
 * Registers /sw.js in production builds only, and adds the iOS home-screen icon link (React
 * hoists <link> into <head>; the root layout's metadata has no apple icon).
 */
export function PwaRegister(): React.JSX.Element {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const go = () => {
      register().catch((e: unknown) => console.warn('Service worker registration failed', e));
    };
    if (document.readyState === 'complete') {
      go();
      return;
    }
    window.addEventListener('load', go, { once: true });
    return () => window.removeEventListener('load', go);
  }, []);

  return <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" sizes="180x180" />;
}
