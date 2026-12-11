'use client';

/*
 * The app's three destinations (LAYOUT_PLAN §1.1): Read, Progress, Mistakes, in the system TabBar.
 *
 *  - `PhoneTabBar`: the 56 px bottom capsule (< 768 px). On the reader it shares the bottom row with
 *    the idle session pill and is hidden while a session is live there (the pill takes the row, §1.3).
 *    Off the reader the shell's own bottom row places it (see AppHeader).
 *  - `DesktopTabBar`: the 44 px top-centre capsule (>= 768 px), in the top band of every route.
 *
 * `/sessions` (and `?id=`) is pushed inside Progress, so Progress stays highlighted there (F021:
 * `aria-current="page"` on the active tab; the bar is `nav[aria-label="Main"]`).
 */

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Activity, BookOpen, MessageSquareWarning } from 'lucide-react';
import { useMediaQuery } from '@/components/system/Sheet';
import { TabBar, type TabItem } from '@/components/system/TabBar';
import { formatClock } from '@/components/system/SessionPill';
import { useActiveSession, useSession } from '@/lib/db/hooks';
import { cn } from '@/lib/utils';

export const TABS: readonly TabItem[] = [
  { id: 'read', label: 'Read', icon: BookOpen, href: '/' },
  { id: 'progress', label: 'Progress', icon: Activity, href: '/progress' },
  { id: 'mistakes', label: 'Mistakes', icon: MessageSquareWarning, href: '/mistakes' },
];

export type TabId = 'read' | 'progress' | 'mistakes';

/** The route without a trailing slash ("/" stays "/"). */
export function useRoute(): string {
  const pathname = usePathname() ?? '/';
  return pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname;
}

/** Which tab a route belongs to: `/sessions` is pushed under Progress (§2). */
export function tabOf(route: string): TabId {
  if (route === '/progress' || route === '/sessions') return 'progress';
  if (route === '/mistakes') return 'mistakes';
  return 'read';
}

/** The phone tab bar. Renders nothing from 768 px, and nothing on the reader while a session is live. */
export function PhoneTabBar({ className }: { className?: string }): React.JSX.Element | null {
  const route = useRoute();
  const wide = useMediaQuery('(min-width: 768px)');
  const active = useActiveSession();
  if (wide) return null;
  if (route === '/' && active) return null;
  // 188 wide, but it gives way on a narrow row (under 364 px) so the session pill keeps its word
  return <TabBar form="phone" items={TABS} value={tabOf(route)} className={cn('w-[11.75rem] shrink', className)} />;
}

/** The top-centre tab pill (tablet and desktop). */
export function DesktopTabBar({ className }: { className?: string }): React.JSX.Element {
  const route = useRoute();
  return <TabBar form="desktop" items={TABS} value={tabOf(route)} className={className} />;
}

/** Seconds since `since`, ticking once a second. */
export function useElapsed(since: number | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (since === undefined) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [since]);
  return since === undefined ? 0 : Math.max(0, Math.floor((now - since) / 1000));
}

/** Live session numbers for the mini pill, or null when no session runs. */
export function useLiveSession(): { elapsed: number; count: number; label: string } | null {
  const active = useActiveSession();
  const detail = useSession(active?.id ?? '');
  const elapsed = useElapsed(active?.startedAt);
  if (!active) return null;
  const count = detail?.mistakes.length ?? 0;
  return { elapsed, count, label: formatClock(elapsed) };
}
