'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { ThemeProvider, useTheme } from 'next-themes';
import { toast } from 'sonner';
import { useMediaQuery } from '@/components/system/Sheet';
import { GlassToaster } from '@/components/system/Toaster';
import { TipProvider } from '@/components/system/Tooltip';
import { reconcileActiveSession } from '@/lib/db/actions';
import '@/lib/db/devtools';
import { MistakeStatsProvider } from '@/lib/db/hooks';
import { ClientOnly } from './ClientOnly';
import { useRoute } from './ShellTabBar';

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

// Modal surfaces only: the desktop settings / ayah inspector and the live marks card are
// non-modal (the page stays live), so a toast keeps its normal home while they are open.
const OPEN_MODAL = [
  '[role="dialog"][data-state="open"]:not([data-sheet-form="inspector"]):not([data-sheet-form="anchored"]):not([data-radix-popper-content-wrapper] *)',
  '[role="alertdialog"][data-state="open"]',
].join(', ');

/** True while a modal sheet, the palette or an alert is open (Radix marks its content). */
function useModalOpen(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mo = new MutationObserver(cb);
      mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state'] });
      return () => mo.disconnect();
    },
    () => document.querySelector(OPEN_MODAL) !== null,
    () => false,
  );
}

/**
 * Toast homes (LAYOUT_PLAN §1.4). Off the reader: the glass capsule above the bottom row (phone) or
 * bottom-centre (desktop). While a modal sheet or dialog is open: top-centre over the dimmed backdrop. On
 * the reader, memorise feedback lives in the status line and never goes through sonner; the other
 * toasts there (F127 storage, backup results) sit top-centre within the top band, clear of the
 * paper, the status line and the session pill.
 */
function ShellToaster(): React.JSX.Element {
  const route = useRoute();
  const overlay = useModalOpen();
  const wide = useMediaQuery('(min-width: 768px)');
  if (route === '/' && !overlay) {
    // Inside the top band's own height, over chrome (the tab pill or the title row) for its few
    // seconds: anywhere lower would sit on the paper, and no toast is ever drawn over ayat (§0.1).
    const inBand = `calc(${wide ? 10 : 8}px + env(safe-area-inset-top))`;
    return <GlassToaster placement="top" offset={inBand} mobileOffset={inBand} />;
  }
  return <GlassToaster placement={overlay ? 'top' : 'bottom'} />;
}

/** App-wide providers. Everything that touches IndexedDB or localStorage mounts client-side only. */
export function Providers({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <ClientOnly>
        <ThemeColorSync />
        <MistakeStatsProvider>
          <TipProvider delayDuration={400}>
            <AfterStartup>{children}</AfterStartup>
            <ShellToaster />
          </TipProvider>
        </MistakeStatsProvider>
      </ClientOnly>
    </ThemeProvider>
  );
}
