'use client';

import { useCallback, useEffect, useState } from 'react';
import { pageFontFamily, retryPageFont, usePageFont, useRenderMode } from '@/lib/fonts/page-fonts';
import { TOTAL_PAGES } from '@/lib/quran/meta';
import { prefetchPage, usePage } from '@/lib/quran/data';
import type { PageData } from '@/lib/quran/types';
import { cn } from '@/lib/utils';
import { FlowPage } from './FlowPage';
import { FLOW_COLUMN, glyphColumn, paperWidth } from './geometry';
import { GlyphPage, PAGE_ROWS, REF_LINE_EM, ROW_EM } from './GlyphPage';
import { PageError } from './PageError';
import { PaperSkeleton } from './PaperSkeleton';

const GLYPH_COLUMN = glyphColumn();

/**
 * The Madani page `page` on the paper surface (LAYOUT_PLAN §3.1): an opaque sheet, never under
 * glass, sized between the reader's bands (geometry.ts). Glyph scripts (QPC V2, Tajweed V4 COLR)
 * draw the exact 15-line page; IndoPak and CSS tajweed flow the same words as justified text.
 * Nothing is shown in the page's glyphs until its font is ready: a skeleton of the page's own line
 * slots stands in, and font errors show a retry inside the same frame, never a fallback font.
 * The folio lives in the status line under the page (F033). A glyph page that fits draws its own
 * paper; flowing pages, and a glyph page that has to scroll, sit in ReaderScreen's paper card, which
 * clips them as they scroll (Gate 4, B2; FINAL_GATE fix 1).
 */
export function MushafView({ page, framed = false }: { page: number; framed?: boolean }): React.JSX.Element {
  const mode = useRenderMode();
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
  const pageData: PageData | undefined = data && data.p === page ? data : undefined;
  const column = glyph ? GLYPH_COLUMN : FLOW_COLUMN;
  // The exact height of a 15-row glyph page at the reference fit, reserved while nothing is drawn.
  const reserve: React.CSSProperties = { fontSize: `calc(var(--mushaf-col) / ${REF_LINE_EM})`, height: `${PAGE_ROWS * ROW_EM}em` };

  return (
    <div
      className="flex w-full justify-center px-[var(--page-gutter)] pt-[var(--page-top)]"
      data-reader-ready={ready ? 'true' : 'false'}
      data-page={page}
      data-render-mode={mode}
      style={{ ['--mushaf-col' as string]: column }}
    >
      <article
        data-paper="mushaf"
        className={cn(
          'relative shrink-0 px-[var(--page-pad-x)] py-[var(--page-pad-y)]',
          // a glyph page that fits carries its own paper; flowing scripts, and a glyph page that has
          // to scroll, sit in ReaderScreen's static paper card (Gate 4, B2; FINAL_GATE fix 1)
          glyph ? (framed ? 'isolate' : 'paper corner-continuous rounded-[var(--radius-2xl)]') : 'isolate pb-10',
        )}
        style={{ width: paperWidth('var(--mushaf-col)') }}
      >
        <div style={{ width: 'var(--mushaf-col)' }}>
          {failed ? (
            <div className="flex items-center justify-center" style={glyph ? reserve : undefined}>
              <PageError onRetry={onRetry} />
            </div>
          ) : (
            <div className="relative">
              {!ready && (
                <div className="absolute inset-x-0 top-0 z-10" style={glyph ? reserve : undefined}>
                  <PaperSkeleton data={pageData} glyph={glyph} />
                </div>
              )}
              {pageData ? (
                glyph ? (
                  <GlyphPage key={`${page}-${mode}`} data={pageData} mode={mode} fontReady={fontReady} onFitted={onFitted} />
                ) : (
                  <div style={{ visibility: ready ? 'visible' : 'hidden' }}>
                    <FlowPage data={pageData} mode={mode} />
                  </div>
                )
              ) : (
                // reserve the page's height while its data loads
                <div aria-hidden style={reserve} />
              )}
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
