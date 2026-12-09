'use client';

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { finishSession, requestPersistence, startSession } from '@/lib/db/actions';
import { useActiveSession, useSession } from '@/lib/db/hooks';
import type { Session } from '@/lib/db/schema';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';
import { LiveMarks } from './LiveMarks';
import { SessionSummaryDialog } from './SessionSummaryDialog';
import { dismissMemoriseToast, formatClock, plural, saveFailed, sessionTitle } from './session-utils';
import { useSessionKeepAlive } from './useSessionKeepAlive';

/**
 * Phones: full width minus margins at the bottom. Tablets: a floating pill, centred. Laptops
 * (lg+): docked in the bottom-right margin, clear of the reading column.
 */
const DOCK = 'fixed inset-x-3 z-30 mx-auto sm:inset-x-0 sm:w-fit sm:max-w-sm lg:right-6 lg:left-auto lg:mx-0';
const BAR = `${DOCK} bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex h-14 items-center rounded-full border border-border bg-card/95 shadow-sm backdrop-blur-sm`;

/** Bottom session pill: "Start recitation" when idle; timer, mistakes, scope and Finish when active. */
export function SessionBar(): React.JSX.Element | null {
  const active = useActiveSession();
  const [summaryId, setSummaryId] = useState<string | null>(null);
  useSessionKeepAlive(active);

  return (
    <>
      {active === undefined ? null : active ? (
        <ActiveBar session={active} onFinished={setSummaryId} />
      ) : (
        <IdleBar />
      )}
      <SessionSummaryDialog sessionId={summaryId} onClose={() => setSummaryId(null)} />
    </>
  );
}

function IdleBar(): React.JSX.Element {
  const setStartSessionOpen = useUi((s) => s.setStartSessionOpen);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await startSession();
      void requestPersistence();
    } catch (e) {
      saveFailed(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn(BAR, 'p-1.5')} data-session-bar="idle" role="region" aria-label="Recitation session">
      <Button className="h-11 flex-1 rounded-full px-5 text-[0.95rem] sm:flex-none" onClick={start} disabled={busy}>
        <Play className="size-4 fill-current" aria-hidden />
        Start recitation
      </Button>
      <Button
        variant="ghost"
        className="ml-1 h-11 w-11 shrink-0 rounded-full text-muted-foreground"
        onClick={() => setStartSessionOpen(true)}
        aria-label="Start a recitation of a surah, pages or juz"
        title="Choose a surah, pages or juz"
      >
        <ChevronUp className="size-5" aria-hidden />
      </Button>
    </div>
  );
}

function Clock({ since }: { since: number }): React.JSX.Element {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return <span className="tabular-nums">{formatClock(now - since)}</span>;
}

function ActiveBar({ session, onFinished }: { session: Session; onFinished(id: string): void }): React.JSX.Element {
  const detail = useSession(session.id);
  const count = detail?.mistakes.length ?? 0;
  const setRangeAnchor = useUi((s) => s.setRangeAnchor);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const title = sessionTitle(session);

  useEffect(() => {
    if (!open) return;
    // The latest "Marked" toast would sit over the list; the list's own − button undoes marks.
    dismissMemoriseToast();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const finish = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setRangeAnchor(null);
      setOpen(false);
      await finishSession(session.id);
      onFinished(session.id);
    } catch (e) {
      saveFailed(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {open && (
        <div
          id="live-marks"
          className={cn(
            DOCK,
            'bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4rem)] flex max-h-[min(50svh,26rem)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:w-[24rem] sm:max-w-[calc(100vw-1.5rem)]',
          )}
          role="region"
          aria-label="Marks in this session"
          data-live-panel
        >
          <p className="border-b border-border/60 px-4 py-2.5 text-xs text-muted-foreground">
            Marked in this session · <span className="text-foreground">−</span> removes one mark
          </p>
          <div className="overflow-y-auto overscroll-contain py-1">
            <LiveMarks sessionId={session.id} events={detail?.mistakes ?? []} onJump={() => setOpen(false)} />
          </div>
        </div>
      )}
      <div className={cn(BAR, 'gap-1 py-1.5 pr-1.5 pl-1.5')} data-session-bar="active" data-session-id={session.id} role="region" aria-label="Recitation session">
        <button
          type="button"
          className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full pr-2 pl-3.5 text-sm outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring sm:flex-none"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="live-marks"
          aria-label={`${plural(count, 'mistake')} in this session. ${open ? 'Hide' : 'Show'} the list`}
          data-session-toggle
        >
          <span className="size-2 shrink-0 rounded-full bg-foreground/70" aria-hidden />
          <span className="font-medium text-foreground">
            <Clock since={session.startedAt} />
          </span>
          <span className={cn('shrink-0 tabular-nums', count > 0 ? 'text-mistake' : 'text-muted-foreground')} data-session-count={count}>
            {plural(count, 'mistake')}
          </span>
          <span className="min-w-0 truncate text-muted-foreground sm:max-w-[9rem]" title={title}>
            {title}
          </span>
          {open ? (
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          ) : (
            <ChevronUp className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          )}
        </button>
        <Button variant="secondary" className="h-11 shrink-0 rounded-full px-5" onClick={finish} disabled={busy}>
          Finish
        </Button>
      </div>
    </>
  );
}
