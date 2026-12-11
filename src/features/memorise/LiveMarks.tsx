'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Minus } from 'lucide-react';
import { GlassButton, ListGroup, Sheet, StatusCapsule, formatClock, useMediaQuery } from '@/components/system';
import { removeLatestSessionMistake, restoreMistakes } from '@/lib/db/actions';
import type { MistakeEvent } from '@/lib/db/schema';
import { readerHref } from '@/lib/nav';
import { usePage } from '@/lib/quran/data';
import { stripTajweed } from '@/lib/quran/tajweed';
import type { WordKey } from '@/lib/quran/types';
import { plural, saveFailed } from './session-utils';
import { UNDO_MS } from './status';

interface LiveWord {
  wordKey: WordKey;
  verseKey: string;
  ayah: number;
  word: number;
  page: number;
  count: number;
}

function group(events: MistakeEvent[]): LiveWord[] {
  const byKey = new Map<WordKey, LiveWord>();
  for (const e of events) {
    const w = byKey.get(e.wordKey);
    if (w) w.count++;
    else byKey.set(e.wordKey, { wordKey: e.wordKey, verseKey: e.verseKey, ayah: e.ayah, word: e.word, page: e.page, count: 1 });
  }
  return [...byKey.values()]; // events arrive in reading order
}

function ArabicWord({ wordKey, page }: { wordKey: WordKey; page: number }): React.JSX.Element {
  const { data } = usePage(page);
  const word = data?.words.find((w) => w.k === wordKey);
  return word ? (
    // Quran text is never cut with an ellipsis (GATE4 D1). A row holds one whole word, which takes
    // the rest of the row; the longest words fit the 340 px card and the phone sheet.
    <span dir="rtl" lang="ar" translate="no" className="min-w-0 text-right font-uthmani text-[1.4rem] leading-[2.2rem] text-label">
      {stripTajweed(word.tj)}
    </span>
  ) : (
    <span className="skeleton block h-4 w-16 rounded-full" aria-hidden />
  );
}

interface Removal {
  id: number;
  text: string;
  undo(): void;
}

/**
 * The expanded mini player (LAYOUT_PLAN §3.5, F117): the live session's marks, one row per word with
 * its count in this session. "−" removes that word's latest mark without leaving the session, with
 * its own Undo line in the sheet; a tap on the row jumps to the word and closes the sheet. On phones
 * Finish is mirrored in the header, because the sheet covers the pill; from 768 px the pill's Finish
 * stays in view under the card and is the only one. Phone: a bottom sheet.
 * Laptop and tablet: a non-modal card above the pill; words stay tappable and Esc closes it.
 */
export function LiveMarksSheet({
  open,
  onOpenChange,
  sessionId,
  scope,
  elapsed,
  events,
  onFinish,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  sessionId: string;
  scope: string;
  elapsed: number;
  events: MistakeEvent[];
  onFinish(): void;
}): React.JSX.Element {
  const router = useRouter();
  // the Sheet's own breakpoint for its desktop forms (here the anchored card above the pill)
  const wide = useMediaQuery('(min-width: 768px)');
  const words = useMemo(() => group(events), [events]);
  const [removal, setRemoval] = useState<Removal | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    if (!removal) return;
    const t = window.setTimeout(() => setRemoval((r) => (r?.id === removal.id ? null : r)), UNDO_MS);
    return () => window.clearTimeout(t);
  }, [removal]);

  const removeOne = async (w: LiveWord) => {
    try {
      const removed = await removeLatestSessionMistake(w.wordKey, sessionId);
      if (!removed) return;
      setRemoval({
        id: ++seq.current,
        text: w.count > 1 ? `Removed one mark (×${w.count - 1} left)` : 'Mark removed',
        undo: () => {
          restoreMistakes([removed]).catch(saveFailed);
        },
      });
    } catch (e) {
      saveFailed(e);
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Marked in this session"
      subtitle={`${plural(events.length, 'mark')} · ${plural(words.length, 'word')} · ${formatClock(elapsed)}`}
      description={`${scope}. Tap a row to go to the word. − removes one mark.`}
      desktop="anchored"
      data={{ 'data-live-panel': true }}
      className="max-md:max-h-[62dvh]"
      // Finish is mirrored here only on phones, where the sheet covers the pill. From 768 px the card
      // sits above the pill and its Finish stays visible, so a second one would repeat it (GATE4 polish).
      action={
        wide ? undefined : (
          <GlassButton variant="gray" size="sm" onClick={onFinish}>
            Finish
          </GlassButton>
        )
      }
    >
      <p className="mb-2 px-1 text-footnote text-label-secondary" data-live-scope>
        {scope}
      </p>
      {removal && (
        <div className="mb-2 flex justify-center" role="status" aria-live="polite">
          <StatusCapsule
            key={removal.id}
            message={removal.text}
            className="animate-rise motion-reduce:animate-none"
            action={{
              label: 'Undo',
              countdownMs: UNDO_MS,
              onClick: () => {
                setRemoval(null);
                removal.undo();
              },
            }}
          />
        </div>
      )}
      {words.length === 0 ? (
        <p className="px-4 py-8 text-center text-subhead text-label-secondary">No marks yet. Tap a word you got wrong.</p>
      ) : (
        <ListGroup className="[--row-inset:1rem]">
          {words.map((w) => (
            <div key={w.wordKey} className="flex min-h-12 items-center gap-1 pr-2" data-live-mark={w.wordKey} data-count={w.count}>
              <button
                type="button"
                className="focus-ring-inset flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-[var(--radius-lg)] pl-4 text-left outline-none transition-colors duration-[var(--dur-fast)] hover:bg-fill-quaternary active:bg-fill-tertiary"
                onClick={() => {
                  onOpenChange(false);
                  router.push(readerHref({ verse: w.verseKey as `${number}:${number}`, word: w.word }), { scroll: false });
                }}
                aria-label={`Go to ${w.wordKey}, ${w.count} in this session`}
              >
                <span className="w-11 shrink-0 text-subhead text-label-secondary tabular-nums">{w.verseKey}</span>
                <span className="w-8 shrink-0 text-footnote font-semibold text-mistake-text tabular-nums" aria-hidden>
                  ×{w.count}
                </span>
                <span className="flex min-w-0 flex-1 justify-end pr-1">
                  <ArabicWord wordKey={w.wordKey} page={w.page} />
                </span>
              </button>
              <button
                type="button"
                className="press focus-ring grid size-9 shrink-0 place-items-center rounded-full bg-fill-tertiary text-label outline-none hover:bg-fill-secondary"
                onClick={() => void removeOne(w)}
                aria-label={`Remove one mark from ${w.wordKey}`}
                data-remove-mark={w.wordKey}
              >
                <Minus className="size-4" aria-hidden />
              </button>
            </div>
          ))}
        </ListGroup>
      )}
      <p className="mt-2 px-1 text-footnote text-label-secondary">Tap a row to go to the word. − removes one mark.</p>
    </Sheet>
  );
}
