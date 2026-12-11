'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { History, Play } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { TabColumn } from '@/components/shell/TabColumn';
import { TabHeader } from '@/components/shell/TabHeader';
import { BackCapsule } from '@/components/system/LargeTitle';
import { GlassButton } from '@/components/system/GlassButton';
import { useMediaQuery } from '@/components/system/Sheet';
import { EmptyState, Skeleton } from '@/components/system/States';
import { useSessions } from '@/lib/db/hooks';
import { cn } from '@/lib/utils';
import { SessionDetail } from './SessionDetail';
import { SessionList } from './SessionList';
import { useScreenReady } from './useScreenReady';

function ListPane({ selectedId, compact, onReady }: { selectedId: string | null; compact: boolean; onReady(ready: boolean): void }): React.JSX.Element {
  const sessions = useSessions();
  const [now] = useState(() => Date.now());
  const ready = useScreenReady(sessions !== undefined);
  useEffect(() => onReady(ready), [ready, onReady]);
  return (
    <div>
      <TabHeader title="Sessions" leading={<BackCapsule href="/progress" label="Progress" />} />
      <div className="px-4 md:px-0">
        {sessions === undefined && (
          <div className="flex flex-col gap-3" aria-busy="true">
            <Skeleton className="h-14 w-full rounded-[var(--radius-xl)]" />
            <Skeleton className="h-14 w-full rounded-[var(--radius-xl)]" />
          </div>
        )}
        {sessions !== undefined && sessions.length === 0 && (
          <EmptyState
            data-empty
            className="mt-2"
            icon={<History aria-hidden />}
            message="No sessions yet. Start a recitation from the reader."
            action={
              <GlassButton asChild variant="filled">
                <Link href="/">
                  <Play className="fill-current" aria-hidden />
                  Start recitation
                </Link>
              </GlassButton>
            }
          />
        )}
        {sessions !== undefined && sessions.length > 0 && <SessionList sessions={sessions} now={now} selectedId={selectedId} compact={compact} />}
      </div>
    </div>
  );
}

/**
 * Sessions, pushed under Progress (LAYOUT_PLAN §3.13, §3.14). `/sessions` is the list, alone and
 * centred at every width (no empty detail pane). `/sessions?id=…` is the detail: pushed full screen
 * below 1024 px, and from 1024 px a split with the list on the left and the detail on the right.
 * One `data-screen-ready` covers both panes.
 */
export function SessionsScreen(): React.JSX.Element {
  const id = useSearchParams().get('id');
  const split = useMediaQuery('(min-width: 1024px)');
  const [listReady, setListReady] = useState(false);
  const [detailReady, setDetailReady] = useState(false);
  const onListReady = useCallback((r: boolean) => setListReady(r), []);
  const onDetailReady = useCallback((r: boolean) => setDetailReady(r), []);

  const showList = !id || split;
  const ready = (!showList || listReady) && (!id || detailReady);

  return (
    // One content column for every tab (TabColumn). With `?id` from 1024 px the split grid sits inside
    // it: the list pane (its large title on top) and the detail, so every title shares the left edge.
    <TabColumn data-screen-ready={ready ? 'true' : undefined}>
      <div className={cn(id && split && 'grid grid-cols-[380px_minmax(0,1fr)] gap-6')}>
        {showList && (
          <div className={cn(id && split && 'sticky top-[calc(4rem+env(safe-area-inset-top))] max-h-[calc(100dvh-4rem-env(safe-area-inset-top))] self-start overflow-y-auto overscroll-contain pb-8')}>
            <ListPane selectedId={id} compact={!!id && split} onReady={onListReady} />
          </div>
        )}
        {id && (
          <div className="min-w-0">
            <SessionDetail key={id} id={id} inSplit={split} onReady={onDetailReady} />
          </div>
        )}
      </div>
    </TabColumn>
  );
}
