'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { WordToken } from '@/components/quran/WordToken';
import { pageFontFamily } from '@/lib/fonts/page-fonts';
import { CENTERED_LINES } from '@/lib/quran/meta';
import type { PageData } from '@/lib/quran/types';
import { BasmalaLine, SurahHeader } from './SlotHeaders';

/** Rows per page and the fixed row height (in em of the fitted glyph size). */
export const PAGE_ROWS = 15;
export const ROW_EM = 1.9;
/**
 * Natural width (em) of an ordinary full line in the QPC page fonts. Measured over sample pages:
 * the widest line of a page is 15.4–16.0 em (outliers 400: 17.5, 443: 18.4). Used as the estimate
 * before measuring, and as the floor for pages 1–2 whose short centred lines would otherwise be
 * blown up to the column width.
 */
export const REF_LINE_EM = 15.75;

/** Measured widest-row widths (em), per page font family. Word advances do not change with size. */
const fitCache = new Map<string, number>();

type GlyphMode = 'qpc' | 'tajweed-colr';

function isCentered(page: number, line: number): boolean {
  const c = CENTERED_LINES[page];
  return c === 'all' || (Array.isArray(c) && c.includes(line));
}

/**
 * Sums the word boxes of every text row (font-size independent, in em) and returns the widest.
 * Word spans are `flex: none`, so their boxes are their natural advance widths even when a row
 * is momentarily too narrow.
 */
function measureWidestEm(root: HTMLElement): number | null {
  const rows = root.querySelectorAll<HTMLElement>('[data-row="text"]');
  let widest = 0;
  for (const row of rows) {
    const fs = parseFloat(getComputedStyle(row).fontSize);
    if (!fs) return null;
    let sum = 0;
    for (const child of row.children) sum += child.getBoundingClientRect().width;
    widest = Math.max(widest, sum / fs);
  }
  return widest > 0 ? widest : null;
}

/**
 * Exact Madani page in a per-page glyph font: one row per `PageLine`, each a no-wrap RTL flex
 * row. The font size is fitted in CSS — `column / widestRowEm` — so it re-fits on resize and on a
 * font-scale change without JS; JS only measures the widest row once per page font (after the
 * font is ready). Rows are hidden until then.
 */
export function GlyphPage({
  data,
  mode,
  fontReady,
  onFitted,
}: {
  data: PageData;
  mode: GlyphMode;
  fontReady: boolean;
  onFitted(family: string | null): void;
}): React.JSX.Element {
  const page = data.p;
  const family = pageFontFamily(page, mode);
  const ref = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState<{ family: string; em: number } | null>(null);
  const cached = fitCache.get(family);
  const widest = cached ?? (measured?.family === family ? measured.em : undefined);
  const allCentered = CENTERED_LINES[page] === 'all';
  const fitEm = widest === undefined ? REF_LINE_EM : allCentered ? Math.max(widest, REF_LINE_EM) : widest;
  const fitted = fontReady && widest !== undefined;

  useLayoutEffect(() => {
    if (!fontReady || fitCache.has(family) || !ref.current) return;
    const em = measureWidestEm(ref.current);
    if (em === null) return;
    // A hair of slack so sub-pixel rounding of the advances can never overflow a row.
    const safe = em * 1.0015;
    fitCache.set(family, safe);
    setMeasured({ family, em: safe });
  }, [fontReady, family]);

  useLayoutEffect(() => {
    onFitted(fitted ? family : null);
  }, [fitted, family, onFitted]);

  const rows = data.lines;
  const short = rows.length < PAGE_ROWS;

  return (
    <div
      ref={ref}
      dir="rtl"
      lang="ar"
      translate="no"
      data-glyph-page={family}
      data-fit-em={fitEm.toFixed(3)}
      className="mushaf-glyphs flex flex-col"
      style={{
        fontFamily: `'${family}'`,
        fontSize: `calc(var(--mushaf-col) / ${fitEm})`,
        lineHeight: 1.5,
        height: `${PAGE_ROWS * ROW_EM}em`,
        justifyContent: short ? 'center' : 'flex-start',
        visibility: fitted ? 'visible' : 'hidden',
        fontKerning: 'none',
      }}
    >
      {rows.map((line) => {
        if (line.t === 'surah') {
          return (
            <div key={line.n} data-row="surah" data-line={line.n} className="flex shrink-0 items-center" style={{ height: `${ROW_EM}em` }}>
              <SurahHeader surah={line.s} className={allCentered ? 'mx-auto h-[1.62em] max-w-[76%]' : 'h-[1.62em]'} />
            </div>
          );
        }
        if (line.t === 'basmala') {
          return (
            <div key={line.n} data-row="basmala" data-line={line.n} className="flex shrink-0 items-center" style={{ height: `${ROW_EM}em` }}>
              <BasmalaLine className="text-[0.98em]" />
            </div>
          );
        }
        const centered = isCentered(page, line.n);
        return (
          <div
            key={line.n}
            data-row="text"
            data-line={line.n}
            data-centered={centered ? '1' : undefined}
            className="flex shrink-0 flex-nowrap items-center whitespace-nowrap"
            style={{ height: `${ROW_EM}em`, justifyContent: centered ? 'center' : 'space-between' }}
          >
            {data.words.slice(line.from, line.to).map((w) => (
              <WordToken key={w.k} word={w} page={page} className="mushaf-word flex-none">
                {w.c}
              </WordToken>
            ))}
          </div>
        );
      })}
    </div>
  );
}
