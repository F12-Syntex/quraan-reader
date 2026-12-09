import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { isVerseKey, pageOfVerse, TOTAL_PAGES } from '@/lib/quran/meta';
import type { VerseKey } from '@/lib/quran/types';
import { useSettings } from '@/lib/store/settings';

export type ReaderTarget = { page: number } | { verse: VerseKey; word?: number };

function clampPage(p: number): number {
  return Math.min(TOTAL_PAGES, Math.max(1, Math.trunc(p) || 1));
}

/** "/?p=50" | "/?v=2:255" | "/?v=2:255&w=3" (built by hand so ':' is not percent-encoded). */
export function readerHref(t: ReaderTarget): string {
  if ('page' in t) return `/?p=${clampPage(t.page)}`;
  const w = t.word !== undefined && Number.isInteger(t.word) && t.word >= 1 ? `&w=${t.word}` : '';
  return `/?v=${t.verse}${w}`;
}

export interface ReaderLocation {
  page: number;                                             // resolved: ?p, else pageOfVerse(?v), else settings.lastPage
  focus: { verseKey: VerseKey; word?: number } | null;      // from ?v/&w
  goToPage(p: number): void;                                // clamps 1..604, router.replace(readerHref, {scroll:false}), saves lastPage, scrolls to the top
  next(): void;
  prev(): void;
}

function parseIntParam(v: string | null): number | null {
  if (v === null || !/^\d+$/.test(v)) return null;
  return Number(v);
}

/** Must be called under <Suspense> (uses useSearchParams in a static export). */
export function useReaderLocation(): ReaderLocation {
  const params = useSearchParams();
  const router = useRouter();
  const lastPage = useSettings((s) => s.lastPage);
  const setSetting = useSettings((s) => s.set);

  const pParam = parseIntParam(params.get('p'));
  const vParam = params.get('v');
  const wParam = parseIntParam(params.get('w'));
  const verse = vParam !== null && isVerseKey(vParam) ? vParam : null;

  const page = pParam !== null ? clampPage(pParam) : verse ? pageOfVerse(verse) : clampPage(lastPage);
  const focusWord = wParam !== null && wParam >= 1 ? wParam : undefined;
  const focus = useMemo(
    () => (verse ? (focusWord !== undefined ? { verseKey: verse, word: focusWord } : { verseKey: verse }) : null),
    [verse, focusWord],
  );

  useEffect(() => {
    if (useSettings.getState().lastPage !== page) setSetting('lastPage', page);
  }, [page, setSetting]);

  // Target of a navigation not yet reflected in the URL, so quick repeated next/prev calls
  // (key repeat, double tap) step from the pending page instead of the stale rendered one.
  const pending = useRef<number | null>(null);
  useEffect(() => {
    pending.current = null;
  }, [page]);

  const goToPage = useCallback(
    (p: number) => {
      const target = clampPage(p);
      pending.current = target;
      setSetting('lastPage', target);
      router.replace(readerHref({ page: target }), { scroll: false });
      // A page turn starts at the top of the new page. (Only here: `?v=&w=` jumps keep their own
      // focus scroll, and a reload or Back keeps the browser's restored position.)
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    },
    [router, setSetting],
  );
  const next = useCallback(() => goToPage((pending.current ?? page) + 1), [goToPage, page]);
  const prev = useCallback(() => goToPage((pending.current ?? page) - 1), [goToPage, page]);

  return useMemo(() => ({ page, focus, goToPage, next, prev }), [page, focus, goToPage, next, prev]);
}
