'use client';

import { useEffect, useRef, useState } from 'react';
import { SurahName } from '@/components/quran/SurahName';
import { GlassButton } from '@/components/system/GlassButton';
import { ListGroup } from '@/components/system/GroupedList';
import type { WordStat } from '@/lib/db/derive';
import { SURAHS } from '@/lib/quran/meta';
import { useSurah } from '@/lib/quran/data';
import { cn } from '@/lib/utils';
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
      <ListGroup>
        {rows.map((r) => (
          <MistakeRow key={r.wordKey} stat={r} words={data?.verses[r.ayah - 1]?.w} status={status} now={now} />
        ))}
      </ListGroup>
      {error && (
        <GlassButton variant="plain" size="sm" onClick={retry} className="mt-1.5 ml-1">
          Could not load the text of this surah. Retry
        </GlassButton>
      )}
    </>
  );
}

function PlaceholderRows({ rows, now }: { rows: WordStat[]; now: number }): React.JSX.Element {
  return (
    <ListGroup>
      {rows.map((r) => (
        <MistakeRow key={r.wordKey} stat={r} words={undefined} status="loading" now={now} />
      ))}
    </ListGroup>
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

  // Stuck: the header has reached its sticky offset. Only then does it take an opaque canvas and a
  // hairline (at rest it sits on the ambient field like any other label).
  const sentinel = useRef<HTMLDivElement | null>(null);
  const header = useRef<HTMLElement | null>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const s = sentinel.current;
    const h = header.current;
    if (!s || !h) return;
    const top = parseFloat(getComputedStyle(h).top) || 0;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < (e.rootBounds?.top ?? 0) + top), {
      rootMargin: `-${Math.ceil(top)}px 0px 0px 0px`,
    });
    io.observe(s);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} data-surah-group={surah} aria-label={`${meta?.name ?? `Surah ${surah}`}, ${count} mistakes`}>
      {/* Sticky under the phone's compact bar (44 px) or the tablet/desktop band (64 px). Opaque
          canvas when stuck, not glass: the tab screens' glass budget is the bar, the tab bar and the
          mini pill. */}
      <div ref={sentinel} aria-hidden className="h-px" />
      <header
        ref={header}
        data-stuck={stuck ? 'true' : undefined}
        className={cn(
          'sticky top-[calc(2.75rem+env(safe-area-inset-top))] z-10 -mt-px flex min-h-11 items-center justify-between gap-3 px-4 transition-[background-color,box-shadow] duration-[var(--dur-fast)] md:top-[calc(4rem+env(safe-area-inset-top))]',
          stuck && 'bg-canvas shadow-[0_0.5px_0_var(--separator)]',
        )}
      >
        <h2 className="flex min-w-0 items-center gap-2">
          <span className="text-footnote text-label-secondary tabular-nums">{surah}</span>
          <span className="truncate text-headline text-label">{meta?.name}</span>
          <SurahName id={surah} className="text-[1.3rem] text-label-secondary" />
        </h2>
        <span className="shrink-0 text-subhead text-label-secondary tabular-nums" data-group-count={count}>
          {count} {count === 1 ? 'mistake' : 'mistakes'}
        </span>
      </header>
      {visible ? <LoadedRows surah={surah} rows={rows} now={now} onSettled={onSettled} /> : <PlaceholderRows rows={rows} now={now} />}
    </section>
  );
}
