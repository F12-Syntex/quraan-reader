'use client';

import { Fragment, useMemo } from 'react';
import { retryPageFont, usePageFont, useRenderMode } from '@/lib/fonts/page-fonts';
import { usePage, usePageVerses } from '@/lib/quran/data';
import { parseVerseKey } from '@/lib/quran/meta';
import { useSettings } from '@/lib/store/settings';
import { SurahHeading } from './SurahHeading';
import { VerseBlock } from './VerseBlock';
import { VerseError } from './VerseError';
import { VerseSkeleton } from './VerseSkeleton';
import { neighbourPage, wordPages } from './verse-words';

/** The verse column's paper: full width less gutters on phones, 600 on tablets, 640 on desktop. */
const PAPER_WIDTH = 'min(100cqw - 2 * var(--page-gutter, 12px), var(--verse-max, 640px))';

/**
 * Verse-by-verse reading of Madani page `page` (LAYOUT_PLAN §3.2): the verses that begin on it, on
 * one sheet of paper that scrolls inside the reader's `main` between the fixed bands. Each verse is
 * Arabic, its key capsule at the end of the Arabic's last line, optional word-by-word glosses, then
 * the translation. Glyph scripts draw every word in its own page font; nothing is shown until the
 * data and every font it needs are ready. A page turn starts at the top (ReaderScreen resets `main`).
 *
 * The paper itself (background, edge, corners) is ReaderScreen's static card behind `main`, which
 * clips this column to it (Gate 4, B2); the article only sets the measure and the inner padding. Its
 * bottom padding clears the card's 24 px fade, so the last line is crisp once scrolled to the end.
 */
export function VerseView({ page }: { page: number }): React.JSX.Element {
  const mode = useRenderMode();
  const verses = usePageVerses(page);
  const pageData = usePage(page);
  const neighbour = neighbourPage(page, pageData.data);
  const font = usePageFont(page, mode);
  const neighbourFont = usePageFont(neighbour ?? page, mode);
  const fontScale = useSettings((s) => s.fontScale);
  const showTranslation = useSettings((s) => s.showTranslation);
  const showWordByWord = useSettings((s) => s.showWordByWord);

  const wordPage = useMemo(
    () => (verses.data && pageData.data ? wordPages(verses.data, page, pageData.data, neighbour) : null),
    [verses.data, pageData.data, page, neighbour],
  );

  const failed = verses.error ?? pageData.error;
  const error = !!failed || font === 'error' || neighbourFont === 'error';
  const ready = !error && !!verses.data && !!wordPage && font === 'ready' && neighbourFont === 'ready';

  return (
    <div
      className="flex w-full justify-center px-[var(--page-gutter)] pt-[var(--page-top)] pb-3"
      data-reader-ready={error ? undefined : ready ? 'true' : 'false'}
      data-page={page}
      data-verse-view
      style={{ '--verse-scale': fontScale } as React.CSSProperties}
    >
      <article
        data-paper="verses"
        className="isolate min-w-0 px-5 pt-3 pb-10 md:px-8 md:pt-5 md:pb-12 lg:px-10"
        style={{ width: PAPER_WIDTH }}
      >
        {error ? (
          <VerseError
            className="py-24"
            onRetry={() => {
              verses.retry();
              pageData.retry();
              retryPageFont(page, mode);
              if (neighbour !== null) retryPageFont(neighbour, mode);
            }}
          />
        ) : !ready || !verses.data || !wordPage ? (
          <VerseSkeleton />
        ) : (
          verses.data.map((v, i) => {
            const { surah, ayah } = parseVerseKey(v.k);
            return (
              <Fragment key={v.k}>
                {ayah === 1 && <SurahHeading surah={surah} first={i === 0} />}
                <VerseBlock
                  verse={v}
                  page={page}
                  wordPage={wordPage}
                  mode={mode}
                  showTranslation={showTranslation}
                  showWordByWord={showWordByWord}
                />
              </Fragment>
            );
          })
        )}
      </article>
    </div>
  );
}
