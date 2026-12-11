'use client';

import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { GlassButton, ListGroup, NumberField, SearchField, SegmentedControl, Sheet, TextField, segmentPanelProps } from '@/components/system';
import { requestPersistence, startSession } from '@/lib/db/actions';
import { useActiveSession } from '@/lib/db/hooks';
import type { SessionRange } from '@/lib/db/schema';
import { JUZS, juzOfPage, PAGES, pagesOfJuz, SURAHS, TOTAL_PAGES } from '@/lib/quran/meta';
import { readerHref } from '@/lib/nav';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';
import { firstPageOfRange, saveFailed } from './session-utils';

type Kind = SessionRange['kind'];
const FORM_ID = 'start-session-form';
const HINT = 'Choose what you will recite. Tap any word you get wrong.';

/**
 * "Start recitation" with a scope (LAYOUT_PLAN §3.6, F103): a surah, a page range or a juz, plus an
 * optional label. Phones: a bottom sheet. From 768 px: a centred sheet, 480 wide. Start is pinned at
 * the bottom.
 */
export function StartSessionDialog(): React.JSX.Element {
  const open = useUi((s) => s.startSessionOpen);
  const setOpen = useUi((s) => s.setStartSessionOpen);
  const [busy, setBusy] = useState(false);
  const [valid, setValid] = useState(true);
  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Start recitation"
      description={HINT}
      desktop="centre"
      width={480}
      data={{ 'data-start-session-dialog': true }}
      // phones: a large detent that keeps its height when the tab changes
      className="max-md:min-h-[min(80dvh,44rem)]"
      footer={
        <GlassButton type="submit" form={FORM_ID} variant="filled" size="lg" className="w-full" disabled={!valid} loading={busy}>
          Start
        </GlassButton>
      }
    >
      {open && <StartSessionForm onDone={() => setOpen(false)} setBusy={setBusy} setValid={setValid} busy={busy} />}
    </Sheet>
  );
}

function parsePage(v: string): number | null {
  if (!/^\d{1,3}$/.test(v.trim())) return null;
  const n = Number(v);
  return n >= 1 && n <= TOTAL_PAGES ? n : null;
}

const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, '');

function StartSessionForm({
  onDone,
  busy,
  setBusy,
  setValid,
}: {
  onDone(): void;
  busy: boolean;
  setBusy(v: boolean): void;
  setValid(v: boolean): void;
}): React.JSX.Element {
  const router = useRouter();
  const active = useActiveSession();
  const idBase = useId().replace(/:/g, '');
  // defaults come from where the reader is (settings.lastPage), read once when the sheet opens
  const [initialPage] = useState(() => useSettings.getState().lastPage);
  const [kind, setKind] = useState<Kind>('surah');
  const [surah, setSurah] = useState(() => PAGES[initialPage - 1]?.surahs[0] ?? 1);
  const [query, setQuery] = useState('');
  const [from, setFrom] = useState(String(initialPage));
  const [to, setTo] = useState(String(initialPage));
  const [juz, setJuz] = useState(() => juzOfPage(initialPage));
  const [label, setLabel] = useState('');

  const fromN = parsePage(from);
  const toN = parsePage(to);
  const range: SessionRange | null = useMemo(() => {
    if (kind === 'surah') return { kind, surah };
    if (kind === 'juz') return { kind, juz };
    if (fromN === null || toN === null) return null;
    return { kind, from: Math.min(fromN, toN), to: Math.max(fromN, toN) };
  }, [kind, surah, juz, fromN, toN]);

  useLayoutEffect(() => {
    setValid(range !== null);
  }, [range, setValid]);

  const start = async () => {
    if (!range || busy) return;
    setBusy(true);
    try {
      await startSession({ range, label });
      void requestPersistence();
      onDone();
      router.push(readerHref({ page: firstPageOfRange(range) }));
    } catch (e) {
      saveFailed(e);
    } finally {
      setBusy(false);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return SURAHS;
    const nq = norm(q);
    return SURAHS.filter((s) => (/^\d+$/.test(q) ? String(s.id).startsWith(q) : norm(s.name).includes(nq) || norm(s.meaning).includes(nq) || s.nameAr.includes(q)));
  }, [query]);

  const selectedSurah = SURAHS[surah - 1];
  const juzPages = pagesOfJuz(juz);

  return (
    <form
      id={FORM_ID}
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void start();
      }}
    >
      <p className="-mt-1 px-1 text-center text-footnote text-label-secondary">{HINT}</p>

      <SegmentedControl
        aria-label="Recite"
        semantics="tabs"
        idBase={idBase}
        value={kind}
        onValueChange={setKind}
        options={[
          { value: 'surah', label: 'Surah' },
          { value: 'pages', label: 'Pages' },
          { value: 'juz', label: 'Juz' },
        ]}
      />

      <div {...segmentPanelProps(idBase, kind)} className="flex flex-col gap-2 outline-none">
        {kind === 'surah' && (
          <>
            <PickList
              label="Surahs"
              items={filtered.map((s) => ({
                id: s.id,
                title: s.name,
                lead: String(s.id),
                detail: `${s.verses} verses · ${s.page === s.endPage ? `page ${s.page}` : `pages ${s.page}–${s.endPage}`}`,
              }))}
              value={surah}
              onSelect={setSurah}
              empty="No surah found."
              header={
                <SearchField
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Search surah by name or number"
                  aria-label="Search surah by name or number"
                  aria-controls={`${idBase}-list`}
                  autoComplete="off"
                />
              }
              listId={`${idBase}-list`}
            />
            <p className="px-1 text-footnote text-label-secondary" aria-live="polite">
              {selectedSurah ? `${selectedSurah.name} · ${selectedSurah.verses} verses · pages ${selectedSurah.page}–${selectedSurah.endPage}` : ''}
            </p>
          </>
        )}

        {kind === 'pages' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                id="session-from"
                label="From page"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                aria-invalid={fromN === null}
              />
              <NumberField
                id="session-to"
                label="To page"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                aria-invalid={toN === null}
              />
            </div>
            <p className={cn('px-1 text-footnote', fromN === null || toN === null ? 'text-mistake-text' : 'text-label-secondary')} aria-live="polite">
              {fromN === null || toN === null ? `Pages are 1–${TOTAL_PAGES}.` : range?.kind === 'pages' ? `${range.to - range.from + 1} pages` : ''}
            </p>
          </>
        )}

        {kind === 'juz' && (
          <>
            <PickList
              label="Juz"
              items={JUZS.map((j) => ({ id: j.id, title: `Juz ${j.id}`, lead: '', detail: `from ${j.verse}` }))}
              value={juz}
              onSelect={setJuz}
              listId={`${idBase}-juz`}
            />
            <p className="px-1 text-footnote text-label-secondary" aria-live="polite">
              Pages {juzPages.from}–{juzPages.to}
            </p>
          </>
        )}
      </div>

      <TextField id="session-label" label="Label" optional value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Morning review" maxLength={80} />

      {active && <p className="px-1 text-footnote text-label-secondary">Your current session will be finished first. Its marks are kept.</p>}
    </form>
  );
}

interface PickItem {
  id: number;
  title: string;
  lead: string;
  detail: string;
}

/**
 * An inset grouped list that picks one row (role="listbox" / "option"). The header (the surah search)
 * sits on top of the list, not in a box of its own; Arrow keys there move the choice.
 */
function PickList({
  label,
  items,
  value,
  onSelect,
  header,
  empty,
  listId,
}: {
  label: string;
  items: PickItem[];
  value: number;
  onSelect(id: number): void;
  header?: React.ReactElement;
  empty?: string;
  listId: string;
}): React.JSX.Element {
  const list = useRef<HTMLDivElement>(null);
  // Keep the chosen row in view when the list opens or the choice moves by keyboard.
  useLayoutEffect(() => {
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [value]);

  const move = (delta: number) => {
    if (items.length === 0) return;
    const i = items.findIndex((it) => it.id === value);
    const next = i < 0 ? 0 : Math.min(items.length - 1, Math.max(0, i + delta));
    onSelect(items[next].id);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      move(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter' && header && (e.target as HTMLElement).tagName === 'INPUT') {
      // Enter in the search picks a row (the chosen one if it is still listed, else the first match);
      // it does not start the session with a row the search has hidden.
      e.preventDefault();
      if (items.length > 0 && !items.some((it) => it.id === value)) onSelect(items[0].id);
    }
  };

  return (
    <ListGroup className={items.some((it) => it.lead) ? '[--row-inset:3.25rem]' : undefined}>
      {header && (
        <div className="p-2" onKeyDown={onKeyDown}>
          {header}
        </div>
      )}
      <div
        ref={list}
        id={listId}
        role="listbox"
        aria-label={label}
        // Always a tab stop, so the scrolling list is reachable by keyboard on its own (axe
        // scrollable-region-focusable, VALIDATION 4.1); Arrow keys move the choice here as in the search.
        tabIndex={0}
        aria-activedescendant={items.some((it) => it.id === value) ? `${listId}-${value}` : undefined}
        onKeyDown={onKeyDown}
        className="focus-ring-inset max-h-[min(36dvh,17rem)] overflow-y-auto overscroll-contain outline-none"
      >
        {items.length === 0 && empty && <p className="px-4 py-6 text-center text-subhead text-label-secondary">{empty}</p>}
        {items.map((it, i) => {
          const selected = it.id === value;
          return (
            <div
              key={it.id}
              role="option"
              aria-selected={selected}
              id={`${listId}-${it.id}`}
              onClick={() => onSelect(it.id)}
              className={cn(
                'relative flex min-h-11 cursor-pointer items-center gap-3 px-4 transition-colors duration-[var(--dur-fast)] hover:bg-fill-quaternary active:bg-fill-tertiary',
                i > 0 && 'before:absolute before:top-0 before:right-0 before:left-[var(--row-inset)] before:h-px before:scale-y-50 before:bg-separator before:content-[""]',
              )}
            >
              {it.lead && <span className="w-6 shrink-0 text-right text-footnote text-label-secondary tabular-nums">{it.lead}</span>}
              <span className="flex min-w-0 flex-1 flex-col py-2">
                <span className="truncate text-body text-label">{it.title}</span>
                <span className="truncate text-footnote text-label-secondary tabular-nums">{it.detail}</span>
              </span>
              <Check className={cn('size-4 shrink-0 text-tint', !selected && 'invisible')} strokeWidth={2.8} aria-hidden />
            </div>
          );
        })}
      </div>
    </ListGroup>
  );
}
