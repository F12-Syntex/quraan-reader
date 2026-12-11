'use client';

import Link from 'next/link';
import { differenceInCalendarDays, differenceInCalendarYears, format } from 'date-fns';
import { ChevronRight } from 'lucide-react';
import { ListGroup } from '@/components/system/GroupedList';
import { SectionHeader } from '@/components/system/SectionHeader';
import { sessionMinutes } from '@/lib/db/derive';
import type { Session } from '@/lib/db/schema';
import { SURAHS } from '@/lib/quran/meta';
import { cn } from '@/lib/utils';

// The same row copy as src/features/sessions (features may not import each other).

type Row = Session & { mistakeCount: number };

function rangeText(r: Session['range']): string | null {
  if (!r) return null;
  if (r.kind === 'surah') return SURAHS[r.surah - 1]?.name ?? `Surah ${r.surah}`;
  if (r.kind === 'juz') return `Juz ${r.juz}`;
  return r.from === r.to ? `Page ${r.from}` : `Pages ${r.from}–${r.to}`;
}

function minutes(min: number): string {
  if (min < 1) return '< 1 min';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

function dayLabel(at: number, now: number): string {
  const d = differenceInCalendarDays(now, at);
  if (d === 0) return 'Today';
  if (d === 1) return 'Yesterday';
  return format(at, 'EEE d MMM');
}

/** "20:38", or "2025 · 20:38" for another year (the year moves here so the day column fits). */
function timeLabel(at: number, now: number): string {
  return format(at, differenceInCalendarYears(now, at) === 0 ? 'HH:mm' : 'yyyy · HH:mm');
}

function SessionRow({ s, now }: { s: Row; now: number }): React.JSX.Element {
  const live = s.endedAt === null;
  const scoped = s.label?.trim() || rangeText(s.range);
  return (
    <Link
      href={`/sessions?id=${encodeURIComponent(s.id)}`}
      prefetch={false}
      data-recent-session={s.id}
      data-live={live ? 'true' : undefined}
      // Fixed date and count columns (the count fits "14 mistakes"), so the title column is the same
      // width in every row and wraps only when a title is long (GATE4 round 2, condition 2). The live
      // dot sits in the date column, never the title's (FINAL_GATE 2). At 384 px and under, the date
      // and time move to a line under the title so "Free recitation" still has room for one line.
      className="focus-ring-inset grid min-h-14 grid-cols-[5.75rem_minmax(0,1fr)_5.5rem_auto] items-center gap-x-1.5 px-4 py-2 outline-none transition-colors duration-[var(--dur-fast)] hover:bg-fill-quaternary active:bg-fill-tertiary md:grid-cols-[8rem_minmax(0,1fr)_5.5rem_auto] md:gap-x-3 max-[384px]:grid-cols-[minmax(0,1fr)_5.5rem_auto] max-[384px]:gap-y-0.5"
    >
      <span className="flex flex-col whitespace-nowrap max-[384px]:col-start-1 max-[384px]:row-start-2 max-[384px]:flex-row max-[384px]:flex-wrap max-[384px]:gap-x-1">
        <span className="inline-flex items-center gap-1 text-subhead text-label md:text-body max-[384px]:text-footnote max-[384px]:text-label-secondary">
          {live && <span className="size-[7px] shrink-0 rounded-full bg-tint" aria-hidden data-live-dot />}
          {live ? 'In progress' : dayLabel(s.startedAt, now)}
        </span>
        <span className="text-footnote text-label-secondary tabular-nums">
          <span className="hidden max-[384px]:inline" aria-hidden>· </span>
          {timeLabel(s.startedAt, now)}
        </span>
      </span>
      <span className={cn('min-w-0 text-subhead break-words md:text-body max-[384px]:col-start-1 max-[384px]:row-start-1', scoped ? 'text-label' : 'text-label-secondary')}>
        {scoped || 'Free recitation'}
      </span>
      <span className="flex min-w-0 flex-col items-end text-right tabular-nums max-[384px]:col-start-2 max-[384px]:row-span-2 max-[384px]:row-start-1" data-count-col>
        <span className="text-subhead text-label-secondary">
          <span className="font-semibold text-label">{s.mistakeCount}</span> {s.mistakeCount === 1 ? 'mistake' : 'mistakes'}
        </span>
        <span className="text-footnote text-label-secondary">{minutes(sessionMinutes(s, now))}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-label-tertiary max-[384px]:col-start-3 max-[384px]:row-span-2 max-[384px]:row-start-1" strokeWidth={2.6} aria-hidden />
    </Link>
  );
}

/**
 * "Recent sessions" (LAYOUT_PLAN §3.10): an In progress row when a session is live, then the five
 * latest, under one "See all ›" header link to /sessions. No second "See all" below.
 */
export function RecentSessions({ sessions, now }: { sessions: Row[]; now: number }): React.JSX.Element | null {
  if (sessions.length === 0) return null;
  const live = sessions.filter((s) => s.endedAt === null);
  const done = sessions.filter((s) => s.endedAt !== null).slice(0, 5);
  return (
    <section aria-labelledby="recent-sessions" data-recent-sessions>
      <SectionHeader
        id="recent-sessions"
        trailing={
          <Link
            href="/sessions"
            data-see-all
            className="focus-ring inline-flex h-11 items-center gap-0.5 rounded-full px-1 text-subhead font-semibold text-tint outline-none hover:underline"
          >
            See all
            <ChevronRight className="size-4" strokeWidth={2.6} aria-hidden />
          </Link>
        }
      >
        Recent sessions
      </SectionHeader>
      <ListGroup>
        {[...live, ...done].map((s) => (
          <SessionRow key={s.id} s={s} now={now} />
        ))}
      </ListGroup>
    </section>
  );
}
