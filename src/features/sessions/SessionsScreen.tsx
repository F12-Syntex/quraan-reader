'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessions } from '@/lib/db/hooks';
import { SessionDetail } from './SessionDetail';
import { SessionList } from './SessionList';
import { useScreenReady } from './useScreenReady';

function ListView(): React.JSX.Element {
  const sessions = useSessions();
  const [now] = useState(() => Date.now());
  const ready = useScreenReady(sessions !== undefined);
  return (
    <div className="mt-8" data-screen-ready={ready ? 'true' : undefined}>
      {sessions === undefined && (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      )}
      {sessions !== undefined && sessions.length === 0 && (
        <p className="max-w-sm text-sm leading-6 text-muted-foreground" data-empty>
          No sessions yet. Start a recitation from the{' '}
          <Link href="/" className="text-foreground underline underline-offset-4">
            reader
          </Link>
          .
        </p>
      )}
      {sessions !== undefined && sessions.length > 0 && <SessionList sessions={sessions} now={now} />}
    </div>
  );
}

/** Session history (`/sessions`) or one session (`/sessions?id=…`). */
export function SessionsScreen(): React.JSX.Element {
  const id = useSearchParams().get('id');
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 pb-24 sm:px-8 sm:pt-12">
      <h1 className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Sessions</h1>
      {id ? <SessionDetail key={id} id={id} /> : <ListView />}
    </div>
  );
}
