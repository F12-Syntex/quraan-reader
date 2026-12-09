'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { useActivity, useDensity } from '@/lib/db/hooks';
import { ActivityCalendar } from './ActivityCalendar';
import { QuranHeatmap } from './QuranHeatmap';
import { StatsRow } from './StatsRow';
import { SurahBreakdown } from './SurahBreakdown';
import { useScreenReady } from './useScreenReady';

function SectionTitle({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <h2 className="mb-5 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">{children}</h2>;
}

/** Activity, streaks and where the mistakes sit in the mushaf. */
export function ProgressScreen(): React.JSX.Element {
  const activity = useActivity();
  const density = useDensity();
  const [now] = useState(() => Date.now());
  const loaded = activity !== undefined && density !== undefined;
  const ready = useScreenReady(loaded);
  const empty = loaded && activity.totals.sessions === 0 && activity.totals.mistakes === 0;

  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 pb-24 sm:px-8 sm:pt-12" data-screen-ready={ready ? 'true' : undefined}>
      <h1 className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Progress</h1>

      {!loaded && (
        <div className="mt-10 space-y-6" aria-busy="true">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      )}

      {empty && (
        <p className="mt-10 max-w-sm text-sm leading-6 text-muted-foreground" data-empty>
          No sessions yet. Start a recitation from the{' '}
          <Link href="/" className="text-foreground underline underline-offset-4">
            reader
          </Link>
          .
        </p>
      )}

      {loaded && !empty && (
        <>
          <section className="mt-8" aria-label="Totals">
            <StatsRow totals={activity.totals} />
          </section>

          <section className="mt-14" aria-labelledby="progress-calendar">
            <SectionTitle>
              <span id="progress-calendar">Recitation</span>
            </SectionTitle>
            <ActivityCalendar days={activity.days} now={now} />
          </section>

          <section className="mt-14" aria-labelledby="progress-quran">
            <SectionTitle>
              <span id="progress-quran">Mistakes across the Quran</span>
            </SectionTitle>
            <QuranHeatmap density={density} />
          </section>

          <section className="mt-14" aria-labelledby="progress-surahs">
            <SectionTitle>
              <span id="progress-surahs">By surah</span>
            </SectionTitle>
            <SurahBreakdown surahs={density.surahs} />
          </section>
        </>
      )}
    </div>
  );
}
