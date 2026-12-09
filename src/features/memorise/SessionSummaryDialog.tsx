'use client';

import { format } from 'date-fns';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { deleteSession } from '@/lib/db/actions';
import { isTrivialSession } from '@/lib/db/derive';
import { useSession } from '@/lib/db/hooks';
import { formatDuration, formatPages, saveFailed, sessionTitle } from './session-utils';

/** Compact summary shown right after "Finish". Reads the finished session live from the DB. */
export function SessionSummaryDialog({ sessionId, onClose }: { sessionId: string | null; onClose(): void }): React.JSX.Element {
  return (
    <Dialog
      open={sessionId !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="gap-5 p-5 sm:max-w-sm" data-session-summary={sessionId ?? undefined}>
        {sessionId && <SummaryBody id={sessionId} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function SummaryBody({ id, onClose }: { id: string; onClose(): void }): React.JSX.Element {
  const router = useRouter();
  const s = useSession(id);
  const end = s ? (s.endedAt ?? s.lastActiveAt) : 0;
  const pages = s ? formatPages(s.pages) : '';

  // An accidental Start → Finish (no marks, under 30 s): offer to drop it rather than keep a
  // record that would count as a day of recitation.
  if (s && isTrivialSession(s, s.mistakes.length)) {
    const discard = () => {
      onClose();
      deleteSession(id, { deleteMistakes: false }).catch(saveFailed);
    };
    return (
      <>
        <DialogHeader>
          <DialogTitle>Nothing was recorded</DialogTitle>
          <DialogDescription>
            This session lasted {formatDuration(end - s.startedAt)} with no marks. Discard it, or keep it in your history?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="outline" className="h-10" onClick={onClose} data-keep-session>
            Keep
          </Button>
          <Button className="h-10 px-6" onClick={discard} autoFocus data-discard-session>
            Discard
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Session finished</DialogTitle>
        <DialogDescription>
          {s ? `${sessionTitle(s)} · ${format(s.startedAt, 'd MMM, HH:mm')}` : ' '}
        </DialogDescription>
      </DialogHeader>
      <dl className="grid grid-cols-3 gap-2 border-y border-border py-4 text-center">
        <Stat label="Duration" value={s ? formatDuration(end - s.startedAt) : '–'} />
        <Stat label="Mistakes" value={s ? String(s.mistakes.length) : '–'} accent={!!s && s.mistakes.length > 0} />
        <Stat label={s && s.pages.length === 1 ? 'Page' : 'Pages'} value={s ? pages || '–' : '–'} />
      </dl>
      <DialogFooter className="gap-2 sm:justify-between">
        <Button
          variant="outline"
          className="h-10"
          onClick={() => {
            onClose();
            router.push(`/sessions?id=${encodeURIComponent(id)}`);
          }}
        >
          View session
        </Button>
        <Button className="h-10 px-6" onClick={onClose} autoFocus>
          Done
        </Button>
      </DialogFooter>
    </>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }): React.JSX.Element {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-[0.7rem] tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className={`truncate text-lg font-medium tabular-nums ${accent ? 'text-mistake' : 'text-foreground'}`} title={value}>
        {value}
      </dd>
    </div>
  );
}
