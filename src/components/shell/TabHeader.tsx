'use client';

/*
 * The large-title header of the tab screens and pushed views (LAYOUT_PLAN §1.7), for the screens
 * to compose at the top of their content.
 *
 *  - Phone (< 768 px): the system LargeTitleHeader. A 34/41 title in the content that condenses
 *    into a 44 px sticky bar on scroll; the bar takes glass and a hairline once content is under it
 *    (`data-scroll-edge`, F020). Trailing: the screen's own `actions`, then search and gear. Leading:
 *    the route's back capsule on pushed views (`‹ Progress`, `‹ Sessions`).
 *  - Tablet and desktop: the title stays large in the content, under the shell's top band, which
 *    carries the tab pill, the live mini pill, Search ⌘K and the gear; the back capsule (`leading`)
 *    is portalled into its leading slot. Here the large-title row keeps the title (or `titleSlot`),
 *    its subtitle and the screen's own `actions` trailing (Recite again, the ⋯ menu).
 */

import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { BackCapsule, LargeTitleHeader } from '@/components/system/LargeTitle';
import { useMediaQuery } from '@/components/system/Sheet';
import { cn } from '@/lib/utils';
import { useBandLeadingSlot } from './band-slot';
import { GearButton, SearchCircle } from './ChromeButtons';
import { useRoute } from './ShellTabBar';

/**
 * The default back link of a pushed view (§1.7, §3.13, §3.14), or null on a tab root. Used when a
 * screen passes no `leading`.
 */
export function useBackLink(): { href: string; label: string } | null {
  const route = useRoute();
  const params = useSearchParams();
  const split = useMediaQuery('(min-width: 1024px)');
  if (route !== '/sessions') return null;
  // With `?id` phones and tablets push the detail over the list; from 1024 px both panes show, so
  // the way back is to Progress.
  if (params.get('id') !== null && !split) return { href: '/sessions', label: 'Sessions' };
  return { href: '/progress', label: 'Progress' };
}

export function TabHeader({
  title,
  subtitle,
  leading,
  titleSlot,
  actions,
  className,
}: {
  title: string;
  subtitle?: React.ReactNode;
  /** The back capsule of a pushed view. Phone: the compact bar's leading slot. From 768 px: portalled
   *  into the shell top band's leading slot. Defaults to the route's own back link. */
  leading?: React.ReactNode;
  /** Replaces the large h1, e.g. an EditableTitle. `title` still names the compact bar. */
  titleSlot?: React.ReactNode;
  /** The screen's own trailing controls (before search and gear on phone). */
  actions?: React.ReactNode;
  className?: string;
}): React.JSX.Element {
  const wide = useMediaQuery('(min-width: 768px)');
  const back = useBackLink();
  const slot = useBandLeadingSlot();
  const lead = leading ?? (back ? <BackCapsule href={back.href} label={back.label} /> : null);

  if (!wide) {
    return (
      <LargeTitleHeader
        title={title}
        subtitle={subtitle}
        titleSlot={titleSlot}
        className={cn('h-[calc(2.75rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)]', className)}
        leading={lead}
        actions={
          <>
            {actions}
            <SearchCircle />
            <GearButton />
          </>
        }
      />
    );
  }

  return (
    <>
    {lead && slot && createPortal(lead, slot)}
    <div data-tab-header className={cn('flex items-end gap-3 pt-2 pb-3', className)}>
      <div className="min-w-0 flex-1">
        {titleSlot ?? <h1 className="text-large-title text-label">{title}</h1>}
        {subtitle && <p className="mt-0.5 text-subhead text-label-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 pb-1">{actions}</div>}
    </div>
    </>
  );
}
