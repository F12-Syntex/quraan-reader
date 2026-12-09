'use client';

import { Fragment, useEffect, useMemo, useRef } from 'react';
import { ReaderError } from '@/components/quran/ReaderError';
import { retryPageFont, usePageFont, useRenderMode } from '@/lib/fonts/page-fonts';
import { usePage, usePageVerses } from '@/lib/quran/data';
import { parseVerseKey } from '@/lib/quran/meta';
import { useSettings } from '@/lib/store/settings';
import { SurahHeading } from './SurahHeading';
import { VerseBlock } from './VerseBlock';
import { VerseSkeleton } from './VerseSkeleton';
import { neighbourPage, wordPages } from './verse-words';

/** A page turn starts the new page at its top (the URL update keeps scroll position). */
function useScrollTopOnPageChange(page: number): void {
  const last = useRef(page);
  useEffect(() => {
    if (last.current === page) return;
    last.current = page;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [page]);
}

/**
 * Verse-by-verse reading of Madani page `page`: the verses that begin on it, each with its
 * translation and optional word-by-word glosses. Glyph scripts draw every word in its own page
 * font; nothing is shown until the data and every font it needs are ready.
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
  useScrollTopOnPageChange(page);

  const wordPage = useMemo(
    () => (verses.data && pageData.data ? wordPages(verses.data, page, pageData.data, neighbour) : null),
    [verses.data, pageData.data, page, neighbour],
  );

  const rootStyle = { '--verse-scale': fontScale } as React.CSSProperties;
  const failed = verses.error ?? pageData.error;
  if (failed || font === 'error' || neighbourFont === 'error') {
    return (
      <div className="mx-auto max-w-2xl px-5 sm:px-8" data-page={page}>
        <ReaderError
          onRetry={() => {
            verses.retry();
            pageData.retry();
            retryPageFont(page, mode);
            if (neighbour !== null) retryPageFont(neighbour, mode);
          }}
        />
      </div>
    );
  }

  const ready = !!verses.data && !!wordPage && font === 'ready' && neighbourFont === 'ready';
  return (
    <div
      className="mx-auto max-w-2xl px-5 pt-3 sm:px-8 sm:pt-8"
      data-reader-ready={ready ? 'true' : 'false'}
      data-page={page}
      data-verse-view
      style={rootStyle}
    >
      {!ready || !verses.data || !wordPage ? (
        <VerseSkeleton />
      ) : (
        verses.data.map((v, i) => {
          const { surah, ayah } = parseVerseKey(v.k);
          const opensSurah = ayah === 1;
          return (
            <Fragment key={v.k}>
              {opensSurah && <SurahHeading surah={surah} first={i === 0} />}
              <VerseBlock
                verse={v}
                page={page}
                wordPage={wordPage}
                mode={mode}
                showTranslation={showTranslation}
                showWordByWord={showWordByWord}
                divided={i > 0 && !opensSurah}
              />
            </Fragment>
          );
        })
      )}
    </div>
  );
}
