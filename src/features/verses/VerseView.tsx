'use client';

// PLACEHOLDER (Phase 1, T6). T8 replaces this file; keep the export name and props.

import { PageSkeleton } from '@/components/quran/PageSkeleton';
import { ReaderError } from '@/components/quran/ReaderError';
import { WordToken } from '@/components/quran/WordToken';
import { retryPageFont, usePageFont } from '@/lib/fonts/page-fonts';
import { usePageVerses } from '@/lib/quran/data';
import { pageOfVerse } from '@/lib/quran/meta';
import { useSettings } from '@/lib/store/settings';

export function VerseView({ page }: { page: number }): React.JSX.Element {
  const { data, error, retry } = usePageVerses(page);
  const font = usePageFont(page, 'tajweed-css');
  const showTranslation = useSettings((s) => s.showTranslation);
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
    <div className="mx-auto max-w-2xl px-5 pt-6 sm:px-8" data-reader-ready={ready ? 'true' : 'false'} data-page={page}>
      {!ready || !data ? (
        <PageSkeleton lines={8} />
      ) : (
        data.map((v) => (
          <section key={v.k} className="border-b border-border py-6">
            <p className="mb-2 text-xs text-muted-foreground tabular-nums">{v.k}</p>
            <p dir="rtl" lang="ar" translate="no" className="font-uthmani text-[1.7rem] leading-[2.2]">
              {v.words.map((w) => (
                <WordToken key={w.k} word={w} page={pageOfVerse(v.k)}>
                  {w.u}
                </WordToken>
              ))}
            </p>
            {showTranslation && <p className="mt-3 text-[0.95rem] leading-7 text-muted-foreground">{v.tr}</p>}
          </section>
        ))
      )}
    </div>
  );
}
