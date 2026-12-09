'use client';

import { Fragment } from 'react';
import { TajweedText } from '@/components/quran/TajweedText';
import { WordToken } from '@/components/quran/WordToken';
import { endsWithWaqfSign, indopakText } from '@/lib/quran/indopak';
import type { PageData, Word } from '@/lib/quran/types';
import { cn } from '@/lib/utils';
import { BasmalaLine, SurahHeader } from './SlotHeaders';

type TextMode = 'tajweed-css' | 'indopak';

type Block =
  | { kind: 'surah'; key: string; surah: number }
  | { kind: 'basmala'; key: string }
  | { kind: 'text'; key: string; words: Word[] };

/**
 * Turns the page's line slots into flowing blocks: consecutive text lines join one paragraph;
 * surah / basmala slots break it at exactly their word position.
 */
function toBlocks(data: PageData): Block[] {
  const blocks: Block[] = [];
  let current: Word[] | null = null;
  for (const line of data.lines) {
    if (line.t === 'text') {
      if (!current) {
        current = [];
        blocks.push({ kind: 'text', key: `t${line.n}`, words: current });
      }
      current.push(...data.words.slice(line.from, line.to));
    } else {
      current = null;
      blocks.push(line.t === 'surah' ? { kind: 'surah', key: `s${line.n}`, surah: line.s } : { kind: 'basmala', key: `b${line.n}` });
    }
  }
  return blocks;
}

/**
 * Ayah number (text modes). Uthmanic Hafs draws a run of Arabic-Indic digits as the round ayah-end
 * ornament with the number inside, so the marker matches the glyph mushaf in both text scripts.
 */
function AyahNumber({ word }: { word: Word }): React.JSX.Element {
  return <span className="font-uthmani text-[1.02em] text-foreground/80">{word.u}</span>;
}

/**
 * IndoPak / CSS-tajweed rendering of a Madani page: the same words, as flowing paragraphs
 * (these scripts have no per-page glyph layout to reproduce).
 */
export function FlowPage({ data, mode }: { data: PageData; mode: TextMode }): React.JSX.Element {
  const page = data.p;
  const indopak = mode === 'indopak';
  return (
    <div
      dir="rtl"
      lang="ar"
      translate="no"
      data-flow-page={mode}
      className={cn('mushaf-flow flex flex-col', indopak ? 'font-indopak' : 'font-uthmani')}
      style={{
        fontSize: 'calc(clamp(1.5rem, 5.2vw, 2.1rem) * var(--mushaf-scale))',
        lineHeight: indopak ? 2.55 : 2.25,
      }}
    >
      {toBlocks(data).map((b) => {
        if (b.kind === 'surah') {
          return <SurahHeader key={b.key} surah={b.surah} className="my-[0.5em] h-[1.62em] text-[0.95em] leading-normal first:mt-0" />;
        }
        if (b.kind === 'basmala') {
          return <BasmalaLine key={b.key} className={cn('mb-[0.35em] leading-normal', indopak ? 'text-[0.9em]' : 'text-[0.96em]')} />;
        }
        return (
          // Justified only where lines carry many words (wide columns); on a phone 4–5 words per line
          // justify into big gaps, so lines are set ragged instead.
          <p key={b.key} className="m-0 text-start @min-[36rem]:text-justify @min-[36rem]:[text-align-last:center]">
            {b.words.map((w, i) => {
              const ip = indopak && !w.e ? indopakText(w.i) : '';
              return (
                <Fragment key={w.k}>
                  {/* a no-break space keeps the ayah number on its verse's last line */}
                  {i > 0 && (w.e ? '\u00a0' : ' ')}
                  <WordToken
                    word={w}
                    page={page}
                    className={cn('mushaf-flow-word px-[0.06em] leading-[1.6]', ip && endsWithWaqfSign(ip) && 'waqf-end')}
                  >
                    {w.e ? <AyahNumber word={w} /> : indopak ? ip : <TajweedText raw={w.tj} />}
                  </WordToken>
                </Fragment>
              );
            })}
          </p>
        );
      })}
    </div>
  );
}
