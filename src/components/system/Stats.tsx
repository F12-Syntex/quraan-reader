'use client';

/*
 * StatTile / HeroStat: anatomy from the 21st.dev "Stat Card" by beratberkayg
 * (https://21st.dev/@beratberkayg/components/stat-card): one big value over a quiet label. Its
 * moving halo, rotating ray and pulsing glow are dropped: on a glance screen the number is the
 * ornament. Rebuilt as surface cards on our type scale with tabular numerals.
 *
 * ActivityRing: adapted from the 21st.dev "Apple Activity Ring" by Kokonut UI
 * (https://21st.dev/@kokonutd/components/apple-activity-ring, MIT): an SVG track plus a round-capped
 * progress stroke drawn from 12 o'clock. One ring, our tint (or ink), no gradient or glow, and the
 * draw-in is CSS (dashoffset) that holds still under reduced motion.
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
  ring,
  className,
  ...rest
}: {
  value: React.ReactNode;
  unit?: string;
  label: string;
  detail?: React.ReactNode;
  /** Optional ring beside the number (e.g. streak vs longest). */
  ring?: React.ReactNode;
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>): React.JSX.Element {
  return (
    <div data-hero-stat className={cn(card, 'flex items-center justify-between gap-4 p-5', className)} {...rest}>
      <div className="min-w-0">
        <p className="text-subhead font-semibold text-label-secondary">{label}</p>
        <p className="mt-1 flex items-baseline gap-1.5">
          <span className="text-[3.5rem] leading-[1] font-bold tracking-[-0.03em] text-label tabular-nums">{value}</span>
          {unit && <span className="text-title-3 font-semibold text-label-secondary">{unit}</span>}
        </p>
        {detail && <p className="mt-2 text-footnote text-label-secondary">{detail}</p>}
      </div>
      {ring}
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
      <span className="mt-0.5 flex items-baseline gap-1">
        <span className="text-title-1 text-label tabular-nums">{value}</span>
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

/** One progress ring. `value / max` of the circle is drawn, from the top, clockwise. */
export function ActivityRing({
  value,
  max,
  size = 64,
  stroke = 8,
  tone = 'tint',
  label,
  children,
  className,
}: {
  value: number;
  max: number;
  size?: number;
  stroke?: number;
  tone?: 'tint' | 'ink';
  /** Accessible name, e.g. "5 of 8 days, longest streak". */
  label: string;
  children?: React.ReactNode;
  className?: string;
}): React.JSX.Element {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const frac = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-fill-tertiary" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={cn('activity-ring', tone === 'tint' ? 'stroke-tint' : 'stroke-label')}
          style={{ strokeDasharray: c, ['--ring-c' as string]: c, strokeDashoffset: c * (1 - frac) }}
        />
      </svg>
      {children && <span className="absolute inset-0 flex items-center justify-center text-footnote font-semibold text-label tabular-nums">{children}</span>}
    </div>
  );
}

/** "×8" count badge tinted by mistake level (1-4), the same fills as the page overlay. */
export function CountBadge({ count, level, className }: { count: number; level?: 1 | 2 | 3 | 4; className?: string }): React.JSX.Element {
  const lv = level ?? (count >= 5 ? 4 : count >= 3 ? 3 : count === 2 ? 2 : 1);
  return (
    <span
      data-count-badge
      data-m={lv}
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
