'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, CornerDownLeft } from 'lucide-react';
import { toast } from 'sonner';
import { ReaderError } from '@/components/quran/ReaderError';
import { SurahName } from '@/components/quran/SurahName';
import { Button } from '@/components/ui/button';
import { useWordStats } from '@/lib/db/hooks';
import { retryPageFont, usePageFont } from '@/lib/fonts/page-fonts';
import { readerHref } from '@/lib/nav';
import { usePage } from '@/lib/quran/data';
import { juzOfPage, pageOfVerse, parseVerseKey, SURAHS, TOTAL_PAGES } from '@/lib/quran/meta';
import type { VerseKey, Word } from '@/lib/quran/types';
import { cn } from '@/lib/utils';
import { uthmanicText } from './verse-words';

type TitleLike = React.ComponentType<{ className?: string; children?: React.ReactNode }>;

export interface AyahSheetBodyProps {
  verseKey: VerseKey;
  Title: TitleLike;
  Description: TitleLike;
  onDone(): void;
  /** Leave room for the sheet's own close button (desktop). */
  closeInset?: boolean;
}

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

function SectionLabel({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <h3 className="mb-3 text-[0.68rem] font-medium tracking-[0.16em] text-muted-foreground uppercase">{children}</h3>;
}

function Bars({ rows }: { rows: number[] }): React.JSX.Element {
  return (
    <div className="flex flex-col items-end gap-3" aria-hidden="true">
      {rows.map((w, i) => (
        <div key={i} className="h-3.5 rounded-full bg-foreground/[0.06] motion-safe:animate-pulse" style={{ width: `${w}%` }} />
      ))}
    </div>
  );
}

export function AyahSheetBody({ verseKey, Title, Description, onDone, closeInset }: AyahSheetBodyProps): React.JSX.Element {
  const router = useRouter();
  const stats = useWordStats();
  const { surah } = parseVerseKey(verseKey);
  const meta = SURAHS[surah - 1];
  const { page, words, tr, error, fontError, fontReady, retry } = useAyah(verseKey);
  const glossWords = words?.filter((w) => !w.e) ?? [];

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
    <div className="flex min-h-0 flex-1 flex-col" data-ayah={verseKey}>
      <header className={cn('flex items-center gap-4 border-b border-border px-6 pt-5 pb-4 md:pt-6', closeInset && 'pr-14')}>
        <div className="min-w-0 flex-1">
          <Title className="flex items-baseline gap-2 text-base font-medium text-foreground">
            <span className="truncate">{meta.name}</span>
            <span className="text-sm font-normal text-muted-foreground tabular-nums">{verseKey}</span>
          </Title>
          <Description className="mt-0.5 text-xs text-muted-foreground">
            {meta.meaning} · Juz {juzOfPage(page)} · Page {page}
          </Description>
        </div>
        <SurahName id={surah} className="shrink-0 text-[2.1rem] text-foreground/80" />
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-8">
        {error || fontError ? (
          <ReaderError onRetry={retry} />
        ) : (
          <>
            {words && fontReady ? (
              <p dir="rtl" lang="ar" translate="no" className="font-uthmani text-[1.7rem] leading-[2.15] text-foreground" data-ayah-arabic>
                {words.map((w, i) => (i === 0 ? '' : w.e ? '\u00a0' : ' ') + uthmanicText(w)).join('')}
              </p>
            ) : (
              <Bars rows={[94, 70]} />
            )}

            <section className="mt-6">
              {tr ? (
                <blockquote className="text-[0.98rem] leading-7 text-pretty text-foreground/85" data-ayah-translation>
                  {tr}
                </blockquote>
              ) : (
                <Bars rows={[100, 80, 60]} />
              )}
              <p className="mt-2 text-[0.68rem] tracking-[0.12em] text-muted-foreground uppercase">Saheeh International</p>
            </section>

            <section className="mt-9">
              <SectionLabel>Word by word</SectionLabel>
              {words && fontReady ? (
                <table className="w-full border-collapse text-sm" data-ayah-words>
                  <thead className="sr-only">
                    <tr>
                      <th scope="col">Meaning</th>
                      <th scope="col">Mistakes</th>
                      <th scope="col">Word</th>
                    </tr>
                  </thead>
                  <tbody>
                    {glossWords.map((w) => {
                      const count = stats?.get(w.k)?.count ?? 0;
                      return (
                        <tr key={w.k} className="border-t border-border/70 first:border-t-0">
                          <td className="py-2 pr-3 align-middle leading-snug text-foreground/85">{w.t.trim()}</td>
                          <td className="w-px py-2 pr-3 text-right align-middle whitespace-nowrap">
                            {count > 0 && (
                              <span
                                className="inline-flex h-5 items-center rounded-full bg-mistake/12 px-1.5 text-[0.68rem] font-medium text-mistake tabular-nums"
                                title={`Marked ${count} ${count === 1 ? 'time' : 'times'}`}
                              >
                                {count}×
                              </span>
                            )}
                            <span className="sr-only">{count === 0 ? 'none' : ''}</span>
                          </td>
                          <td
                            dir="rtl"
                            lang="ar"
                            translate="no"
                            className="w-px py-1.5 text-right align-middle font-uthmani text-[1.45rem] leading-[1.9] whitespace-nowrap text-foreground"
                          >
                            {uthmanicText(w)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <Bars rows={[100, 100, 100, 100]} />
              )}
            </section>
          </>
        )}
      </div>

      <footer className="flex items-center gap-2 border-t border-border px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button onClick={goToVerse} className="h-10 flex-1 sm:flex-none sm:px-4">
          <CornerDownLeft />
          Go to verse
        </Button>
        <Button variant="ghost" onClick={copy} className="h-10 flex-1 text-muted-foreground sm:flex-none sm:px-4" disabled={!tr}>
          <Copy />
          Copy translation
        </Button>
      </footer>
    </div>
  );
}
