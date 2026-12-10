'use client';

import { useState } from 'react';
import Link from 'next/link';
import { TabHeader } from '@/components/shell/TabHeader';
import { GlassButton } from '@/components/system/GlassButton';
import { EmptyState, Skeleton } from '@/components/system/States';
import { useActivity, useSessions } from '@/lib/db/hooks';
import { ActivityCalendar } from './ActivityCalendar';
import { RecentSessions } from './RecentSessions';
import { StatsRow } from './StatsRow';
import { useScreenReady } from './useScreenReady';

/**
 * Progress (LAYOUT_PLAN §3.10): "am I keeping up?". Large title, the streak hero with the stat
 * trio, the recitation calendar, and the recent sessions with one "See all". Where the mistakes
 * sit in the mushaf moved to Mistakes → Map.
 */
export function ProgressScreen(): React.JSX.Element {
  const activity = useActivity();
  const sessions = useSessions();
  const [now] = useState(() => Date.now());
  const loaded = activity !== undefined && sessions !== undefined;
  const ready = useScreenReady(loaded);
  const empty = loaded && activity.totals.sessions === 0 && activity.totals.mistakes === 0;

  return (
    <div
      className="mx-auto w-full pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-8 md:pb-16 lg:max-w-[1008px] lg:px-6"
      data-screen-ready={ready ? 'true' : undefined}
    >
      <TabHeader title="Progress" />

      <div className="px-4 md:px-0">
        {!loaded && (
          <div className="mt-2 flex flex-col gap-3" aria-busy="true">
            <Skeleton className="h-36 w-full rounded-[var(--radius-2xl)]" />
            <div className="grid grid-cols-3 gap-3">
              <Skeleton className="h-20 rounded-[var(--radius-2xl)]" />
              <Skeleton className="h-20 rounded-[var(--radius-2xl)]" />
              <Skeleton className="h-20 rounded-[var(--radius-2xl)]" />
            </div>
            <Skeleton className="h-48 w-full rounded-[var(--radius-2xl)]" />
          </div>
        )}

        {empty && (
          <EmptyState
            data-empty
            className="mt-6"
            message="No sessions yet. Start a recitation from the reader."
            action={
              <GlassButton asChild variant="tinted">
                <Link href="/">Start recitation</Link>
              </GlassButton>
            }
          />
        )}

        {loaded && !empty && (
          <div className="flex flex-col gap-6">
            <StatsRow totals={activity.totals} />
            <ActivityCalendar days={activity.days} now={now} />
            <RecentSessions sessions={sessions} now={now} />
          </div>
        )}
      </div>
    </div>
  );
}
