'use client';

// PLACEHOLDER (Phase 1, T6). T7 replaces this file; keep the export name and props.
// Renders the page's words as plain Uthmani text through WordToken and sets data-reader-ready
// only when page data and fonts are ready (the ready contract).

import { PageSkeleton } from '@/components/quran/PageSkeleton';
import { ReaderError } from '@/components/quran/ReaderError';
import { SurahName } from '@/components/quran/SurahName';
import { WordToken } from '@/components/quran/WordToken';
import { retryPageFont, usePageFont } from '@/lib/fonts/page-fonts';
import { usePage } from '@/lib/quran/data';

export function MushafView({ page }: { page: number }): React.JSX.Element {
  const { data, error, retry } = usePage(page);
  const font = usePageFont(page, 'tajweed-css');
  if (error || font === 'error') {
    return (
      <ReaderError
        onRetry={() => {
          retry();
          retryPageFont(page, 'tajweed-css');
        }}
      />
    );
  }
  const ready = !!data && font === 'ready';
  return (
    <div className="mx-auto max-w-[34rem] px-5 pt-6 sm:px-8" data-reader-ready={ready ? 'true' : 'false'} data-page={page}>
      {!ready || !data ? (
        <PageSkeleton lines={page <= 2 ? 8 : 15} />
      ) : (
        <div dir="rtl" lang="ar" translate="no" className="font-uthmani text-[1.6rem] leading-[2.2]">
          {data.lines.map((line) =>
            line.t === 'text' ? (
              <div key={line.n} className="flex flex-wrap justify-between gap-x-1">
                {data.words.slice(line.from, line.to).map((w) => (
                  <WordToken key={w.k} word={w} page={page}>
                    {w.u}
                  </WordToken>
                ))}
              </div>
            ) : line.t === 'surah' ? (
              <div key={line.n} className="py-2 text-center text-3xl">
                <SurahName id={line.s} />
              </div>
            ) : (
              <div key={line.n} className="text-center">
                بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
              </div>
            ),
          )}
        </div>
      )}
    </div>
  );
}
