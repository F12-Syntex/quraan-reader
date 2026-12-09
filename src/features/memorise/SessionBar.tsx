'use client';

import { useEffect, useState } from 'react';
import { ChevronUp, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { finishSession, requestPersistence, startSession } from '@/lib/db/actions';
import { useActiveSession, useSession } from '@/lib/db/hooks';
import type { Session } from '@/lib/db/schema';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';
import { SessionSummaryDialog } from './SessionSummaryDialog';
import { formatClock, plural, saveFailed, sessionTitle } from './session-utils';
import { useSessionKeepAlive } from './useSessionKeepAlive';

const BAR =
  'fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto flex h-14 items-center rounded-full border border-border bg-card/95 shadow-sm backdrop-blur-sm sm:inset-x-0 sm:w-fit sm:max-w-sm';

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
  const title = sessionTitle(session);

  const finish = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setRangeAnchor(null);
      await finishSession(session.id);
      onFinished(session.id);
    } catch (e) {
      saveFailed(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn(BAR, 'gap-3 py-1.5 pr-1.5 pl-5')} data-session-bar="active" data-session-id={session.id} role="region" aria-label="Recitation session">
      <span className="size-2 shrink-0 rounded-full bg-foreground/70" aria-hidden />
      <div className="flex min-w-0 flex-1 items-baseline gap-3 text-sm sm:flex-none">
        <span className="font-medium text-foreground">
          <Clock since={session.startedAt} />
        </span>
        <span className={cn('shrink-0 tabular-nums', count > 0 ? 'text-mistake' : 'text-muted-foreground')} data-session-count={count}>
          {plural(count, 'mistake')}
        </span>
        <span className="min-w-0 truncate text-muted-foreground sm:max-w-[9rem]" title={title}>
          {title}
        </span>
      </div>
      <Button variant="secondary" className="h-11 shrink-0 rounded-full px-5" onClick={finish} disabled={busy}>
        Finish
      </Button>
    </div>
  );
}
