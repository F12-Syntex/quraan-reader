'use client';

import { useEffect, useState } from 'react';
import { ThemeProvider } from 'next-themes';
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
    startup ??= reconcileActiveSession().catch((e: unknown) => console.warn('reconcileActiveSession failed', e));
    startup.then(() => {
      if (alive) setDone(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  return done ? <>{children}</> : null;
}

/** App-wide providers. Everything that touches IndexedDB or localStorage mounts client-side only. */
export function Providers({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ClientOnly>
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
