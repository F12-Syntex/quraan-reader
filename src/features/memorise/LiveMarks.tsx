'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Minus } from 'lucide-react';
import { removeLatestSessionMistake, restoreMistakes } from '@/lib/db/actions';
import type { MistakeEvent } from '@/lib/db/schema';
import { readerHref } from '@/lib/nav';
import { usePage } from '@/lib/quran/data';
import { stripTajweed } from '@/lib/quran/tajweed';
import type { WordKey } from '@/lib/quran/types';
import { saveFailed, undoToast } from './session-utils';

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
    <span dir="rtl" lang="ar" translate="no" className="truncate font-uthmani text-[1.45rem] leading-[2.2rem] text-foreground">
      {stripTajweed(word.tj)}
    </span>
  ) : (
    <span className="block h-4 w-16 animate-pulse rounded bg-muted" aria-hidden />
  );
}

/**
 * The live session's marks, one row per word with its count in this session. "−" removes that
 * word's latest mark (with Undo) without leaving the session; a tap on the row jumps to the word.
 */
export function LiveMarks({ sessionId, events, onJump }: { sessionId: string; events: MistakeEvent[]; onJump(): void }): React.JSX.Element {
  const router = useRouter();
  const words = useMemo(() => group(events), [events]);

  const removeOne = async (w: LiveWord) => {
    try {
      const removed = await removeLatestSessionMistake(w.wordKey, sessionId);
      if (!removed) return;
      undoToast(w.count > 1 ? `Removed one mark (×${w.count - 1} left)` : 'Mark removed', () => {
        restoreMistakes([removed]).catch(saveFailed);
      }, { top: true });
    } catch (e) {
      saveFailed(e);
    }
  };

  if (words.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-muted-foreground">No marks yet. Tap a word you got wrong.</p>;
  }
  return (
    <ul className="divide-y divide-border/60" data-live-marks>
      {words.map((w) => (
        <li key={w.wordKey} className="flex items-center gap-2 pr-1.5 pl-2" data-live-mark={w.wordKey} data-count={w.count}>
          <button
            type="button"
            className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-md px-2 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => {
              onJump();
              router.push(readerHref({ verse: w.verseKey as `${number}:${number}`, word: w.word }), { scroll: false });
            }}
            aria-label={`Go to ${w.wordKey}`}
          >
            <span className="w-14 shrink-0 text-xs tabular-nums text-muted-foreground">{w.verseKey}</span>
            <span className="flex min-w-0 flex-1 justify-end">
              <ArabicWord wordKey={w.wordKey} page={w.page} />
            </span>
          </button>
          <span className="w-8 shrink-0 text-center text-sm font-medium tabular-nums text-mistake" aria-label={`${w.count} in this session`}>
            ×{w.count}
          </span>
          <button
            type="button"
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => void removeOne(w)}
            aria-label={`Remove one mark from ${w.wordKey}`}
            data-remove-mark={w.wordKey}
          >
            <Minus className="size-4" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
