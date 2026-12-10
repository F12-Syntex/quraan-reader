'use client';

import { ChevronRight } from 'lucide-react';
import { HeroStat, StatTile } from '@/components/system/Stats';
import type { Totals } from '@/lib/db/derive';

const fmt = (n: number) => n.toLocaleString('en-US');
const days = (n: number) => (n === 1 ? 'day' : 'days');

/**
 * Streak hero plus the stat trio (F222, LAYOUT_PLAN §3.10). All five values keep their
 * `data-stat` / `data-value` hooks. The streak is the one number that answers "am I keeping up?",
 * so it is the hero; the Mistakes tile is a link to the Mistakes tab (Gate 3, point 6).
 *
 * Phone: hero full width, then three tiles in a row. Tablet: hero beside the three tiles stacked.
 * Desktop: hero over 4 of 12 columns, the tiles across the other 8.
 */
export function StatsRow({ totals }: { totals: Totals }): React.JSX.Element {
  return (
    <section aria-label="Totals" className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1fr_2fr]">
      <HeroStat
        label="Current streak"
        value={fmt(totals.current)}
        unit={days(totals.current)}
        data-stat="current"
        data-value={totals.current}
        className="flex flex-col justify-center"
        detail={
          <>
            Longest streak{' '}
            <span className="font-semibold text-label tabular-nums" data-stat="longest" data-value={totals.longest}>
              {fmt(totals.longest)}
            </span>{' '}
            {days(totals.longest)}
          </>
        }
      />
      <div className="grid grid-cols-3 gap-3 md:grid-cols-1 lg:grid-cols-3">
        <StatTile label="Sessions" value={fmt(totals.sessions)} data-stat="sessions" data-value={totals.sessions} />
        <StatTile label="Active days" value={fmt(totals.activeDays)} data-stat="activeDays" data-value={totals.activeDays} />
        <StatTile
          href="/mistakes"
          label="Mistakes"
          aria-label={`Mistakes, ${fmt(totals.mistakes)}. Open the Mistakes tab`}
          value={
            <span className="inline-flex items-center gap-0.5">
              {fmt(totals.mistakes)}
              <ChevronRight className="size-6 text-label-tertiary" strokeWidth={2.6} aria-hidden />
            </span>
          }
          data-stat="mistakes"
          data-value={totals.mistakes}
        />
      </div>
    </section>
  );
}
