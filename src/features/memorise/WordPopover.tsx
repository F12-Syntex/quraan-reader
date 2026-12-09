'use client';

import { useMemo, useState } from 'react';
import { formatDistanceStrict } from 'date-fns';
import { BookOpen, Eraser } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover';
import { useWordStat } from '@/lib/db/hooks';
import { usePage } from '@/lib/quran/data';
import { stripTajweed } from '@/lib/quran/tajweed';
import type { WordKey } from '@/lib/quran/types';
import { plural } from './session-utils';

export interface PopoverTarget {
  el: HTMLElement;
  wordKey: WordKey;
  page: number;
}

interface Measurable {
  getBoundingClientRect(): DOMRect;
}

interface WordPopoverProps {
  target: PopoverTarget | null;
  onClose(): void;
  onMark(t: PopoverTarget): void;
  onClear(wordKey: WordKey, count: number): void;
  onMeaning(wordKey: WordKey): void;
}

/** Outside a session, a tap on a word opens this: the word, its gloss, its mistake history, actions. */
export function WordPopover({ target, onClose, onMark, onClear, onMeaning }: WordPopoverProps): React.JSX.Element {
  // Anchored to the live word element (it can move when the page re-fits or scrolls).
  const anchorRef = useMemo<React.RefObject<Measurable | null>>(() => {
    if (!target) return { current: null };
    const el = target.el;
    const virtual = { getBoundingClientRect: () => el.getBoundingClientRect(), contextElement: el };
    return { current: virtual };
  }, [target]);

  return (
    <Popover
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <PopoverAnchor virtualRef={anchorRef} />
      {target && (
        <PopoverContent
          side="bottom"
          align="center"
          sideOffset={8}
          collisionPadding={12}
          className="w-72 gap-3 p-3"
          data-word-popover={target.wordKey}
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <WordPopoverBody key={target.wordKey} target={target} onMark={onMark} onClear={onClear} onMeaning={onMeaning} />
        </PopoverContent>
      )}
    </Popover>
  );
}

function WordPopoverBody({
  target,
  onMark,
  onClear,
  onMeaning,
}: Pick<WordPopoverProps, 'onMark' | 'onClear' | 'onMeaning'> & { target: PopoverTarget }): React.JSX.Element {
  const { data } = usePage(target.page);
  const word = data?.words.find((w) => w.k === target.wordKey);
  const stat = useWordStat(target.wordKey);
  const count = stat?.count ?? 0;
  const [openedAt] = useState(() => Date.now());

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs tabular-nums text-muted-foreground">{target.wordKey}</p>
          <p className="mt-1 text-sm leading-snug text-foreground">{word?.t || ' '}</p>
        </div>
        {word && (
          <span dir="rtl" lang="ar" translate="no" className="shrink-0 font-uthmani text-2xl leading-[1.6] text-foreground">
            {stripTajweed(word.tj)}
          </span>
        )}
      </div>
      {count > 0 && stat && (
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-mistake">{plural(count, 'mistake')}</span>
          {' · last '}
          {openedAt - stat.lastAt < 60_000 ? 'just now' : formatDistanceStrict(stat.lastAt, openedAt, { addSuffix: true })}
        </p>
      )}
      <Button className="h-10 w-full" onClick={() => onMark(target)}>
        Mark mistake
      </Button>
      <div className="flex items-center justify-between gap-1">
        <Button variant="ghost" size="sm" className="h-9 px-2 text-muted-foreground" onClick={() => onMeaning(target.wordKey)}>
          <BookOpen />
          Meaning of verse
        </Button>
        {count > 0 && (
          <Button variant="ghost" size="sm" className="h-9 px-2 text-muted-foreground hover:text-mistake" onClick={() => onClear(target.wordKey, count)}>
            <Eraser />
            Clear marks
          </Button>
        )}
      </div>
    </>
  );
}
