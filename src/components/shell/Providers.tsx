'use client';

import { useEffect, useState } from 'react';
import { ThemeProvider, useTheme } from 'next-themes';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { reconcileActiveSession } from '@/lib/db/actions';
import '@/lib/db/devtools';
import { MistakeStatsProvider } from '@/lib/db/hooks';
import { ClientOnly } from './ClientOnly';

let startup: Promise<void> | null = null;

/**
 * Runs reconcileActiveSession() once per app load and renders children only afterwards, so no
 * reader effect (e.g. touchSession) can revive a stale session before it is finished.
 */
function AfterStartup({ children }: { children: React.ReactNode }): React.JSX.Element | null {
  const [done, setDone] = useState(false);
  useEffect(() => {
    let alive = true;
    startup ??= reconcileActiveSession().catch((e: unknown) => {
      // Usually IndexedDB is blocked (private mode, storage disabled): say so once instead of
      // letting taps on words silently do nothing.
      console.warn('reconcileActiveSession failed', e);
      toast('This browser is not letting Hifz Reader save. Mistakes cannot be recorded here.', {
        id: 'storage-unavailable',
        duration: 12000,
      });
    });
    startup.then(() => {
      if (alive) setDone(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  return done ? <>{children}</> : null;
}

const THEME_COLOR = { light: '#f7f3ea', dark: '#0b0b0c' } as const;

/**
 * The static theme-color tags follow the OS scheme; once the in-app theme is known, point both at
 * it so the mobile browser bar matches the page (e.g. Dark chosen on a light OS).
 */
function ThemeColorSync(): null {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (resolvedTheme !== 'light' && resolvedTheme !== 'dark') return;
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => {
      m.content = THEME_COLOR[resolvedTheme];
    });
  }, [resolvedTheme]);
  return null;
}

/** App-wide providers. Everything that touches IndexedDB or localStorage mounts client-side only. */
export function Providers({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ClientOnly>
        <ThemeColorSync />
        <MistakeStatsProvider>
          <TooltipProvider delayDuration={400}>
            <AfterStartup>{children}</AfterStartup>
            <Toaster position="bottom-center" visibleToasts={1} />
          </TooltipProvider>
        </MistakeStatsProvider>
      </ClientOnly>
    </ThemeProvider>
  );
}
