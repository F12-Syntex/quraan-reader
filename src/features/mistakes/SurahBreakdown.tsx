'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { SurahName } from '@/components/quran/SurahName';
import { GlassButton } from '@/components/system/GlassButton';
import { MeterBar } from '@/components/system/GroupedList';
import { SectionHeader } from '@/components/system/SectionHeader';
import { readerHref } from '@/lib/nav';
import { SURAHS } from '@/lib/quran/meta';
import type { SurahMeta } from '@/lib/quran/types';
import { cn } from '@/lib/utils';

const ROW =
  'focus-ring-inset flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left outline-none transition-colors duration-[var(--dur-fast)] hover:bg-fill-quaternary active:bg-fill-tertiary';

function Row({
  s,
  count,
  max,
  selected,
  meter,
  pane,
}: {
  s: SurahMeta;
  count: number;
  max: number;
  selected: boolean;
  meter: boolean;
  pane: boolean;
}): React.JSX.Element {
  // F011: a surah with mistakes opens its words; one without opens the reader on its first page.
  const href = count > 0 ? `/mistakes?surah=${s.id}` : readerHref({ page: s.page });
  return (
    <Link
      href={href}
      prefetch={false}
      scroll={count === 0}
      data-surah-row={s.id}
      data-count={count}
      aria-current={selected ? 'true' : undefined}
      // the 300 px desktop pane packs the fixed columns tighter so the name gets the room (GATE4 D3)
      className={cn(ROW, pane && 'gap-2', selected && 'bg-fill-tertiary hover:bg-fill-tertiary')}
    >
      <span className={cn('shrink-0 text-footnote text-label-secondary tabular-nums', pane ? 'w-6' : 'w-7')}>{s.id}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        {/* never cut: a name too long even for that ("Al-Mumtahanah") wraps (GATE4 D3) */}
        <span className="flex flex-col break-words">
          <span className="text-body text-label">{s.name}</span>
          {/* the English meaning in secondary text, as in the wireframe and the baseline, on its own
              line so a phrase ("The Cow") never breaks after the name; the 300 px desktop pane keeps
              the name alone (wireframe mistakes-1440) */}
          {!pane && <span className="text-footnote text-label-secondary">{s.meaning}</span>}
        </span>
        {meter && count > 0 && <MeterBar value={count} max={max} className="max-w-40" />}
      </span>
      <span className="grid h-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-paper px-1.5 shadow-[0_0_0_0.5px_var(--paper-edge)]">
        <SurahName id={s.id} className="text-[1.35rem] text-label" />
      </span>
      <span className={cn('w-9 shrink-0 text-right text-headline tabular-nums', count === 0 && 'font-normal text-label-tertiary')}>{count}</span>
      <ChevronRight className="size-4 shrink-0 text-label-tertiary" strokeWidth={2.6} aria-hidden />
    </Link>
  );
}

const DIVIDED =
  '[&>*+*]:relative [&>*+*]:before:absolute [&>*+*]:before:top-0 [&>*+*]:before:right-0 [&>*+*]:before:left-[3.75rem] [&>*+*]:before:h-px [&>*+*]:before:scale-y-50 [&>*+*]:before:bg-separator [&>*+*]:before:content-[""]';
// the pane's separators start at its (tighter) name column
const DIVIDED_PANE = '[&>*+*]:before:left-[3rem]';
const CARD = 'corner-continuous overflow-hidden rounded-[var(--radius-xl)] bg-surface shadow-[0_0_0_0.5px_var(--separator)]';

/**
 * Surahs sorted by mistake count; zero-count surahs collapse behind "Show all 114" (F227).
 * `card`: the "By surah" card under the map (phone, tablet). `pane`: the desktop left pane, with an
 * "All surahs" row on top; selecting a surah filters the word list in place (`?surah=N`, F008).
 */
export function SurahBreakdown({
  surahs,
  variant,
  selected = null,
  total = 0,
}: {
  surahs: number[];
  variant: 'card' | 'pane';
  selected?: number | null;
  total?: number;
}): React.JSX.Element {
  const [showAll, setShowAll] = useState(false);
  const { withMistakes, without, max } = useMemo(() => {
    const rows = SURAHS.map((s) => ({ s, count: surahs[s.id - 1] ?? 0 }));
    const withMistakes = rows.filter((r) => r.count > 0).sort((a, b) => b.count - a.count || a.s.id - b.s.id);
    const without = rows.filter((r) => r.count === 0);
    return { withMistakes, without, max: Math.max(1, ...withMistakes.map((r) => r.count)) };
  }, [surahs]);
  const pane = variant === 'pane';

  return (
    <section aria-labelledby={`surahs-${variant}`} data-surah-breakdown={variant}>
      {pane ? (
        <SectionHeader id="surahs-pane" className="px-1">
          Surahs
        </SectionHeader>
      ) : (
        <SectionHeader id="surahs-card" trailing={<span className="tabular-nums">{withMistakes.length} with mistakes</span>}>
          By surah
        </SectionHeader>
      )}
      <div className={cn(CARD, DIVIDED)}>
        {pane && (
          <Link
            href="/mistakes"
            prefetch={false}
            scroll={false}
            aria-current={selected === null ? 'true' : undefined}
            data-all-surahs
            className={cn(ROW, 'min-h-12', selected === null && 'bg-fill-tertiary hover:bg-fill-tertiary')}
          >
            <span className="flex-1 text-headline text-label">All surahs</span>
            <span className="text-headline text-label tabular-nums">{total}</span>
          </Link>
        )}
        {withMistakes.length === 0 && !pane && (
          <p className="px-4 py-3 text-subhead text-label-secondary">No mistakes marked in any surah yet.</p>
        )}
        <div data-surah-list className={cn(DIVIDED, pane && DIVIDED_PANE)}>
          {withMistakes.map((r) => (
            <Row key={r.s.id} s={r.s} count={r.count} max={max} selected={selected === r.s.id} meter={!pane} pane={pane} />
          ))}
          {showAll && without.map((r) => <Row key={r.s.id} s={r.s} count={0} max={max} selected={false} meter={false} pane={pane} />)}
        </div>
      </div>
      {without.length > 0 && (
        <GlassButton variant="plain" size="sm" className="mt-2 ml-1" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
          {showAll ? 'Hide surahs without mistakes' : 'Show all 114 surahs'}
        </GlassButton>
      )}
    </section>
  );
}
