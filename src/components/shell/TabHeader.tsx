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
 *    its subtitle and the screen's own `actions` trailing (Recite again, the ⋯ menu). It lines up
 *    with the left edge of the shared content column (`TabColumn`), the same x on every tab.
 *    As the page scrolls, the row fades out before its cap height meets the band's bottom edge, so
 *    a title is never left half under the glass (GATE4: `progress-bottom-1440`). A focused control
 *    in the row brings it back.
 */

/** Distance (px) from the h1 box's top to its cap height, at the large-title size (34/41). */
const CAP_INSET = 6;

/**
 * Scroll-linked fade of the wide title row: opacity 1 at rest, 0 by the time the title's caps reach
 * the band's bottom edge. Linear in scroll, not an animation, so reduced motion does not apply.
 * Writes `--title-fade` on the row (no React state per frame).
 */
function useUnderBandFade(row: React.RefObject<HTMLDivElement | null>, on: boolean): void {
  useLayoutEffect(() => {
    const el = row.current;
    if (!on || !el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const band = document.querySelector('header[data-top-band]');
      const edge = band ? band.getBoundingClientRect().bottom : 0;
      const h1 = el.querySelector('h1, [data-editable-title]') ?? el;
      const top = h1.getBoundingClientRect().top + CAP_INSET;
      const rest = top + window.scrollY; // where the caps sit with the page at the top
      const span = Math.max(1, rest - edge);
      const o = Math.min(1, Math.max(0, (top - edge) / span));
      el.style.setProperty('--title-fade', o.toFixed(3));
      el.toggleAttribute('data-under-band', o === 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
      el.style.removeProperty('--title-fade');
      el.removeAttribute('data-under-band');
    };
  }, [row, on]);
}

import { useLayoutEffect, useRef } from 'react';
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
  const rowRef = useRef<HTMLDivElement>(null);
  useUnderBandFade(rowRef, wide);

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
    <div
      ref={rowRef}
      data-tab-header
      className={cn('flex items-end gap-3 pt-2 pb-3 opacity-[var(--title-fade,1)] focus-within:opacity-100', className)}
    >
      <div className="min-w-0 flex-1">
        {titleSlot ?? <h1 className="text-large-title text-label">{title}</h1>}
        {subtitle && <p className="mt-0.5 text-subhead text-label-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 pb-1">{actions}</div>}
    </div>
    </>
  );
}
