'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { ChevronRight } from 'lucide-react';
import { ListGroup } from '@/components/system/GroupedList';
import { SectionHeader } from '@/components/system/SectionHeader';
import { sessionMinutes } from '@/lib/db/derive';
import type { Session } from '@/lib/db/schema';
import { cn } from '@/lib/utils';
import { dayLabel, formatMinutes, sessionTitle, timeLabel } from './format';

type Row = Session & { mistakeCount: number };

/**
 * A session row (F261): date over time, the title (a label or range in primary weight, "Free
 * recitation" in secondary), mistakes over minutes, chevron. `compact` is the narrow list pane of
 * the desktop split, where the date column shrinks.
 */
function SessionRow({ s, now, selected, compact }: { s: Row; now: number; selected: boolean; compact: boolean }): React.JSX.Element {
  const live = s.endedAt === null;
  const title = sessionTitle(s);
  const scoped = !!(s.label?.trim() || s.range);
  return (
    <Link
      href={`/sessions?id=${encodeURIComponent(s.id)}`}
      prefetch={false}
      scroll={!compact}
      data-session-row={s.id}
      data-count={s.mistakeCount}
      data-live={live ? 'true' : undefined}
      aria-current={selected ? 'page' : undefined}
      className={cn(
        'focus-ring-inset grid min-h-14 items-center px-4 py-2 outline-none transition-colors duration-[var(--dur-fast)] hover:bg-fill-quaternary active:bg-fill-tertiary',
        // Every column but the title is a fixed width, so the title column is the same in every row
        // and a title wraps only because it is long (GATE4 round 2, condition 2). The date column fits
        // the longest day ("Wed 28 May": 89 px at subhead, 100 at body; a year moves to the line under
        // it, GATE4 D4); the count column fits "14 mistakes" (86 px). That leaves "Free recitation"
        // (102 px) and "Morning review" (110 px) one line at 390 and in the 380 px split pane. The live
        // dot sits in the date column, never the title's (FINAL_GATE 2). At 384 px and under the date
        // moves to a line under the title, so the title keeps room for one line at 320.
        compact
          ? 'grid-cols-[6.5rem_minmax(0,1fr)_5.5rem_auto] gap-x-2.5'
          : 'grid-cols-[5.75rem_minmax(0,1fr)_5.5rem_auto] gap-x-1.5 md:grid-cols-[8rem_minmax(0,1fr)_5.5rem_auto] md:gap-x-3 max-[384px]:grid-cols-[minmax(0,1fr)_5.5rem_auto] max-[384px]:gap-y-0.5',
        selected && 'bg-fill-tertiary hover:bg-fill-tertiary',
      )}
    >
      <span className={cn('flex flex-col whitespace-nowrap', !compact && 'max-[384px]:col-start-1 max-[384px]:row-start-2 max-[384px]:flex-row max-[384px]:flex-wrap max-[384px]:gap-x-1')}>
        <span className={cn('inline-flex items-center gap-1 text-subhead text-label md:text-body', !compact && 'max-[384px]:text-footnote max-[384px]:text-label-secondary')}>
          {live && <span className="size-[7px] shrink-0 rounded-full bg-tint" aria-label="Live" role="img" data-live-dot />}
          {dayLabel(s.startedAt, now)}
        </span>
        <span className="text-footnote text-label-secondary tabular-nums">
          {!compact && <span className="hidden max-[384px]:inline" aria-hidden>· </span>}
          {timeLabel(s.startedAt, now)}
        </span>
      </span>
      <span className={cn('min-w-0 text-subhead break-words', !compact && 'md:text-body max-[384px]:col-start-1 max-[384px]:row-start-1', scoped ? 'text-label' : 'text-label-secondary')}>
        {title}
      </span>
      <span className={cn('flex min-w-0 flex-col items-end text-right tabular-nums', !compact && 'max-[384px]:col-start-2 max-[384px]:row-span-2 max-[384px]:row-start-1')} data-count-col>
        <span className="text-subhead text-label-secondary">
          <span className="font-semibold text-label">{s.mistakeCount}</span> {s.mistakeCount === 1 ? 'mistake' : 'mistakes'}
        </span>
        <span className="text-footnote text-label-secondary">
          {live ? `live · ${formatMinutes(sessionMinutes(s, now))}` : formatMinutes(sessionMinutes(s, now))}
        </span>
      </span>
      <ChevronRight className={cn('size-4 shrink-0 text-label-tertiary', !compact && 'max-[384px]:col-start-3 max-[384px]:row-span-2 max-[384px]:row-start-1')} strokeWidth={2.6} aria-hidden />
    </Link>
  );
}

function GroupHeader({ title, detail }: { title: string; detail?: string }): React.JSX.Element {
  return (
    <SectionHeader trailing={detail ? <span className="tabular-nums">{detail}</span> : undefined}>
      {title}
    </SectionHeader>
  );
}

/** Session history (F260), newest first, in inset cards by month; a live session is pinned on top. */
export function SessionList({
  sessions,
  now,
  selectedId = null,
  compact = false,
}: {
  sessions: Row[];
  now: number;
  selectedId?: string | null;
  compact?: boolean;
}): React.JSX.Element {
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
    <div className="flex flex-col gap-6" data-session-list>
      {active.length > 0 && (
        <section aria-label="In progress">
          <GroupHeader title="In progress" />
          <ListGroup>
            {active.map((s) => (
              <SessionRow key={s.id} s={s} now={now} selected={s.id === selectedId} compact={compact} />
            ))}
          </ListGroup>
        </section>
      )}
      {months.map((m) => (
        <section key={m.key} aria-label={m.label}>
          <GroupHeader title={m.label} detail={`${m.rows.length} ${m.rows.length === 1 ? 'session' : 'sessions'}`} />
          <ListGroup>
            {m.rows.map((s) => (
              <SessionRow key={s.id} s={s} now={now} selected={s.id === selectedId} compact={compact} />
            ))}
          </ListGroup>
        </section>
      ))}
    </div>
  );
}
