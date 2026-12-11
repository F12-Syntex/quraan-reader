'use client';

import { format } from 'date-fns';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { GlassButton, Sheet, StatTile } from '@/components/system';
import { deleteSession } from '@/lib/db/actions';
import { isTrivialSession } from '@/lib/db/derive';
import { useSession } from '@/lib/db/hooks';
import { formatDuration, formatPages, saveFailed, sessionTitle } from './session-utils';

/**
 * The summary right after Finish (LAYOUT_PLAN §3.7, F119/F120): a sheet rising from the pill on
 * phones, a centred card (420) from 768 px. Mistakes is the hero; Done is the one filled action and
 * "View session" a quiet text button. An accidental Start → Finish asks Keep or Discard instead.
 */
export function SessionSummaryDialog({ sessionId, onClose: close }: { sessionId: string | null; onClose(): void }): React.JSX.Element {
  // The summary opens on Finish, and Finish goes away with the live pill, so the sheet has no
  // opener to give focus back to. Without this, Esc or Done left focus on BODY (VALIDATION P1.1).
  const onClose = () => {
    close();
    focusPillWhenClosed();
  };
  const s = useSession(sessionId ?? '');
  const ready = sessionId !== null && s !== undefined && s !== null && s.id === sessionId;
  const trivial = ready && isTrivialSession(s, s.mistakes.length);
  return (
    <Sheet
      open={sessionId !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={trivial ? 'Nothing was recorded' : 'Session finished'}
      description={trivial ? 'Discard this empty session or keep it in your history.' : 'Summary of the recitation you just ended.'}
      subtitle={ready && !trivial ? `${sessionTitle(s)} · ${format(s.startedAt, 'd MMM, HH:mm')}` : undefined}
      desktop="centre"
      width={420}
      data={{ 'data-session-summary': sessionId ?? '' }}
    >
      {sessionId && <SummaryBody id={sessionId} onClose={onClose} onLeave={close} />}
    </Sheet>
  );
}

/**
 * Once the summary has gone, if focus was dropped (BODY, or an element no longer in the page) and
 * nothing else took it, put it on the session pill, which stands where Finish was; failing that, the
 * reader's main region. Focus that is somewhere real (a Sheet that returned it, a click) is left alone.
 */
function focusPillWhenClosed(): void {
  const until = performance.now() + 1500;
  const tick = () => {
    const open = document.querySelector('[data-session-summary]');
    const a = document.activeElement as HTMLElement | null;
    const lost = !a || a === document.body || !a.isConnected;
    if (!open && !lost) return;
    const late = performance.now() >= until;
    if (!open || late) {
      if (!lost) return;
      const target =
        document.querySelector<HTMLElement>('[data-session-bar="idle"] button') ??
        document.querySelector<HTMLElement>('[data-session-bar] button') ??
        document.querySelector<HTMLElement>('main');
      if (target) {
        if (target.tagName === 'MAIN' && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function SummaryBody({ id, onClose, onLeave }: { id: string; onClose(): void; onLeave(): void }): React.JSX.Element {
  const router = useRouter();
  const s = useSession(id);
  const end = s ? (s.endedAt ?? s.lastActiveAt) : 0;
  const pages = s ? formatPages(s.pages) : '';
  const pageCount = s ? new Set(s.pages).size : 0;

  // An accidental Start → Finish (no marks, under 30 s): offer to drop it rather than keep a
  // record that would count as a day of recitation.
  if (s && isTrivialSession(s, s.mistakes.length)) {
    const discard = () => {
      onClose();
      deleteSession(id, { deleteMistakes: false }).catch(saveFailed);
    };
    return (
      <div className="flex flex-col gap-4 pt-1">
        <p className="px-2 text-center text-subhead text-label-secondary">
          This session lasted {formatDuration(end - s.startedAt)} with no marks. Discard it, or keep it in your history?
        </p>
        <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
          <GlassButton variant="gray" size="lg" onClick={onClose} data-keep-session>
            Keep
          </GlassButton>
          <GlassButton variant="destructive" size="lg" onClick={discard} autoFocus data-discard-session>
            Discard
          </GlassButton>
        </div>
      </div>
    );
  }

  const mistakes = s ? s.mistakes.length : null;
  return (
    <div className="flex flex-col items-stretch gap-4">
      <div className="flex flex-col items-center gap-1 pt-1 text-center">
        <span className="grid size-10 place-items-center rounded-full bg-tint-fill text-tint" aria-hidden>
          <Check className="size-5" strokeWidth={2.6} />
        </span>
        <p className="mt-2 text-subhead font-semibold text-label-secondary">Mistakes</p>
        <p
          className={`text-[3.5rem] leading-none font-bold tracking-[-0.03em] tabular-nums ${mistakes ? 'text-mistake-text' : 'text-label'}`}
          data-summary-mistakes
        >
          {mistakes ?? '–'}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Duration" value={s ? formatDuration(end - s.startedAt) : '–'} />
          {/* A count; the pages themselves are listed in full under the tiles, never cut or hidden
              behind a tooltip (GATE4 D5, as in the session detail). The label stays "Pages" for one
              page too: "Page / 1" above "Read on page 50" read as page 1 (GATE4 round 2, condition 1). */}
          <StatTile label="Pages" value={s ? String(pageCount) : '–'} data-summary-page-count />
        </div>
        {s && pageCount > 0 && (
          <p data-summary-pages className="px-1 text-subhead text-label-secondary tabular-nums">
            {pageCount === 1 ? 'Read on page ' : 'Read on pages '}
            <span className="font-semibold text-label">{pages}</span>
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <GlassButton variant="filled" size="lg" className="w-full" onClick={onClose} autoFocus>
          Done
        </GlassButton>
        <GlassButton
          variant="plain"
          size="md"
          className="w-full"
          onClick={() => {
            // Leaving for the session page: that page takes focus, so the pill is not refocused.
            onLeave();
            router.push(`/sessions?id=${encodeURIComponent(id)}`);
          }}
        >
          View session
        </GlassButton>
      </div>
    </div>
  );
}
