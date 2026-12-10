'use client';

import { CENTERED_LINES } from '@/lib/quran/meta';
import type { PageData } from '@/lib/quran/types';
import { PAGE_ROWS, ROW_EM } from './GlyphPage';

/**
 * The page's own shape while its data or font loads (F034, F046). In glyph modes each of the 15
 * rows keeps its exact height, and once the data is in, each slot draws as what it will be: the
 * surah frame, a short centred basmala, centred or full text lines. So when the glyphs arrive the
 * page does not move. Never shows glyph text; the shimmer stops under reduced motion.
 */
export function PaperSkeleton({ data, glyph }: { data?: PageData; glyph: boolean }): React.JSX.Element {
  const page = data?.p;
  const centred = page !== undefined ? CENTERED_LINES[page] : undefined;
  const slots: Array<'surah' | 'basmala' | 'text' | 'centre'> = data
    ? data.lines.map((l) =>
        l.t === 'surah' ? 'surah' : l.t === 'basmala' ? 'basmala' : centred === 'all' || (Array.isArray(centred) && centred.includes(l.n)) ? 'centre' : 'text',
      )
    : Array.from({ length: PAGE_ROWS }, () => 'text' as const);
  const short = glyph && slots.length < PAGE_ROWS;

  return (
    <div
      role="status"
      aria-label="Loading page"
      data-skeleton="true"
      className="flex h-full w-full flex-col"
      style={{ justifyContent: short ? 'center' : 'flex-start', ...(glyph ? {} : { gap: '1.4rem', padding: '0.75rem 0' }) }}
    >
      {slots.map((slot, i) => {
        const last = i === slots.length - 1;
        const bar =
          slot === 'surah' ? (
            <span className="flex h-[1.3em] w-full flex-col justify-between">
              <span className="h-px w-full bg-separator" />
              <span className="skeleton mx-auto block h-[0.42em] w-[30%] rounded-full" />
              <span className="h-px w-full bg-separator" />
            </span>
          ) : (
            <span
              className="skeleton block h-[0.42em] rounded-full"
              style={{
                width: slot === 'basmala' ? '46%' : slot === 'centre' ? '58%' : last && !glyph ? '62%' : `${100 - ((i * 7) % 5)}%`,
                // RTL lines start at the right; centred slots sit in the middle
                marginLeft: 'auto',
                marginRight: slot === 'text' ? 0 : 'auto',
              }}
            />
          );
        return glyph ? (
          <span key={i} className="flex shrink-0 items-center" style={{ height: `${ROW_EM}em` }}>
            {bar}
          </span>
        ) : (
          <span key={i} className="flex" style={{ fontSize: '1.6rem' }}>
            {bar}
          </span>
        );
      })}
    </div>
  );
}
