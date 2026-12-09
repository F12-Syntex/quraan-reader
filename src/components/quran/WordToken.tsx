'use client';

import { memo } from 'react';
import { useWordStat } from '@/lib/db/hooks';
import { verseKeyOf } from '@/lib/quran/meta';
import type { Word } from '@/lib/quran/types';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';
import { useActiveSessionWords } from './ActiveSessionWords';

export interface WordTokenProps {
  word: Word;
  page: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * The ONLY element renderers use for a word. Carries the data attributes the interaction layer
 * and the overlay CSS rely on; has no event handlers (delegation lives in WordInteractionLayer).
 *   data-word-key, data-verse-key, data-page, [data-end] (ayah marker),
 *   [data-m="1..4"] (past-mistake level, unless overlay is off), [data-s] (marked in the active
 *   session), [data-anchor] (range start). ReaderScreen adds [data-focus] for jump targets.
 */
function WordTokenImpl({ word, page, className, children }: WordTokenProps): React.JSX.Element {
  const overlay = useSettings((s) => s.mistakeOverlay);
  const stat = useWordStat(word.k);
  const sessionWords = useActiveSessionWords();
  const anchored = useUi((s) => s.rangeAnchor === word.k);
  const isEnd = word.e === 1;
  const level = overlay !== 'off' && !isEnd && stat ? stat.level : undefined;
  return (
    <span
      data-word-key={word.k}
      data-verse-key={verseKeyOf(word.k)}
      data-page={page}
      data-end={isEnd ? '1' : undefined}
      data-m={level}
      data-s={!isEnd && sessionWords.has(word.k) ? '1' : undefined}
      data-anchor={anchored ? '1' : undefined}
      tabIndex={0}
      role={isEnd ? 'button' : undefined}
      aria-label={isEnd ? `Verse ${verseKeyOf(word.k)}` : undefined}
      className={cn('word-token', className)}
    >
      {children}
    </span>
  );
}

export const WordToken = memo(WordTokenImpl);
