'use client';

/*
 * StatTile / HeroStat: anatomy from the 21st.dev "Stat Card" by beratberkayg
 * (https://21st.dev/@beratberkayg/components/stat-card): one big value over a quiet label. Its
 * moving halo, rotating ray and pulsing glow are dropped: on a glance screen the number is the
 * ornament. Rebuilt as surface cards on our type scale with tabular numerals.

 *
 * The Activity Ring (21st 3223) was cut at Gate 3: the product has no goal for a ring to measure.
 */

import Link from 'next/link';
import { cn } from '@/lib/utils';

const card = 'corner-continuous rounded-[var(--radius-2xl)] bg-surface p-4 shadow-[0_0_0_0.5px_var(--separator)]';

/** The Progress hero: current streak as one big numeral. */
export function HeroStat({
  value,
  unit,
  label,
  detail,
  className,
  ...rest
}: {
  value: React.ReactNode;
  unit?: string;
  label: string;
  detail?: React.ReactNode;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>): React.JSX.Element {
  return (
    <div data-hero-stat className={cn(card, 'p-5', className)} {...rest}>
      <div className="min-w-0">
        <p className="text-subhead font-semibold text-label-secondary">{label}</p>
        <p className="mt-1 flex items-baseline gap-1.5">
          <span className="text-[3.5rem] leading-[1] font-bold tracking-[-0.03em] text-label tabular-nums">{value}</span>
          {unit && <span className="text-title-3 font-semibold text-label-secondary">{unit}</span>}
        </p>
        {detail && <p className="mt-2 text-footnote text-label-secondary">{detail}</p>}
      </div>
    </div>
  );
}

/** A small stat: label over value. Becomes a link when `href` is set (the Mistakes tile). */
export function StatTile({
  label,
  value,
  unit,
  href,
  className,
  ...rest
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  href?: string;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, 'children'>): React.JSX.Element {
  const inner = (
    <>
      <span className="text-footnote font-semibold text-label-secondary">{label}</span>
      {/* min-w-0 down the chain so a long value (a session's range, "Al-Mumtahanah") wraps inside
          the tile instead of pushing past it; values are never truncated */}
      <span className="mt-0.5 flex min-w-0 items-baseline gap-1">
        <span className="min-w-0 text-title-1 text-label tabular-nums">{value}</span>
        {unit && <span className="text-footnote text-label-secondary">{unit}</span>}
      </span>
    </>
  );
  const cls = cn(card, 'flex min-w-0 flex-col p-3.5', className);
  return href ? (
    <Link href={href} data-stat-tile className={cn(cls, 'press focus-ring outline-none hover:bg-surface-elevated')} {...rest}>
      {inner}
    </Link>
  ) : (
    <div data-stat-tile className={cls} {...rest}>
      {inner}
    </div>
  );
}

/** "×8" count badge tinted by mistake level (1-4), the same fills as the page overlay. */
export function CountBadge({ count, level, className }: { count: number; level?: 1 | 2 | 3 | 4; className?: string }): React.JSX.Element {
  const lv = level ?? (count >= 5 ? 4 : count >= 3 ? 3 : count === 2 ? 2 : 1);
  return (
    <span
      data-count-badge
      // `data-level`, not `data-m`: the reader overlay's global `[data-m]` rule would repaint the
      // badge's fill and radius
      data-level={lv}
      className={cn(
        'inline-flex h-6 min-w-9 shrink-0 items-center justify-center rounded-full px-2 text-footnote font-semibold text-label tabular-nums',
        lv === 1 && 'bg-mistake-1',
        lv === 2 && 'bg-mistake-2',
        lv === 3 && 'bg-mistake-3',
        lv === 4 && 'bg-mistake-4',
        className,
      )}
    >
      ×{count}
    </span>
  );
}

/** A keyboard hint (⌘K, ↵, esc). */
export function Kbd({ children, className }: { children: React.ReactNode; className?: string }): React.JSX.Element {
  return (
    <kbd className={cn('inline-flex h-5 min-w-5 items-center justify-center rounded-[var(--radius-xs)] bg-fill-tertiary px-1.5 font-sans text-caption-2 font-semibold text-label-secondary', className)}>
      {children}
    </kbd>
  );
}
