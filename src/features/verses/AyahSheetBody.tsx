'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, CornerDownLeft } from 'lucide-react';
import { toast } from 'sonner';
import { SurahName } from '@/components/quran/SurahName';
import { GlassButton } from '@/components/system';
import { useWordStats } from '@/lib/db/hooks';
import { retryPageFont, usePageFont } from '@/lib/fonts/page-fonts';
import { readerHref } from '@/lib/nav';
import { usePage } from '@/lib/quran/data';
import { pageOfVerse, parseVerseKey, TOTAL_PAGES } from '@/lib/quran/meta';
import type { VerseKey, Word } from '@/lib/quran/types';
import { SectionHeader } from '@/components/system/SectionHeader';
import { cn } from '@/lib/utils';
import { VerseError } from './VerseError';
import { uthmanicText } from './verse-words';

/** The verse's words and translation, from its page (and the next one if it continues there). */
function useAyah(k: VerseKey) {
  const page = pageOfVerse(k);
  const cur = usePage(page);
  const part = cur.data?.verses.find((v) => v.k === k);
  const continues = part?.more === 1 && page < TOTAL_PAGES;
  const next = usePage(continues ? page + 1 : page);
  const font = usePageFont(page, 'tajweed-css'); // Uthmanic Hafs + surah names

  const words = useMemo<Word[] | null>(() => {
    if (!cur.data || !part) return null;
    const own = cur.data.words.slice(part.from, part.to);
    if (!continues) return own;
    const tail = next.data?.verses.find((v) => v.k === k);
    if (!next.data || !tail) return null;
    return [...own, ...next.data.words.slice(tail.from, tail.to)];
  }, [cur.data, part, continues, next.data, k]);

  const error = cur.error ?? (continues ? next.error : undefined) ?? (cur.data && !part ? new Error(`Verse ${k} not found`) : undefined);
  const retry = () => {
    cur.retry();
    next.retry();
    retryPageFont(page, 'tajweed-css');
  };
  return { page, words, tr: part?.tr ?? '', error, fontError: font === 'error', fontReady: font === 'ready', retry };
}

/** Skeleton lines in the shape of what loads (F093). */
function Bars({ rows, align = 'end' }: { rows: number[]; align?: 'start' | 'end' }): React.JSX.Element {
  return (
    <div className={cn('flex flex-col gap-3', align === 'end' ? 'items-end' : 'items-start')} aria-hidden="true" data-skeleton="true">
      {rows.map((w, i) => (
        <span key={i} className="skeleton block h-3.5 rounded-full" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

/** A grouped-list header (the app-wide `group` level: footnote, secondary, sentence case). */
function SectionLabel({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <SectionHeader level="group">{children}</SectionHeader>;
}

/**
 * The ayah sheet's body (LAYOUT_PLAN §3.4): the surah glyph, the Arabic, the Saheeh translation
 * with its source, then "Word by word" as an inset grouped list (a real table, one row per word:
 * gloss, mistake count, Arabic). Loading and error states render inside the body.
 */
export function AyahSheetBody({ verseKey }: { verseKey: VerseKey }): React.JSX.Element {
  const stats = useWordStats();
  const { surah } = parseVerseKey(verseKey);
  const { words, tr, error, fontError, fontReady, retry } = useAyah(verseKey);
  const glossWords = words?.filter((w) => !w.e) ?? [];

  if (error || fontError) return <VerseError onRetry={retry} className="py-10" />;

  return (
    <div className="flex flex-col gap-6 px-1 pt-1 pb-2" data-ayah={verseKey}>
      <section className="flex flex-col gap-3">
        <SurahName id={surah} className="self-center text-[2rem] text-label-secondary" />
        {words && fontReady ? (
          <p dir="rtl" lang="ar" translate="no" className="font-uthmani text-[1.7rem] leading-[2.1] text-label" data-ayah-arabic>
            {words.map((w, i) => (i === 0 ? '' : w.e ? ' ' : ' ') + uthmanicText(w)).join('')}
          </p>
        ) : (
          <Bars rows={[94, 70]} />
        )}
        <div>
          {tr ? (
            <blockquote className="text-body text-pretty text-label" data-ayah-translation>
              {tr}
            </blockquote>
          ) : (
            <Bars rows={[100, 80, 60]} align="start" />
          )}
          <p className="mt-1.5 text-caption-2 font-semibold tracking-[0.12em] text-label-secondary uppercase">Saheeh International</p>
        </div>
      </section>

      <section>
        <SectionLabel>Word by word</SectionLabel>
        {words && fontReady ? (
          <div className="corner-continuous overflow-hidden rounded-[var(--radius-xl)] bg-surface shadow-[0_0_0_0.5px_var(--separator)]">
            <table className="w-full border-collapse" data-ayah-words>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Meaning</th>
                  <th scope="col">Mistakes</th>
                  <th scope="col">Word</th>
                </tr>
              </thead>
              <tbody>
                {glossWords.map((w, i) => {
                  const count = stats?.get(w.k)?.count ?? 0;
                  const level = count >= 5 ? 4 : count >= 3 ? 3 : count === 2 ? 2 : 1;
                  return (
                    <tr key={w.k} className={cn('relative', i > 0 && 'shadow-[inset_0_0.5px_0_var(--separator)]')}>
                      <td className="py-2 pl-4 pr-2 align-middle text-subhead leading-snug text-label">{w.t.trim()}</td>
                      <td className="w-px py-2 pr-2 text-right align-middle whitespace-nowrap">
                        {count > 0 ? (
                          <span
                            className={cn(
                              'inline-flex h-6 min-w-9 items-center justify-center rounded-full px-2 text-footnote font-semibold text-label tabular-nums',
                              level === 1 && 'bg-mistake-1',
                              level === 2 && 'bg-mistake-2',
                              level === 3 && 'bg-mistake-3',
                              level === 4 && 'bg-mistake-4',
                            )}
                            title={`Marked ${count} ${count === 1 ? 'time' : 'times'}`}
                          >
                            {count}×
                          </span>
                        ) : (
                          <span className="sr-only">none</span>
                        )}
                      </td>
                      <td
                        dir="rtl"
                        lang="ar"
                        translate="no"
                        className="w-px py-1 pr-4 text-right align-middle font-uthmani text-[1.45rem] leading-[1.9] whitespace-nowrap text-label"
                      >
                        {uthmanicText(w)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-[var(--radius-xl)] bg-surface p-4">
            <Bars rows={[100, 100, 100, 100]} />
          </div>
        )}
      </section>
    </div>
  );
}

/** The pinned footer (F094): Go to verse (the primary) and Copy translation. */
export function AyahSheetFooter({ verseKey, onDone }: { verseKey: VerseKey; onDone(): void }): React.JSX.Element {
  const router = useRouter();
  const { tr } = useAyah(verseKey);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${tr}\n(Saheeh International, Quran ${verseKey})`);
      toast('Translation copied');
    } catch {
      toast('Could not copy. Select the text to copy it.');
    }
  };
  const goToVerse = () => {
    router.push(readerHref({ verse: verseKey }));
    onDone();
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      <GlassButton variant="filled" onClick={goToVerse}>
        <CornerDownLeft aria-hidden />
        Go to verse
      </GlassButton>
      <GlassButton variant="gray" onClick={copy} disabled={!tr}>
        <Copy aria-hidden />
        Copy translation
      </GlassButton>
    </div>
  );
}
