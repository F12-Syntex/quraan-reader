'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SessionPill, useMediaQuery } from '@/components/system';
import { finishSession, requestPersistence, startSession } from '@/lib/db/actions';
import { useActiveSession, useSession } from '@/lib/db/hooks';
import type { Session } from '@/lib/db/schema';
import { useUi } from '@/lib/store/ui';
import { LiveMarksSheet } from './LiveMarks';
import { SessionSummaryDialog } from './SessionSummaryDialog';
import { dismissMemoriseToast, plural, saveFailed, sessionTitle } from './session-utils';
import { useSessionKeepAlive } from './useSessionKeepAlive';

/**
 * The session pill, the reader's mini player (LAYOUT_PLAN §1.3). It renders in flow and fills the
 * slot the reader gives it: on phones the rest of the bottom row beside the tab bar (idle) or the
 * whole row (live); on tablets the bottom band; on laptops the right margin. Idle: `▶ Start ⌄`
 * (one tap starts a free session; ⌄ opens the scoped start sheet). Live: dot, clock, count and
 * scope, which open the marks sheet, and Finish, which never moves.
 */
export function SessionBar(): React.JSX.Element | null {
  const active = useActiveSession();
  const [summaryId, setSummaryId] = useState<string | null>(null);
  useSessionKeepAlive(active);

  return (
    <>
      {active === undefined ? null : active ? <ActiveBar key={active.id} session={active} onFinished={setSummaryId} /> : <IdleBar />}
      <SessionSummaryDialog sessionId={summaryId} onClose={() => setSummaryId(null)} />
    </>
  );
}

function IdleBar(): React.JSX.Element {
  const setStartSessionOpen = useUi((s) => s.setStartSessionOpen);
  const wide = useMediaQuery('(min-width: 768px)');
  const busy = useRef(false);

  const start = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      await startSession();
      void requestPersistence();
    } catch (e) {
      saveFailed(e);
    } finally {
      busy.current = false;
    }
  };

  return (
    <div role="region" aria-label="Recitation session" className="flex w-full min-w-0 flex-1 justify-center">
      <SessionPill state="idle" compact={!wide} onStart={start} onScoped={() => setStartSessionOpen(true)} className="w-full min-w-36" />
    </div>
  );
}

/** Seconds since `since`, ticking once a second. */
function useElapsed(since: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return Math.max(0, Math.floor((now - since) / 1000));
}

function ActiveBar({ session, onFinished }: { session: Session; onFinished(id: string): void }): React.JSX.Element {
  const detail = useSession(session.id);
  const events = detail?.mistakes ?? [];
  const count = events.length;
  const setRangeAnchor = useUi((s) => s.setRangeAnchor);
  const busy = useRef(false);
  const [open, setOpen] = useState(false);
  const elapsed = useElapsed(session.startedAt);
  const title = sessionTitle(session);

  // The system pill carries no data hooks; put the session id and the count value (F102,
  // `[data-session-count="3"]`) on its elements, as the checks and the inventory read them.
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const bar = root.current?.querySelector<HTMLElement>('[data-session-bar]');
    bar?.setAttribute('data-session-id', session.id);
    bar?.querySelector<HTMLElement>('[data-session-count]')?.setAttribute('data-session-count', String(count));
  });

  // The latest "Marked" capsule belongs to the line the sheet now stands over; the sheet's own − undoes marks.
  useEffect(() => {
    if (open) dismissMemoriseToast();
  }, [open]);

  const finish = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      setRangeAnchor(null);
      setOpen(false);
      await finishSession(session.id);
      onFinished(session.id);
    } catch (e) {
      saveFailed(e);
    } finally {
      busy.current = false;
    }
  };

  return (
    <div
      ref={root}
      role="region"
      aria-label={`Recitation session, ${plural(count, 'mistake')}`}
      className="flex w-full min-w-0 flex-1 justify-center"
    >
      <SessionPill
        state="live"
        elapsed={elapsed}
        count={count}
        scope={title}
        expanded={open}
        onToggle={() => setOpen((v) => !v)}
        onFinish={finish}
        className="w-full min-w-0"
      />
      <LiveMarksSheet
        open={open}
        onOpenChange={setOpen}
        sessionId={session.id}
        scope={title}
        elapsed={elapsed}
        events={events}
        onFinish={finish}
      />
    </div>
  );
}
