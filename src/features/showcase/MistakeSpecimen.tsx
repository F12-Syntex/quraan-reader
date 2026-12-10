'use client';

import { useEffect } from 'react';
import { pageFontFamily, usePageFont } from '@/lib/fonts/page-fonts';
import { usePage } from '@/lib/quran/data';
import type { PageData, Word } from '@/lib/quran/types';
import { cn } from '@/lib/utils';

const PAGE = 50;
/** Widest-line estimate (em) for QPC page fonts; GlyphPage measures it, a specimen can assume it. */
const LINE_EM = 16.1;

/** Fixed, fictional overlay levels for the specimen (word index on page 50 → level). */
const LEVELS: Record<number, 1 | 2 | 3 | 4> = { 2: 1, 4: 2, 8: 3, 11: 4, 15: 1, 19: 4, 26: 2, 30: 3, 37: 1, 41: 2 };
const SESSION = new Set([23]);
const ANCHOR = 34;
const FOCUS = 43;

function Token({ w, i, interactive }: { w: Word; i: number; interactive: boolean }): React.JSX.Element {
  const end = w.e === 1;
  return (
    <span
      className="word-token flex-none"
      data-m={!end ? LEVELS[i] : undefined}
      data-s={!end && SESSION.has(i) ? '1' : undefined}
      data-anchor={!end && i === ANCHOR ? '1' : undefined}
      style={interactive && i === FOCUS ? { boxShadow: '0 0 0 2.5px var(--ring)' } : undefined}
    >
      {w.c}
    </span>
  );
}

function Lines({ data, from, to, family, ready, interactive }: { data: PageData; from: number; to: number; family: string; ready: boolean; interactive: boolean }): React.JSX.Element {
  const rows = data.lines.filter((l) => l.t === 'text' && l.n >= from && l.n <= to);
  return (
    <div
      dir="rtl"
      lang="ar"
      translate="no"
      className="flex flex-col"
      style={{
        fontFamily: `'${family}'`,
        fontSize: `calc(100cqi / ${LINE_EM})`,
        lineHeight: 1.5,
        visibility: ready ? 'visible' : 'hidden',
        fontKerning: 'none',
      }}
    >
      {rows.map((l) =>
        l.t === 'text' ? (
          <div key={l.n} className="flex h-[1.9em] items-center justify-between whitespace-nowrap">
            {data.words.slice(l.from, l.to).map((w, j) => (
              <Token key={w.k} w={w} i={l.from + j} interactive={interactive} />
            ))}
          </div>
        ) : null,
      )}
    </div>
  );
}

/**
 * Real QPC V2 glyphs from page 50 on the paper surface, with the four overlay levels, a session
 * mark, a range anchor and the keyboard focus ring. Uses the reader's own font pipeline (hidden
 * until the page font is ready). Nothing is written to the user's data.
 */
export function MistakeSpecimen({ onReady }: { onReady?(ready: boolean): void }): React.JSX.Element {
  const { data } = usePage(PAGE);
  const status = usePageFont(PAGE, 'qpc');
  const ready = status === 'ready' && data !== undefined;
  const family = pageFontFamily(PAGE, 'qpc');
  useEffect(() => {
    onReady?.(ready);
  }, [ready, onReady]);

  const sample = (lvl: 1 | 2 | 3 | 4) => {
    const idx = Number(Object.entries(LEVELS).find(([, v]) => v === lvl)?.[0] ?? 0);
    return data?.words[idx];
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-mistake-specimen data-ready={ready ? 'true' : 'false'}>
      <figure className="paper corner-continuous rounded-3xl p-5 sm:p-7">
        <figcaption className="mb-3 flex items-center justify-between font-sans text-footnote text-label-secondary">
          <span>Full overlay · page 50</span>
          <span>levels 1–4, session mark, range start, focus</span>
        </figcaption>
        <div className="@container">{data && <Lines data={data} from={3} to={7} family={family} ready={ready} interactive />}</div>
      </figure>
      <figure className="paper corner-continuous rounded-3xl p-5 sm:p-7" data-overlay="subtle">
        <figcaption className="mb-3 flex items-center justify-between font-sans text-footnote text-label-secondary">
          <span>Subtle overlay · same words</span>
          <span>dotted underline per level</span>
        </figcaption>
        <div className="@container">{data && <Lines data={data} from={3} to={7} family={family} ready={ready} interactive={false} />}</div>
      </figure>

      <div className="paper corner-continuous grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-separator sm:grid-cols-4 lg:col-span-2">
        {([1, 2, 3, 4] as const).map((lvl) => {
          const w = sample(lvl);
          return (
            <div key={lvl} className="flex flex-col items-center gap-2 bg-paper px-3 py-4">
              <span
                dir="rtl"
                lang="ar"
                translate="no"
                className={cn('text-[2.4rem] leading-[1.6]', !ready && 'invisible')}
                style={{ fontFamily: `'${family}'`, fontKerning: 'none' }}
              >
                {w && (
                  <span className="word-token" data-m={lvl}>
                    {w.c}
                  </span>
                )}
              </span>
              <span className="text-footnote font-semibold text-label">Level {lvl}</span>
              <span className="text-caption-1 text-label-secondary">
                --mistake-{lvl} · {[14, 24, 32, 40][lvl - 1]}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
