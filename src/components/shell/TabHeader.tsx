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
 *    As the page scrolls, the title and subtitle fade out before the caps meet the band's bottom
 *    edge, so a title is never left half under the glass (GATE4: `progress-bottom-1440`); the
 *    actions stay until just before they would meet the edge, then fade too.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'next/navigation';
import { BackCapsule, LargeTitleHeader } from '@/components/system/LargeTitle';
import { useMediaQuery } from '@/components/system/Sheet';
import { cn } from '@/lib/utils';
import { registerBandHeader, useBandActionsSlot, useBandLeadingSlot, useBandTitleSlot, useIsBandOwner } from './band-slot';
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

/** Distance (px) from the h1 box's top to its cap height, at the large-title size (34/41). */
const CAP_INSET = 6;
/** The row's top padding (`pt-2`): with the page at rest the h1 sits this far under the band. */
const ROW_PAD = 8;
/** The actions fade over the last 12 px before their top meets the band. */
const ACTION_SPAN = 12;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * The iOS large-title hand-off, for the wide header row. As the page scrolls:
 *  - the title block (h1 and subtitle) goes from 1 at rest to 0 by the time its caps reach the
 *    band's bottom edge (over the first ROW_PAD + CAP_INSET px), and the band's compact title
 *    fades in on the same curve, so the screen is always named;
 *  - the trailing actions (Recite again, ⋯) stay until just before their own top would meet the
 *    edge, then hand over to a copy in the band's trailing area on the same curve.
 * Linear in scroll; under reduced motion each hand-off is a cut at the midpoint, with no
 * in-between frames. A capture listener sees the window and any pane that scrolls the header (the
 * sticky Sessions list pane). A part that has faded out takes no pointer input and is inert (unless
 * it holds focus), so there is one live copy of each control.
 * Returns whether the band copy of the actions should be mounted (only while it can be seen, so
 * the page has a single copy at rest).
 */
function useUnderBandFade(
  row: React.RefObject<HTMLDivElement | null>,
  on: boolean,
  band: { owner: boolean; title: HTMLElement | null; actions: HTMLElement | null },
): boolean {
  const [bandActions, setBandActions] = useState(false);
  const { owner, title: titleSlot, actions: actionsSlot } = band;
  useLayoutEffect(() => {
    const el = row.current;
    if (!on || !el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const shape = (v: number) => (reduce.matches ? (v >= 0.5 ? 1 : 0) : clamp01(v));
    const paint = (part: HTMLElement | null, o: number, inert: boolean) => {
      if (!part) return;
      part.style.setProperty('--title-fade', o.toFixed(3));
      part.toggleAttribute('data-under-band', o === 0);
      if (inert) part.inert = o === 0 && !part.contains(document.activeElement);
    };
    let frame = 0;
    const read = () => {
      frame = 0;
      const edge = document.querySelector('header[data-top-band]')?.getBoundingClientRect().bottom ?? 0;
      const tPart = el.querySelector<HTMLElement>('[data-tab-title]');
      const aPart = el.querySelector<HTMLElement>('[data-tab-actions]');
      const h1 = tPart?.querySelector('h1, [data-editable-title]') ?? tPart;
      const tf = h1 ? shape((h1.getBoundingClientRect().top + CAP_INSET - edge) / (ROW_PAD + CAP_INSET)) : 1;
      const af = aPart ? shape((aPart.getBoundingClientRect().top - edge) / ACTION_SPAN) : 1;
      paint(tPart, tf, false);
      paint(aPart, af, true);
      if (owner) {
        paint(titleSlot, 1 - tf, false);
        paint(actionsSlot, 1 - af, true);
        titleSlot?.closest('header')?.toggleAttribute('data-compact', tf < 1);
        setBandActions(!!aPart && af < 1);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    reduce.addEventListener('change', onScroll);
    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
      reduce.removeEventListener('change', onScroll);
      if (frame) cancelAnimationFrame(frame);
      for (const part of [...el.querySelectorAll<HTMLElement>('[data-tab-title], [data-tab-actions]'), ...(owner ? [titleSlot, actionsSlot] : [])]) {
        if (!part) continue;
        part.style.removeProperty('--title-fade');
        part.removeAttribute('data-under-band');
        part.inert = false;
      }
      if (owner) titleSlot?.closest('header')?.removeAttribute('data-compact');
    };
  }, [row, on, owner, titleSlot, actionsSlot]);
  return owner && bandActions;
}

/** Classes of a fading part: its opacity, no pointer input once gone, focus brings it back. */
const FADE = 'opacity-[var(--title-fade,1)] focus-within:opacity-100 data-[under-band]:pointer-events-none data-[under-band]:focus-within:pointer-events-auto';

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
  const [rowEl, setRowEl] = useState<HTMLDivElement | null>(null);
  const setRow = useCallback((node: HTMLDivElement | null) => {
    rowRef.current = node;
    setRowEl(node);
  }, []);
  const owner = useIsBandOwner(rowEl);
  const titleSlotEl = useBandTitleSlot();
  const actionsSlotEl = useBandActionsSlot();
  const showBandActions = useUnderBandFade(rowRef, wide, { owner, title: titleSlotEl, actions: actionsSlotEl });
  useEffect(() => (wide && rowEl ? registerBandHeader(rowEl) : undefined), [wide, rowEl]);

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
    {owner && titleSlotEl && createPortal(<span className="block truncate">{title}</span>, titleSlotEl)}
    {owner && actionsSlotEl && showBandActions && actions && createPortal(actions, actionsSlotEl)}
    <div
      ref={setRow}
      data-tab-header
      className={cn('flex items-end gap-3 pt-2 pb-3', className)}
    >
      <div data-tab-title className={cn('min-w-0 flex-1', FADE)}>
        {titleSlot ?? <h1 className="text-large-title text-label">{title}</h1>}
        {subtitle && <p className="mt-0.5 text-subhead text-label-secondary">{subtitle}</p>}
      </div>
      {actions && (
        <div data-tab-actions className={cn('flex shrink-0 items-center gap-2 pb-1', FADE)}>
          {actions}
        </div>
      )}
    </div>
    </>
  );
}
