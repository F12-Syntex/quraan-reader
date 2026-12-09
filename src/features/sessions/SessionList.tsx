'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { sessionMinutes } from '@/lib/db/derive';
import type { Session } from '@/lib/db/schema';
import { cn } from '@/lib/utils';
import { dayLabel, formatMinutes, rangeText, sessionTitle } from './format';

type Row = Session & { mistakeCount: number };

function SessionRow({ s, now }: { s: Row; now: number }): React.JSX.Element {
  const live = s.endedAt === null;
  const title = sessionTitle(s);
  const range = s.label ? rangeText(s) : null;
  return (
    <li>
      <Link
        href={`/sessions?id=${encodeURIComponent(s.id)}`}
        prefetch={false}
        data-session-row={s.id}
        data-count={s.mistakeCount}
        data-live={live ? 'true' : undefined}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-md px-2 py-3.5 outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[8.5rem_minmax(0,1fr)_auto]"
      >
        <span className="flex items-baseline gap-2 text-sm tabular-nums sm:flex-col sm:gap-0.5">
          <span>{dayLabel(s.startedAt, now)}</span>
          <span className="text-xs text-muted-foreground">{format(s.startedAt, 'HH:mm')}</span>
        </span>
        <span className="col-start-1 row-start-2 flex min-w-0 items-center gap-2 sm:col-start-2 sm:row-start-1">
          {live && (
            <span className="size-2 shrink-0 rounded-full bg-foreground" aria-label="Live" role="img" data-live-dot />
          )}
          <span className={cn('truncate text-sm', !s.label && !s.range && 'text-muted-foreground')}>{title}</span>
          {range && <span className="hidden truncate text-xs text-muted-foreground sm:inline">{range}</span>}
        </span>
        <span className="col-start-2 row-span-2 row-start-1 flex flex-col items-end gap-0.5 text-right tabular-nums sm:col-start-3 sm:row-span-1">
          <span className="text-sm">
            {s.mistakeCount} <span className="text-muted-foreground">{s.mistakeCount === 1 ? 'mistake' : 'mistakes'}</span>
          </span>
          <span className="text-xs text-muted-foreground">
            {live ? `live · ${formatMinutes(sessionMinutes(s, now))}` : formatMinutes(sessionMinutes(s, now))}
          </span>
        </span>
      </Link>
    </li>
  );
}

/** Session history, newest first, grouped by month; an active session is pinned on top. */
export function SessionList({ sessions, now }: { sessions: Row[]; now: number }): React.JSX.Element {
  const { active, months } = useMemo(() => {
    const active = sessions.filter((s) => s.endedAt === null);
    const months: { key: string; label: string; rows: Row[] }[] = [];
    for (const s of sessions) {
      if (s.endedAt === null) continue;
      const key = format(s.startedAt, 'yyyy-MM');
      let m = months[months.length - 1];
      if (!m || m.key !== key) months.push((m = { key, label: format(s.startedAt, 'MMMM yyyy'), rows: [] }));
      m.rows.push(s);
    }
    return { active, months };
  }, [sessions]);

  return (
    <div className="space-y-10" data-session-list>
      {active.length > 0 && (
        <section aria-label="In progress">
          <h2 className="mb-2 px-2 text-xs text-muted-foreground">In progress</h2>
          <ul className="divide-y divide-border/60">
            {active.map((s) => (
              <SessionRow key={s.id} s={s} now={now} />
            ))}
          </ul>
        </section>
      )}
      {months.map((m) => (
        <section key={m.key} aria-label={m.label}>
          <h2 className="mb-2 flex items-baseline justify-between px-2 text-xs text-muted-foreground">
            <span>{m.label}</span>
            <span className="tabular-nums">
              {m.rows.length} {m.rows.length === 1 ? 'session' : 'sessions'}
            </span>
          </h2>
          <ul className="divide-y divide-border/60">
            {m.rows.map((s) => (
              <SessionRow key={s.id} s={s} now={now} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
