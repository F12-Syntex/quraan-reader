'use client';

import { useEffect } from 'react';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { reconcileActiveSession } from '@/lib/db/actions';
import '@/lib/db/devtools';
import { MistakeStatsProvider } from '@/lib/db/hooks';
import { ClientOnly } from './ClientOnly';

let reconciled = false;

function StartupTasks(): null {
  useEffect(() => {
    if (reconciled) return;
    reconciled = true;
    reconcileActiveSession().catch((e: unknown) => console.warn('reconcileActiveSession failed', e));
  }, []);
  return null;
}

/** App-wide providers. Everything that touches IndexedDB or localStorage mounts client-side only. */
export function Providers({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ClientOnly>
        <MistakeStatsProvider>
          <TooltipProvider delayDuration={400}>
            <StartupTasks />
            {children}
            <Toaster position="bottom-center" visibleToasts={1} />
          </TooltipProvider>
        </MistakeStatsProvider>
      </ClientOnly>
    </ThemeProvider>
  );
}
