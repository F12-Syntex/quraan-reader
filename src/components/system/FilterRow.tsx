'use client';

/*
 * FilterToken / chips: adapted from the 21st.dev "Filter Chip" by alexander-rukin
 * (https://21st.dev/@alexander-rukin/components/chip, tab-chip-row demo): toggleable capsules that
 * keep their own width in a scrolling row, with aria-pressed so a test can read the state. Here the
 * mode chips are our SegmentedControl; the chip shape is kept for the removable active-filter
 * tokens and for the palette's grammar chips.
 */

import { ListFilter, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tip } from './Tooltip';

/** The control row: [segmented][filter circle][map toggle]. Sticky under the compact bar. */
export function FilterRow({ children, tokens, className }: { children: React.ReactNode; tokens?: React.ReactNode; className?: string }): React.JSX.Element {
  return (
    <div data-filter-row className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center gap-2">{children}</div>
      {tokens && <div className="flex flex-wrap items-center gap-1.5">{tokens}</div>}
    </div>
  );
}

/** "Sort & filter" circle. Shows a count badge when filters are active. Use as a Menu trigger. */
export function FilterCircle({ active = 0, className, ...rest }: { active?: number } & React.ButtonHTMLAttributes<HTMLButtonElement>): React.JSX.Element {
  const label = active > 0 ? `Sort and filter, ${active} active` : 'Sort and filter';
  return (
    <Tip label="Sort & filter">
      <button
        type="button"
        aria-label={label}
        data-filter-circle
        className={cn(
          'press focus-ring relative inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none',
          active > 0 ? 'bg-tint-fill text-tint' : 'glass glass-flat text-label hover:text-tint',
          className,
        )}
        {...rest}
      >
        <ListFilter className="size-[1.2rem]" strokeWidth={2.2} aria-hidden />
        {active > 0 && (
          <span aria-hidden className="absolute -top-0.5 -right-0.5 flex size-[1.125rem] items-center justify-center rounded-full bg-tint text-caption-2 font-bold text-tint-foreground tabular-nums">
            {active}
          </span>
        )}
      </button>
    </Tip>
  );
}

/** A removable active-filter token: "Juz 3 ×". */
export function FilterToken({ label, onRemove, className }: { label: string; onRemove(): void; className?: string }): React.JSX.Element {
  return (
    <span data-filter-token className={cn('inline-flex h-8 items-center gap-1 rounded-full bg-tint-fill pr-1 pl-3 text-subhead font-semibold text-tint', className)}>
      {label}
      <button
        type="button"
        aria-label={`Remove filter: ${label}`}
        onClick={onRemove}
        className="press focus-ring flex size-6 items-center justify-center rounded-full outline-none hover:bg-[color-mix(in_oklab,var(--tint)_18%,transparent)]"
      >
        <X className="size-3.5" strokeWidth={2.8} aria-hidden />
      </button>
    </span>
  );
}

/** A tappable chip (palette grammar chips: `2:255`, `p 50`, `yaseen`). */
export function Chip({ children, pressed, className, ...rest }: { pressed?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        'press focus-ring inline-flex h-8 shrink-0 items-center rounded-full px-3 text-subhead font-semibold whitespace-nowrap outline-none',
        pressed ? 'bg-tint text-tint-foreground' : 'bg-fill-tertiary text-label hover:bg-fill-secondary',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
