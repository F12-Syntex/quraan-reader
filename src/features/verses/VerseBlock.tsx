'use client';

import { Fragment, memo } from 'react';
import { TajweedText } from '@/components/quran/TajweedText';
import { WordToken } from '@/components/quran/WordToken';
import { pageFontFamily, type RenderMode } from '@/lib/fonts/page-fonts';
import type { FullVerse } from '@/lib/quran/data';
import { endsWithWaqfSign, indopakText } from '@/lib/quran/indopak';
import type { Word, WordKey } from '@/lib/quran/types';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';
import { indopakAyahMarker } from './verse-words';

const isGlyph = (m: RenderMode): m is 'qpc' | 'tajweed-colr' => m === 'qpc' || m === 'tajweed-colr';

/** Arabic size from the spec, scaled by settings.fontScale (set as --verse-scale on the view root). */
const ARABIC_SIZE = 'calc(clamp(1.6rem, 5vw, 2.25rem) * var(--verse-scale, 1))';

const LINE_HEIGHT: Record<RenderMode, number> = { qpc: 2.05, 'tajweed-colr': 2.05, 'tajweed-css': 2.15, indopak: 2.5 };
const WBW_LINE_HEIGHT: Record<RenderMode, number> = { qpc: 1.75, 'tajweed-colr': 1.75, 'tajweed-css': 1.8, indopak: 2.1 };

/*
 * Word gaps: page glyph fonts have no usable space (the V4 space is near zero width), so in glyph
 * modes the separator space is set in the UI font; text fonts keep their own spacing.
 */

/** Space between words (in the UI font for glyph modes, see above). */
function WordGap({ glyph }: { glyph: boolean }): React.JSX.Element | string {
  return glyph ? <span className="font-sans"> </span> : ' ';
}

/** The visible text of one word in the current render mode (glyph modes: the page font's code). */
function wordText(word: Word, mode: RenderMode): React.ReactNode {
  if (isGlyph(mode)) return word.c;
  if (mode === 'indopak') return word.e ? indopakAyahMarker(word.k) : indopakText(word.i);
  // Uthmanic Hafs draws the ornamented ayah marker by itself from the plain digits.
  return word.e ? word.u : <TajweedText raw={word.tj} />;
}

interface ArabicWordProps {
  word: Word;
  page: number;      // the word's own Madani page
  viewPage: number;  // the page whose font family the paragraph uses
  mode: RenderMode;
}

/** A word through WordToken; a word from a neighbour page gets its own page font family. */
function ArabicWord({ word, page, viewPage, mode }: ArabicWordProps): React.JSX.Element {
  const text = wordText(word, mode);
  const waqf = mode === 'indopak' && typeof text === 'string' && !word.e && endsWithWaqfSign(text);
  return (
    <WordToken word={word} page={page} className={waqf ? 'waqf-end' : undefined}>
      {isGlyph(mode) && page !== viewPage ? <span style={{ fontFamily: `'${pageFontFamily(page, mode)}'` }}>{text}</span> : text}
    </WordToken>
  );
}

/** Word-by-word column: the Arabic word on top, its English gloss beneath (none for ayah markers). */
function GlossedWord(props: ArabicWordProps): React.JSX.Element {
  const { word } = props;
  return (
    <span className="inline-flex flex-col items-center">
      <ArabicWord {...props} />
      {!word.e && (
        <span
          dir="ltr"
          lang="en"
          translate="yes"
          className="mt-1 max-w-[7.5rem] text-center font-sans text-xs leading-[1.35] tracking-normal text-balance text-foreground/60"
          data-gloss
        >
          {word.t.trim()}
        </span>
      )}
    </span>
  );
}

/**
 * The last word and the ayah marker stay together (a marker never wraps onto a line alone);
 * `tail` holds them, `body` the words before.
 */
function splitTail(words: Word[]): { body: Word[]; tail: Word[] } {
  const cut = words.length >= 2 && words[words.length - 1].e ? words.length - 2 : words.length;
  return { body: words.slice(0, cut), tail: words.slice(cut) };
}

function arabicFamily(mode: RenderMode, page: number): string {
  if (isGlyph(mode)) return `'${pageFontFamily(page, mode)}'`;
  return mode === 'indopak' ? 'IndoPak' : 'UthmanicHafs';
}

export interface VerseBlockProps {
  verse: FullVerse;
  page: number;
  wordPage: Map<WordKey, number>;
  mode: RenderMode;
  showTranslation: boolean;
  showWordByWord: boolean;
  divided: boolean;
}

/** One ayah: verse key (opens the ayah sheet), the Arabic, word-by-word glosses, translation. */
function VerseBlockImpl({ verse, page, wordPage, mode, showTranslation, showWordByWord, divided }: VerseBlockProps): React.JSX.Element {
  const openAyah = useUi((s) => s.openAyah);
  const { body, tail } = splitTail(verse.words);
  const glyph = isGlyph(mode);
  const arabicStyle: React.CSSProperties = {
    fontFamily: arabicFamily(mode, page),
    fontSize: ARABIC_SIZE,
    lineHeight: showWordByWord ? WBW_LINE_HEIGHT[mode] : LINE_HEIGHT[mode],
  };
  return (
    <article
      className={cn('py-9 sm:py-11', divided && 'border-t border-border')}
      data-verse-block={verse.k}
      aria-label={`Verse ${verse.k}`}
    >
      <div className="flex items-center sm:mb-1">
        <button
          type="button"
          onClick={() => openAyah(verse.k)}
          className="-ml-2 inline-flex h-10 min-w-10 items-center justify-center rounded-md px-2 text-[0.72rem] font-medium tracking-[0.08em] text-muted-foreground tabular-nums transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
          aria-label={`Verse ${verse.k}: meaning and words`}
          aria-haspopup="dialog"
          data-verse-key-button={verse.k}
        >
          {verse.k}
        </button>
      </div>

      {showWordByWord ? (
        <div dir="rtl" lang="ar" translate="no" className="flex flex-wrap items-start gap-x-[0.42em] gap-y-[0.7em]" style={arabicStyle}>
          {body.map((w) => (
            <GlossedWord key={w.k} word={w} page={wordPage.get(w.k) ?? page} viewPage={page} mode={mode} />
          ))}
          {tail.length > 0 && (
            <span className="inline-flex items-start gap-x-[0.42em]">
              {tail.map((w) => (
                <GlossedWord key={w.k} word={w} page={wordPage.get(w.k) ?? page} viewPage={page} mode={mode} />
              ))}
            </span>
          )}
        </div>
      ) : (
        <p dir="rtl" lang="ar" translate="no" className="text-start [&_.word-token]:leading-[1.55]" style={arabicStyle}>
          {body.map((w, i) => (
            <Fragment key={w.k}>
              {i > 0 && <WordGap glyph={glyph} />}
              <ArabicWord word={w} page={wordPage.get(w.k) ?? page} viewPage={page} mode={mode} />
            </Fragment>
          ))}
          {tail.length > 0 && (
            <>
              {body.length > 0 && <WordGap glyph={glyph} />}
              <span className="whitespace-nowrap">
                {tail.map((w, i) => (
                  <Fragment key={w.k}>
                    {i > 0 && <WordGap glyph={glyph} />}
                    <ArabicWord word={w} page={wordPage.get(w.k) ?? page} viewPage={page} mode={mode} />
                  </Fragment>
                ))}
              </span>
            </>
          )}
        </p>
      )}

      {showTranslation && (
        <p className="mt-3 max-w-[40rem] text-[0.95rem] leading-7 text-pretty text-foreground/75 sm:mt-4" data-translation>
          {verse.tr}
        </p>
      )}
    </article>
  );
}

export const VerseBlock = memo(VerseBlockImpl);
