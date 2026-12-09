'use client';

import { useCallback, useEffect, useState } from 'react';
import { PageSkeleton } from '@/components/quran/PageSkeleton';
import { ReaderError } from '@/components/quran/ReaderError';
import { pageFontFamily, retryPageFont, usePageFont, useRenderMode } from '@/lib/fonts/page-fonts';
import { TOTAL_PAGES } from '@/lib/quran/meta';
import { prefetchPage, usePage } from '@/lib/quran/data';
import { useSettings } from '@/lib/store/settings';
import { FlowPage } from './FlowPage';
import { GlyphPage, PAGE_ROWS, REF_LINE_EM, ROW_EM } from './GlyphPage';
import { toArabicDigits } from './SlotHeaders';

/**
 * Column width of the flowing (IndoPak / CSS tajweed) page: min(100% of the reader − 2.5rem,
 * 34rem × fontScale). `cqw` resolves against the `@container` wrapper (the full reader width,
 * scrollbar excluded).
 */
const FLOW_COLUMN = 'min(calc(100cqw - 2.5rem), calc(34rem * var(--mushaf-scale)))';

/**
 * Column width of the glyph page, also fitted to the screen height so a laptop shows the whole
 * page without scrolling: a 15-row page is ROW_EM × 15 = 28.5 em tall at a font size of
 * column / ~15.4–15.75 em, i.e. about 1.85 × the column. The height budget is the small viewport
 * height (stable while mobile browser bars move) minus the header, top padding and folio (8rem).
 * A floor of 22rem keeps glyphs readable on short windows (they then scroll), and fontScale
 * multiplies the fitted size, so Text size works wherever the width allows it. On phones in
 * portrait the width is the limit, as before.
 */
const GLYPH_COLUMN =
  'min(calc(100cqw - 2.5rem), calc(min(34rem, max(22rem, (100svh - 8rem) * 0.54)) * var(--mushaf-scale)))';

/**
 * The Madani page `page` in the current script. Glyph scripts (QPC V2, Tajweed V4 COLR) draw
 * the exact 15-line page; IndoPak and CSS tajweed flow the same words as justified text. Nothing
 * is shown in the page's glyphs until its font is ready: a skeleton stands in, and font errors
 * show a retry — never a fallback font.
 */
export function MushafView({ page }: { page: number }): React.JSX.Element {
  const mode = useRenderMode();
  const fontScale = useSettings((s) => s.fontScale);
  const { data, error, retry } = usePage(page);
  const font = usePageFont(page, mode);
  const glyph = mode === 'qpc' || mode === 'tajweed-colr';
  const [fittedFamily, setFittedFamily] = useState<string | null>(null);
  const onFitted = useCallback((family: string | null) => setFittedFamily(family), []);

  // Neighbour pages' data (their fonts are preloaded by usePageFont) so a page turn is instant.
  useEffect(() => {
    if (!data) return;
    if (page > 1) prefetchPage(page - 1);
    if (page < TOTAL_PAGES) prefetchPage(page + 1);
  }, [data, page]);

  const onRetry = useCallback(() => {
    retry();
    retryPageFont(page, mode);
  }, [retry, page, mode]);

  const failed = !!error || font === 'error';
  const fontReady = font === 'ready';
  const ready = !failed && !!data && data.p === page && fontReady && (!glyph || fittedFamily === pageFontFamily(page, mode));
  const rows = data?.lines.length ?? (page <= 2 ? 8 : PAGE_ROWS);
  const COLUMN = glyph ? GLYPH_COLUMN : FLOW_COLUMN;

  return (
    <div
      className="@container w-full"
      data-reader-ready={ready ? 'true' : 'false'}
      data-page={page}
      data-render-mode={mode}
      style={{ ['--mushaf-scale' as string]: String(fontScale), ['--mushaf-col' as string]: COLUMN }}
    >
      <div className="mx-auto pt-4 sm:pt-8" style={{ width: COLUMN }}>
        {failed ? (
          <ReaderError onRetry={onRetry} />
        ) : (
          <div className="relative">
            {!ready && (
              <div
                className="absolute inset-x-0 top-0 z-10 flex flex-col justify-center"
                style={glyph ? { fontSize: `calc(${COLUMN} / ${REF_LINE_EM})`, height: `${PAGE_ROWS * ROW_EM}em` } : undefined}
              >
                <PageSkeleton lines={rows} />
              </div>
            )}
            {data && data.p === page ? (
              glyph ? (
                <GlyphPage key={`${page}-${mode}`} data={data} mode={mode} fontReady={fontReady} onFitted={onFitted} />
              ) : (
                <div style={{ visibility: ready ? 'visible' : 'hidden' }}>
                  <FlowPage data={data} mode={mode} />
                </div>
              )
            ) : (
              // reserve the page's height while its data loads
              <div aria-hidden style={{ fontSize: `calc(${COLUMN} / ${REF_LINE_EM})`, height: `${PAGE_ROWS * ROW_EM}em` }} />
            )}
          </div>
        )}
        <footer className="pt-4 pb-1 text-center text-[0.8rem] leading-none tabular-nums text-muted-foreground/80" aria-label={`Page ${page}`}>
          <span aria-hidden>{toArabicDigits(page)}</span>
        </footer>
      </div>
    </div>
  );
}
