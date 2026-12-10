'use client';

import { useMemo, useState } from 'react';
import { formatDistanceStrict } from 'date-fns';
import { GlassButton, GlassPopover, GlassPopoverAnchor, GlassPopoverContent } from '@/components/system';
import { useWordStat } from '@/lib/db/hooks';
import { usePage } from '@/lib/quran/data';
import { stripTajweed } from '@/lib/quran/tajweed';
import type { WordKey } from '@/lib/quran/types';
import { cn } from '@/lib/utils';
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

/**
 * Outside a session, a tap on a word opens this (LAYOUT_PLAN §3.3, F140-F144): the word leads, facing
 * its key and gloss; then its history; Mark mistake as the one filled action; Meaning of verse and
 * Clear marks as two equal quiet capsules. The pointer (GlassPopoverContent's arrow) points at the
 * tapped word at every width, and the card sits above it when there is room, otherwise below, never
 * over it. Laptops and tablets: 300 px. Phones: full width minus 16 px margins (GATE3 5a); the
 * pointer still follows the word, stopping short of the rounded corners.
 */
export function WordPopover({ target, onClose, onMark, onClear, onMeaning }: WordPopoverProps): React.JSX.Element {
  // Anchored to the live word element (it can move when the page re-fits or scrolls).
  const anchorRef = useMemo<React.RefObject<Measurable | null>>(() => {
    if (!target) return { current: null };
    const el = target.el;
    const virtual = { getBoundingClientRect: () => el.getBoundingClientRect(), contextElement: el };
    return { current: virtual };
  }, [target]);

  return (
    <GlassPopover
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <GlassPopoverAnchor virtualRef={anchorRef} />
      {target && (
        <GlassPopoverContent
          side="top"
          align="center"
          sideOffset={4}
          collisionPadding={16}
          className="max-md:w-[calc(100vw-32px)]"
          data-word-popover={target.wordKey}
          onOpenAutoFocus={(e) => e.preventDefault()}
        >
          <WordPopoverBody key={target.wordKey} target={target} onMark={onMark} onClear={onClear} onMeaning={onMeaning} />
        </GlassPopoverContent>
      )}
    </GlassPopover>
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
          <p className="text-caption-1 text-label-secondary tabular-nums">{target.wordKey}</p>
          <p className="mt-0.5 text-subhead leading-snug text-label">{word?.t || '\u00a0'}</p>
        </div>
        {word && (
          <span dir="rtl" lang="ar" translate="no" className="shrink-0 font-uthmani text-[1.7rem] leading-[1.6] text-label">
            {stripTajweed(word.tj)}
          </span>
        )}
      </div>
      {count > 0 && stat && (
        <p className="mt-1 text-footnote text-label-secondary">
          <span className="font-semibold text-mistake-text">{plural(count, 'mistake')}</span>
          {' · last '}
          {openedAt - stat.lastAt < 60_000 ? 'just now' : formatDistanceStrict(stat.lastAt, openedAt, { addSuffix: true })}
        </p>
      )}
      <GlassButton variant="filled" className="mt-3 w-full" onClick={() => onMark(target)}>
        Mark mistake
      </GlassButton>
      {/* Two equal capsules inside the card's padding (wireframe word-popover-1440): text only, so
          both labels fit a 300 px card. Meaning of verse alone (no marks yet) takes the whole row. */}
      <div className="mt-2 grid grid-cols-2 gap-2" data-popover-actions>
        <GlassButton
          variant="gray"
          size="sm"
          className={cn('h-11 min-w-0 px-2 text-footnote', count === 0 && 'col-span-2')}
          onClick={() => onMeaning(target.wordKey)}
        >
          Meaning of verse
        </GlassButton>
        {count > 0 && (
          <GlassButton variant="gray" size="sm" className="h-11 min-w-0 px-2 text-footnote text-mistake-text" onClick={() => onClear(target.wordKey, count)}>
            Clear marks
          </GlassButton>
        )}
      </div>
    </>
  );
}
