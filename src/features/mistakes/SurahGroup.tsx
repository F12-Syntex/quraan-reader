'use client';

import { useEffect, useRef, useState } from 'react';
import { SurahName } from '@/components/quran/SurahName';
import type { WordStat } from '@/lib/db/derive';
import { SURAHS } from '@/lib/quran/meta';
import { useSurah } from '@/lib/quran/data';
import { MistakeRow } from './MistakeRow';

interface GroupProps {
  surah: number;
  rows: WordStat[];
  count: number;
  now: number;
  onSettled(surah: number): void;
}

/** Rows with the surah's text; mounted only once the group has been near the viewport. */
function LoadedRows({ surah, rows, now, onSettled }: Omit<GroupProps, 'count'>): React.JSX.Element {
  const { data, error, retry } = useSurah(surah);
  const status = data ? 'ready' : error ? 'error' : 'loading';
  useEffect(() => {
    if (status !== 'loading') onSettled(surah);
  }, [status, surah, onSettled]);
  return (
    <>
      <ul className="divide-y divide-border/60">
        {rows.map((r) => (
          <MistakeRow key={r.wordKey} stat={r} words={data?.verses[r.ayah - 1]?.w} status={status} now={now} />
        ))}
      </ul>
      {error && (
        <button type="button" onClick={retry} className="mt-2 h-10 px-2 text-xs text-muted-foreground underline underline-offset-4">
          Could not load the text of this surah. Retry
        </button>
      )}
    </>
  );
}

function PlaceholderRows({ rows, now }: { rows: WordStat[]; now: number }): React.JSX.Element {
  return (
    <ul className="divide-y divide-border/60">
      {rows.map((r) => (
        <MistakeRow key={r.wordKey} stat={r} words={undefined} status="loading" now={now} />
      ))}
    </ul>
  );
}

/** A surah's mistakes under a sticky header; its surah file loads only when the group nears the screen. */
export function SurahGroup({ surah, rows, count, now, onSettled }: GroupProps): React.JSX.Element {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const meta = SURAHS[surah - 1];

  useEffect(() => {
    const node = ref.current;
    if (!node || visible) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisible(true);
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [visible]);

  return (
    <section ref={ref} data-surah-group={surah} aria-label={`${meta?.name ?? `Surah ${surah}`}, ${count} mistakes`}>
      <header className="sticky top-[calc(3rem+env(safe-area-inset-top))] z-10 -mx-2 flex items-center justify-between gap-3 bg-background/95 px-2 py-2.5 backdrop-blur-sm">
        <span className="flex min-w-0 items-baseline gap-2.5">
          <span className="text-xs text-muted-foreground tabular-nums">{surah}</span>
          <span className="truncate text-sm font-medium">{meta?.name}</span>
          <SurahName id={surah} className="text-[1.35rem] text-foreground/75" />
        </span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums" data-group-count={count}>
          {count} {count === 1 ? 'mistake' : 'mistakes'}
        </span>
      </header>
      {visible ? <LoadedRows surah={surah} rows={rows} now={now} onSettled={onSettled} /> : <PlaceholderRows rows={rows} now={now} />}
    </section>
  );
}
