'use client';

import type { Totals } from '@/lib/db/derive';

/** Stat row, structure from the 21st.dev Activity Heatmap Calendar (label over a tabular value). */
export function StatsRow({ totals }: { totals: Totals }): React.JSX.Element {
  const stats: { key: keyof Totals; label: string; value: number; unit?: string }[] = [
    { key: 'sessions', label: 'Sessions', value: totals.sessions },
    { key: 'activeDays', label: 'Active days', value: totals.activeDays },
    { key: 'current', label: 'Current streak', value: totals.current, unit: totals.current === 1 ? 'day' : 'days' },
    { key: 'longest', label: 'Longest streak', value: totals.longest, unit: totals.longest === 1 ? 'day' : 'days' },
    { key: 'mistakes', label: 'Mistakes', value: totals.mistakes },
  ];
  return (
    <dl className="grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-5">
      {stats.map((s) => (
        <div key={s.key} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{s.label}</dt>
          <dd className="mt-1 flex items-baseline gap-1 tabular-nums">
            <span data-stat={s.key} data-value={s.value} className="text-2xl font-medium tracking-tight">
              {s.value.toLocaleString('en-US')}
            </span>
            {s.unit && <span className="text-xs text-muted-foreground">{s.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
