'use client';

/*
 * Phase 3: the shared component library, each piece shown in the states the screens will use.
 * Gate 3, point 5: every specimen uses the app's real copy, controls and data shapes
 * (FEATURE_INVENTORY.md), never a feature the product does not have.
 */

import { useMemo, useRef, useState } from 'react';
import { addDays, format } from 'date-fns';
import { toast } from 'sonner';
import { ArrowDownToLine, ArrowUpFromLine, BookOpen, Eraser, Grid3x3, Minus, Rows3, ShieldCheck } from 'lucide-react';
import { ConfirmDialog } from '@/components/system/ConfirmDialog';
import { GlassCheckbox, GlassSlider, GlassSwitch } from '@/components/system/Controls';
import { NumberField, SearchField, TextField } from '@/components/system/Fields';
import { FilterCircle, FilterRow, FilterToken } from '@/components/system/FilterRow';
import { GlassButton } from '@/components/system/GlassButton';
import { ListButtonRow, ListGroup, ListRow, ListSection, RowIcon } from '@/components/system/GroupedList';
import { CalendarGrid, Legend, PageMapGrid, type Level, type MapCell } from '@/components/system/HeatmapShells';
import { BackCapsule, EditableTitle, LargeTitleHeader } from '@/components/system/LargeTitle';
import { Menu, MenuContent, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from '@/components/system/Menu';
import { GlassPalette, PaletteGroup, PaletteItem } from '@/components/system/Palette';
import { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverTrigger } from '@/components/system/Popover';
import { IconToggleGroup, TitleCapsule } from '@/components/system/ReaderChrome';
import { SegmentedControl, segmentPanelProps } from '@/components/system/SegmentedControl';
import { MiniPill } from '@/components/system/SessionPill';
import { Sheet } from '@/components/system/Sheet';
import { CountBadge, HeroStat, Kbd, StatTile } from '@/components/system/Stats';
import { EmptyState, ErrorState, LoadingState } from '@/components/system/States';
import { GlassToaster } from '@/components/system/Toaster';
import { ToggleCircle } from '@/components/system/ToggleCircle';
import { cn } from '@/lib/utils';
import { Card } from './sections';

function Caption({ children, className }: { children: React.ReactNode; className?: string }): React.JSX.Element {
  return <p className={cn('text-caption-1 text-label-secondary', className)}>{children}</p>;
}

/* A deterministic pseudo-random sequence, so the shells look the same on every render and shot. */
function seq(n: number, seed: number): number[] {
  let s = seed;
  return Array.from({ length: n }, () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  });
}

function Arabic({ children, className }: { children: React.ReactNode; className?: string }): React.JSX.Element {
  return (
    <span className={cn('font-uthmani leading-tight', className)} lang="ar" dir="rtl" translate="no">
      {children}
    </span>
  );
}

const LAYOUT_OPTIONS = [
  { value: 'mushaf', label: 'Mushaf layout', switchLabel: 'Switch to mushaf', icon: BookOpen },
  { value: 'verses', label: 'Verse by verse layout', switchLabel: 'Switch to verse by verse', icon: Rows3 },
] as const;

/* Real words of page 50 (public/data/page/50.json). */
const WORDS = [
  { key: '3:2:7', ar: 'ٱلْقَيُّومُ', gloss: 'the Sustainer of all that exists', count: 6 },
  { key: '3:3:5', ar: 'مُصَدِّقًا', gloss: 'confirming', count: 3 },
  { key: '3:4:6', ar: 'ٱلْفُرْقَانَ', gloss: 'the Criterion', count: 2 },
  { key: '3:3:10', ar: 'ٱلتَّوْرَىٰةَ', gloss: 'the Taurat', count: 1 },
];

/* ------------------------------------------------------------------ inventory */

const INVENTORY: [string, string, string, string][] = [
  ['TabBar (phone, desktop)', 'TabBar', '47128', 'Shell: every screen'],
  ['TitleCapsule, IconToggleGroup', 'ReaderChrome', '(own)', 'Reader top band (F022, F023)'],
  ['LargeTitleHeader, BackCapsule, EditableTitle', 'LargeTitle', '23562', 'Progress, Mistakes, Sessions, session detail (F206)'],
  ['SessionPill idle/live, MiniPill', 'SessionPill', '(own)', 'Reader row, tab screens'],
  ['StatusLine, StatusCapsule', 'StatusLine', '29941', 'Reader, under the page'],
  ['Sheet (phone, inspector, centre, anchored), SheetSurface', 'Sheet', '31360', 'Settings, ayah, start, summary, live marks'],
  ['GlassPopover', 'Popover', '32339', 'Word popover'],
  ['GlassPalette, PaletteGroup/Item', 'Palette', '2075', 'Jump palette'],
  ['SegmentedControl (radio or tabs)', 'SegmentedControl', '34762', 'Settings, start sheet tabs, Mistakes chips'],
  ['ToggleCircle + Tip', 'ToggleCircle, Tooltip', '207', 'Map toggle, icon circles'],
  ['ListSection, ListGroup, rows, RowIcon, MeterBar', 'GroupedList', '30553', 'Settings, Mistakes, Sessions'],
  ['HeroStat, StatTile, CountBadge, Kbd', 'Stats', '6579', 'Progress totals (F222), word rows'],
  ['CalendarGrid, PageMapGrid, Legend', 'HeatmapShells', '35054', 'Progress calendar, mistakes map'],
  ['FilterRow, FilterCircle, FilterToken, Chip', 'FilterRow', '43620', 'Mistakes filters'],
  ['Menu (radio, destructive)', 'Menu', '389', 'Sort and filter'],
  ['EmptyState, ErrorState, LoadingState, Skeleton', 'States', '27575 · 24972', 'Every list screen, reader errors'],
  ['GlassToaster', 'Toaster', '27363', 'Toasts off the reader'],
  ['ConfirmDialog (+ body control, pending)', 'ConfirmDialog', '702', 'Clear marks, delete session, import'],
  ['GlassButton (+ loading), Spinner', 'GlassButton', '(own)', 'Everywhere'],
  ['GlassSwitch, GlassSlider, GlassCheckbox', 'Controls', '34781 · 34777', 'Settings, delete dialog'],
  ['SearchField, TextField, NumberField', 'Fields', '16260', 'Start sheet'],
  ['AmbientField', 'AmbientField', '17835', 'Behind chrome only'],
];

export function InventorySection(): React.JSX.Element {
  return (
    <Card className="overflow-x-auto p-0 sm:p-0">
      <table className="w-full min-w-[640px] text-left text-footnote" data-inventory>
        <thead className="text-caption-1 text-label-secondary">
          <tr className="border-b-[0.5px] border-separator">
            <th className="px-4 py-2 font-semibold">Component</th>
            <th className="px-4 py-2 font-semibold">File (system/)</th>
            <th className="px-4 py-2 font-semibold">21st.dev source</th>
            <th className="px-4 py-2 font-semibold">Used on</th>
          </tr>
        </thead>
        <tbody>
          {INVENTORY.map(([c, f, s, u]) => (
            <tr key={c} className="border-b-[0.5px] border-separator last:border-0">
              <td className="px-4 py-2 text-label">{c}</td>
              <td className="px-4 py-2 font-mono text-caption-1 text-label-secondary">{f}</td>
              <td className="px-4 py-2 text-label-secondary tabular-nums">{s}</td>
              <td className="px-4 py-2 text-label-secondary">{u}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/* ------------------------------------------------------------------ reader top band */

export function ReaderBandSection(): React.JSX.Element {
  const [layout, setLayout] = useState<'mushaf' | 'verses'>('mushaf');
  return (
    <Card className="flex flex-col gap-4 bg-canvas">
      <div className="flex flex-wrap items-center justify-between gap-3" data-reader-band>
        <TitleCapsule surah={3} juz={3} page={50} showPage={layout === 'verses'} onOpen={() => {}} />
        <div className="flex items-center gap-2">
          <IconToggleGroup aria-label="Layout" options={LAYOUT_OPTIONS} value={layout} onValueChange={setLayout} />
          <GlassButton variant="glass" shape="circle" aria-label="Reading settings" className="glass-thick text-callout">
            Aa
          </GlassButton>
        </div>
      </div>
      <Caption>
        The title names the page only in verse by verse (the mushaf prints its folio). ⌘K shows from 1024 px. From 640 px the layout is two
        pressed-state buttons; on phones one circle names the switch. Try it: {layout === 'mushaf' ? 'Mushaf' : 'Verse by verse'}.
      </Caption>
    </Card>
  );
}

/* ------------------------------------------------------------------ header */

export function HeaderSection(): React.JSX.Element {
  const scroller = useRef<HTMLDivElement>(null);
  const pushed = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('Morning review');
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div>
        <div ref={scroller} data-header-demo className="relative h-[300px] overflow-y-auto rounded-[var(--radius-3xl)] bg-canvas shadow-raised">
          <LargeTitleHeader title="Progress" scrollRoot={scroller} />
          <div className="flex flex-col gap-3 px-4 pb-6">
            <HeroStat value="12" unit="days" label="Current streak" detail="Longest streak 21 days" />
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="h-14 rounded-[var(--radius-xl)] bg-surface" />
            ))}
          </div>
        </div>
        <Caption className="mt-2">Scroll the box: the 34 pt title condenses into the 44 pt bar, which takes glass and a hairline only once content is under it.</Caption>
      </div>
      <div>
        <div ref={pushed} className="relative h-[300px] overflow-y-auto rounded-[var(--radius-3xl)] bg-canvas shadow-raised">
          <LargeTitleHeader
            title={label || 'Session'}
            scrollRoot={pushed}
            leading={<BackCapsule href="/showcase" label="Sessions" />}
            titleSlot={<EditableTitle value={label} onCommit={setLabel} aria-label="Session label" data-session-label />}
          />
          <div className="px-4 pb-6">
            <ListGroup>
              <ListRow title="Duration" detail="12 min" />
              <ListRow title="Mistakes" detail="5" />
              <ListRow title="Pages" detail="50–52" />
              <ListRow title="Range" detail="Ali 'Imran" />
            </ListGroup>
          </div>
        </div>
        <Caption className="mt-2">Session detail: the label is the title, edited in place (Enter saves, Esc reverts, blank clears).</Caption>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ lists */

export function ListsSection(): React.JSX.Element {
  const [translation, setTranslation] = useState(true);
  const [wbw, setWbw] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [asking, setAsking] = useState(false);
  const busy = (set: (v: boolean) => void) => () => {
    set(true);
    setTimeout(() => set(false), 1800);
  };
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <ListSection header="Ali 'Imran">
        <ListGroup>
          {WORDS.map((w) => (
            <ListButtonRow
              key={w.key}
              leading={<CountBadge count={w.count} />}
              title={w.gloss}
              subtitle={w.key}
              trailing={<Arabic className="text-[1.35rem]">{w.ar}</Arabic>}
              data-mistake-row
            />
          ))}
        </ListGroup>
      </ListSection>
      <div className="flex flex-col gap-6">
        <ListSection header="Reading">
          <ListGroup>
            <ListRow
              title="Translation"
              subtitle="Saheeh International, in verse by verse"
              trailing={<GlassSwitch checked={translation} onCheckedChange={setTranslation} aria-label="Translation" />}
              data-setting="showTranslation"
            />
            <ListRow
              title="Word by word"
              subtitle="English meaning under each word"
              trailing={<GlassSwitch checked={wbw} onCheckedChange={setWbw} aria-label="Word by word" />}
              data-setting="showWordByWord"
            />
          </ListGroup>
        </ListSection>
        <ListSection header="Backup" footer="Storage is not persistent yet. The browser may clear it when space runs low.">
          <ListGroup>
            <ListButtonRow leading={<RowIcon><ArrowUpFromLine /></RowIcon>} title={exporting ? 'Exporting…' : 'Export backup'} loading={exporting} onClick={busy(setExporting)} />
            <ListButtonRow leading={<RowIcon><ArrowDownToLine /></RowIcon>} title="Import backup" chevron />
            <ListButtonRow leading={<RowIcon tone="tint"><ShieldCheck /></RowIcon>} title={asking ? 'Asking…' : 'Keep my data safe'} loading={asking} onClick={busy(setAsking)} />
          </ListGroup>
        </ListSection>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ inputs + busy */

function PagesRange({ from, to, setFrom, setTo }: { from: string; to: string; setFrom(v: string): void; setTo(v: string): void }): React.JSX.Element {
  const ok = (v: string) => /^\d+$/.test(v) && +v >= 1 && +v <= 604;
  const valid = ok(from) && ok(to);
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="From page" value={from} onChange={(e) => setFrom(e.target.value)} aria-invalid={!ok(from)} />
        <NumberField label="To page" value={to} onChange={(e) => setTo(e.target.value)} aria-invalid={!ok(to)} />
      </div>
      <p className="mt-2 text-footnote text-label-secondary" data-range-hint>
        {valid ? `${Math.abs(+to - +from) + 1} pages` : 'Pages are 1–604.'}
      </p>
    </>
  );
}

export function InputsSection(): React.JSX.Element {
  const [q, setQ] = useState('');
  const [size, setSize] = useState([1]);
  const [also, setAlso] = useState(true);
  const [from, setFrom] = useState('0');
  const [to, setTo] = useState('52');
  const valid = /^\d+$/.test(from) && +from >= 1 && +from <= 604 && /^\d+$/.test(to) && +to >= 1 && +to <= 604;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <h3 className="text-headline text-label">Start sheet fields</h3>
        <Caption className="mt-0.5">From page 0 is invalid: that field says so (aria-invalid), the hint names the range, Start is disabled (F103).</Caption>
        <div className="mt-4 flex flex-col gap-4" data-invalid-range-demo>
          <SearchField value={q} onValueChange={setQ} placeholder="Search surah by name or number" aria-label="Search surah by name or number" />
          <div>
            <PagesRange from={from} to={to} setFrom={setFrom} setTo={setTo} />
          </div>
          <TextField label="Label" optional placeholder="e.g. Morning review" maxLength={80} />
          <GlassButton variant="filled" size="lg" disabled={!valid}>
            Start
          </GlassButton>
        </div>
      </Card>
      <Card>
        <h3 className="text-headline text-label">Switches, slider, checkbox</h3>
        <div className="mt-4 flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <GlassSwitch checked aria-label="On" />
            <GlassSwitch checked={false} aria-label="Off" />
            <GlassSwitch checked disabled aria-label="Disabled on" />
            <GlassSwitch checked={false} disabled aria-label="Disabled off" />
          </div>
          <div data-setting="fontScale">
            <div className="mb-1 flex items-baseline justify-between">
              <span className="text-subhead text-label">Text size</span>
              <span className="text-subhead text-label-secondary tabular-nums">{Math.round(size[0] * 100)}%</span>
            </div>
            <GlassSlider value={size} onValueChange={setSize} min={0.8} max={1.6} step={0.05} aria-label="Text size" />
          </div>
          <GlassCheckbox label="Also delete its 5 mistakes" checked={also} onCheckedChange={(v) => setAlso(v === true)} />
        </div>
        <h3 className="mt-6 text-headline text-label">Busy</h3>
        <Caption className="mt-0.5">Idle, then busy at the same width: a spinner, aria-busy, taps ignored. Export backup, Import → Merge (one transaction, F203), Keep my data safe (F205).</Caption>
        <div className="mt-3 flex flex-col items-start gap-2" data-busy-matrix>
          {(
            [
              ['gray', 'Export backup'],
              ['filled', 'Merge'],
              ['tinted', 'Keep my data safe'],
            ] as const
          ).map(([variant, label]) => (
            <div key={label} className="flex flex-wrap gap-2">
              <GlassButton variant={variant} tabIndex={-1}>
                {label}
              </GlassButton>
              <GlassButton variant={variant} loading tabIndex={-1}>
                {label}
              </GlassButton>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ stats + calendar */

const DAY_LEVEL = ['No activity', 'Under 10 min', '10 to 25 min', '25 to 45 min', '45 min or more'] as const;

export function StatsSection(): React.JSX.Element {
  const weeks = 20;
  const levels = useMemo(() => {
    const r = seq(weeks * 7, 7);
    return r.map((v, i) => (i > weeks * 7 - 5 ? null : v < 0.3 ? 0 : (Math.min(4, Math.floor(v * 5)) as Level)));
  }, []);
  const months = [
    { col: 0, label: 'Jul' },
    { col: 1, label: 'Aug' },
    { col: 6, label: 'Sep' },
    { col: 10, label: 'Oct' },
    { col: 14, label: 'Nov' },
    { col: 19, label: 'Dec' },
  ];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr]">
      <Card className="flex flex-col gap-3">
        <HeroStat value="12" unit="days" label="Current streak" detail="Longest streak 21 days" data-stat="current" data-value="12" />
        <div className="grid grid-cols-3 gap-2">
          <StatTile label="Sessions" value="45" data-stat="sessions" data-value="45" />
          <StatTile label="Active days" value="38" data-stat="activeDays" data-value="38" />
          <StatTile label="Mistakes" value="214" href="/showcase" data-stat="mistakes" data-value="214" />
        </div>
      </Card>
      <Card className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-headline text-label">Recitation</h3>
          <span className="text-caption-1 text-label-secondary">27 Jul – 10 Dec</span>
        </div>
        <div className="overflow-x-auto">
          <CalendarGrid
            levels={levels}
            weeks={weeks}
            months={months}
            label="Last 20 weeks, 27 July to 10 December 2026. One square per day; use the arrow keys to move between days."
            cell={13}
            cellLabel={(i) => `${format(addDays(new Date(2026, 6, 27), i), 'EEE d MMM')} · ${DAY_LEVEL[levels[i] ?? 0]}`}
            cellData={(i) => ({ 'data-day': format(addDays(new Date(2026, 6, 27), i), 'yyyy-MM-dd') })}
          />
        </div>
        <Legend scale="ink" className="self-end" />
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ map + filter */

export function MapSection(): React.JSX.Element {
  const [map, setMap] = useState(true);
  const [sort, setSort] = useState('repeated');
  const [surah, setSurah] = useState<string | null>("Ali 'Imran");
  const [unit, setUnit] = useState<'pages' | 'juz' | 'surahs'>('pages');
  const rows = useMemo(() => {
    const r = seq(4 * 20, 3);
    return [1, 2, 3, 4].map((j, ji) => ({
      marker: `Juz ${j}`,
      cells: Array.from({ length: 20 }, (_, i): MapCell => {
        const v = r[ji * 20 + i];
        const level = (v < 0.45 ? 0 : Math.min(4, Math.floor((v - 0.45) * 8) + 1)) as Level;
        const page = (j - 1) * 20 + i + 2;
        const label = `Page ${page} · ${level === 0 ? 'No mistakes' : `level ${level}`}`;
        return { level, href: `/showcase?p=${page}`, label, tip: i === 0 ? `${label} · Juz ${j} begins` : label, data: { 'data-page-cell': String(page) } };
      }),
    }));
  }, []);
  return (
    <Card className="flex flex-col gap-4">
      <h3 className="text-headline text-label">Mistakes across the Quran</h3>
      <FilterRow tokens={surah ? <FilterToken label={surah} onRemove={() => setSurah(null)} /> : undefined}>
        <SegmentedControl
          aria-label="Heatmap unit"
          size="sm"
          className="h-11 min-w-0 flex-1"
          value={unit}
          onValueChange={setUnit}
          options={[
            { value: 'pages', label: 'Pages' },
            { value: 'juz', label: 'Juz' },
            { value: 'surahs', label: 'Surahs' },
          ]}
        />
        <Menu>
          <MenuTrigger asChild>
            <FilterCircle active={surah ? 1 : 0} />
          </MenuTrigger>
          <MenuContent>
            <MenuLabel>Sort</MenuLabel>
            <MenuRadioGroup value={sort} onValueChange={setSort}>
              <MenuRadioItem value="repeated">Most repeated</MenuRadioItem>
              <MenuRadioItem value="recent">Most recent</MenuRadioItem>
            </MenuRadioGroup>
            <MenuSeparator />
            <MenuLabel>Surah</MenuLabel>
            <MenuRadioGroup value={surah ?? 'all'} onValueChange={(v) => setSurah(v === 'all' ? null : v)}>
              <MenuRadioItem value="all">All surahs</MenuRadioItem>
              <MenuRadioItem value="Al-Baqarah">Al-Baqarah</MenuRadioItem>
              <MenuRadioItem value="Ali 'Imran">Ali &apos;Imran</MenuRadioItem>
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
        <ToggleCircle icon={Grid3x3} label="Map" pressed={map} onPressedChange={setMap} />
      </FilterRow>
      <PageMapGrid rows={rows} columns={20} label="Mistakes on each page. Use the arrow keys to move between pages." />
      <div className="flex items-center justify-between">
        <Caption>Each cell is a link to its page. The colours are the page overlay&apos;s mistake levels.</Caption>
        <Legend scale="mistake" low="Fewer" high="More" />
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ overlays */

type SheetKey = null | 'ayah' | 'start' | 'summary' | 'settings' | 'marks';

function StartSheet({ open, onOpenChange }: { open: boolean; onOpenChange(o: boolean): void }): React.JSX.Element {
  const [tab, setTab] = useState<'surah' | 'pages' | 'juz'>('surah');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('50');
  const [to, setTo] = useState('52');
  const [juz, setJuz] = useState('3');
  const ok = (v: string) => /^\d+$/.test(v) && +v >= 1 && +v <= 604;
  const valid = tab !== 'pages' || (ok(from) && ok(to));
  const id = 'start-tabs';
  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="Start recitation"
      description="Choose what you will recite. Tap any word you get wrong."
      desktop="centre"
      width={480}
      data={{ 'data-start-session-dialog': true }}
      footer={
        <GlassButton variant="filled" size="lg" className="w-full" disabled={!valid} onClick={() => onOpenChange(false)}>
          Start
        </GlassButton>
      }
    >
      <p className="mb-3 text-footnote text-label-secondary">Choose what you will recite. Tap any word you get wrong.</p>
      <SegmentedControl
        aria-label="Recite"
        semantics="tabs"
        idBase={id}
        value={tab}
        onValueChange={setTab}
        options={[
          { value: 'surah', label: 'Surah' },
          { value: 'pages', label: 'Pages' },
          { value: 'juz', label: 'Juz' },
        ]}
      />
      <div className="mt-4" {...segmentPanelProps(id, tab)}>
        {tab === 'surah' && (
          <>
            <SearchField value={q} onValueChange={setQ} placeholder="Search surah by name or number" aria-label="Search surah by name or number" shape="field" />
            <ListGroup className="mt-3">
              {[
                ['1', 'Al-Fatihah', '7 verses · page 1'],
                ['3', "Ali 'Imran", '200 verses · pages 50–76'],
                ['36', 'Ya-Sin', '83 verses · pages 440–445'],
              ].map(([n, name, d]) => (
                <ListButtonRow key={n} title={`${n}. ${name}`} subtitle={d} />
              ))}
            </ListGroup>
          </>
        )}
        {tab === 'pages' && <PagesRange from={from} to={to} setFrom={setFrom} setTo={setTo} />}
        {tab === 'juz' && (
          <label className="flex flex-col gap-1.5">
            <span className="text-footnote font-semibold text-label-secondary">Juz</span>
            <select
              value={juz}
              onChange={(e) => setJuz(e.target.value)}
              className="focus-ring h-11 rounded-[var(--radius-md)] bg-fill-tertiary px-3 text-body text-label outline-none"
            >
              <option value="1">Juz 1 · from 1:1</option>
              <option value="2">Juz 2 · from 2:142</option>
              <option value="3">Juz 3 · from 2:253</option>
            </select>
            <span className="text-footnote text-label-secondary">{juz === '3' ? 'Pages 42–61' : juz === '2' ? 'Pages 22–41' : 'Pages 1–21'}</span>
          </label>
        )}
      </div>
      <div className="mt-4">
        <TextField label="Label" optional placeholder="e.g. Morning review" maxLength={80} />
      </div>
    </Sheet>
  );
}

export function OverlaysSection(): React.JSX.Element {
  const [sheet, setSheet] = useState<SheetKey>(null);
  const [confirm, setConfirm] = useState<null | 'delete' | 'import' | 'clear'>(null);
  const [also, setAlso] = useState(false);
  const [pending, setPending] = useState(false);
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState('');
  const [script, setScript] = useState<'uthmani' | 'tajweed' | 'indopak'>('uthmani');
  const [layout, setLayout] = useState<'mushaf' | 'verses'>('mushaf');
  const [overlay, setOverlay] = useState<'off' | 'subtle' | 'full'>('full');
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [size, setSize] = useState([1]);
  const close = (o: boolean) => !o && setSheet(null);
  const closeConfirm = (o: boolean) => {
    if (!o && !pending) setConfirm(null);
  };
  const work = (e: React.MouseEvent) => {
    e.preventDefault();
    setPending(true);
    setTimeout(() => {
      setPending(false);
      setConfirm(null);
    }, 1400);
  };

  const surahs = [
    ['1', 'Al-Fatihah', 'الفاتحة'],
    ['2', 'Al-Baqarah', 'البقرة'],
    ['3', "Ali 'Imran", 'آل عمران'],
    ['36', 'Ya-Sin', 'يس'],
  ].filter(([n, name]) => !query || name.toLowerCase().includes(query.toLowerCase()) || n === query.trim());

  return (
    <div className="flex flex-col gap-4">
      <GlassToaster id="showcase" />
      <Card>
        <h3 className="text-headline text-label">Open the real thing</h3>
        <Caption className="mt-0.5">
          Each button opens the shared component. Phones get the bottom sheet; from 768 px settings and the ayah sheet are an inspector at the
          right, start and summary are centred, and the live marks card sits above the pill, non-modal.
        </Caption>
        <div className="mt-4 flex flex-wrap gap-2" data-overlay-triggers>
          <GlassPopover>
            <GlassPopoverTrigger asChild>
              <button data-open="word" className="press focus-ring rounded-[var(--radius-md)] bg-paper px-3 py-1 text-ink outline-none">
                <Arabic className="text-[1.5rem]">ٱلْقَيُّومُ</Arabic>
              </button>
            </GlassPopoverTrigger>
            <GlassPopoverContent side="top" data-word-popover>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-caption-1 text-label-secondary tabular-nums">3:2:7</p>
                  <p className="mt-0.5 text-subhead text-label">the Sustainer of all that exists</p>
                </div>
                <Arabic className="shrink-0 text-[1.6rem] text-label">ٱلْقَيُّومُ</Arabic>
              </div>
              <p className="mt-1 text-footnote text-label-secondary">
                <span className="font-semibold text-mistake-text">6 mistakes</span> · last 2 days ago
              </p>
              <GlassPopoverClose asChild>
                <GlassButton variant="filled" className="mt-3 w-full" onClick={() => toast('Marked', { toasterId: 'showcase', action: { label: 'Undo', onClick: () => {} } })}>
                  Mark mistake
                </GlassButton>
              </GlassPopoverClose>
              <div className="mt-1 flex items-center justify-between gap-1">
                <GlassPopoverClose asChild>
                  <GlassButton variant="plain" size="sm" className="px-2" onClick={() => setSheet('ayah')}>
                    <BookOpen /> Meaning of verse
                  </GlassButton>
                </GlassPopoverClose>
                <GlassPopoverClose asChild>
                  <GlassButton variant="plain" size="sm" className="px-2 text-label-secondary hover:text-mistake-text" onClick={() => setConfirm('clear')}>
                    <Eraser /> Clear marks
                  </GlassButton>
                </GlassPopoverClose>
              </div>
            </GlassPopoverContent>
          </GlassPopover>
          <GlassButton data-open="ayah" onClick={() => setSheet('ayah')}>Ayah sheet</GlassButton>
          <GlassButton data-open="start" onClick={() => setSheet('start')}>Start recitation</GlassButton>
          <GlassButton data-open="summary" onClick={() => setSheet('summary')}>Session finished</GlassButton>
          <GlassButton data-open="settings" onClick={() => setSheet('settings')}>Reading settings</GlassButton>
          <GlassButton data-open="marks" onClick={() => setSheet('marks')}>Live marks</GlassButton>
          <GlassButton data-open="palette" onClick={() => setPalette(true)}>
            Jump to <Kbd>⌘K</Kbd>
          </GlassButton>
          <GlassButton data-open="delete" variant="destructive" onClick={() => setConfirm('delete')}>Delete session</GlassButton>
          <GlassButton data-open="import" onClick={() => setConfirm('import')}>Import backup</GlassButton>
          <GlassButton data-open="toast" onClick={() => toast('Backup downloaded', { toasterId: 'showcase' })}>Toast</GlassButton>
        </div>
      </Card>

      <Sheet
        open={sheet === 'ayah'}
        onOpenChange={close}
        title="Ali 'Imran 3:2"
        subtitle="Family of Imran · Juz 3 · Page 50"
        desktop="inspector"
        snapPoints={[0.55, 1]}
        data={{ 'data-ayah-sheet': true }}
        footer={
          <div className="grid grid-cols-2 gap-2">
            <GlassButton variant="filled" onClick={() => setSheet(null)}>Go to verse</GlassButton>
            <GlassButton variant="gray">Copy translation</GlassButton>
          </div>
        }
      >
        <Arabic className="block text-[1.6rem] leading-[2] text-label">ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ</Arabic>
        <p className="mt-2 text-subhead text-label">Allāh - there is no deity except Him, the Ever-Living, the Self-Sustaining.</p>
        <p className="mt-1 text-caption-2 tracking-[0.12em] text-label-secondary uppercase">Saheeh International</p>
      </Sheet>

      <StartSheet open={sheet === 'start'} onOpenChange={close} />

      <Sheet
        open={sheet === 'summary'}
        onOpenChange={close}
        title="Session finished"
        subtitle="Ali 'Imran · 10 Dec, 09:12"
        desktop="centre"
        width={420}
        footer={
          <div className="grid grid-cols-2 gap-2">
            <GlassButton variant="gray" size="lg" onClick={() => setSheet(null)}>View session</GlassButton>
            <GlassButton variant="filled" size="lg" onClick={() => setSheet(null)}>Done</GlassButton>
          </div>
        }
      >
        <div className="grid grid-cols-3 gap-2">
          <StatTile label="Duration" value="12 min" />
          <StatTile label="Mistakes" value={<span className="text-mistake-text">5</span>} />
          <StatTile label="Pages" value="50–52" />
        </div>
      </Sheet>

      <Sheet
        open={sheet === 'settings'}
        onOpenChange={close}
        title="Reading settings"
        description="Changes apply as you make them."
        desktop="inspector"
        snapPoints={[0.6, 1]}
        data={{ 'data-settings-sheet': true }}
      >
        <div className="flex flex-col gap-4">
          <SettingBlock title="Script" id="script">
            <SegmentedControl aria-label="Script" value={script} onValueChange={setScript} options={[{ value: 'uthmani', label: 'Uthmani' }, { value: 'tajweed', label: 'Tajweed' }, { value: 'indopak', label: 'IndoPak' }]} />
          </SettingBlock>
          <SettingBlock title="Layout" id="layout">
            <SegmentedControl aria-label="Layout" value={layout} onValueChange={setLayout} options={[{ value: 'mushaf', label: 'Mushaf' }, { value: 'verses', label: 'Verse by verse' }]} />
          </SettingBlock>
          <SettingBlock title="Text size" id="fontScale">
            <GlassSlider value={size} onValueChange={setSize} min={0.8} max={1.6} step={0.05} aria-label="Text size" />
          </SettingBlock>
          <SettingBlock title="Past mistakes" id="mistakeOverlay">
            <SegmentedControl aria-label="Past mistakes" value={overlay} onValueChange={setOverlay} options={[{ value: 'off', label: 'Off' }, { value: 'subtle', label: 'Subtle' }, { value: 'full', label: 'Full' }]} />
            <p className="mt-1.5 text-footnote text-label-secondary">Words you have missed before are tinted; repeated and recent ones more strongly.</p>
          </SettingBlock>
          <SettingBlock title="Theme" id="theme">
            <SegmentedControl aria-label="Theme" value={theme} onValueChange={setTheme} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'System' }]} />
          </SettingBlock>
        </div>
      </Sheet>

      <Sheet
        open={sheet === 'marks'}
        onOpenChange={close}
        title="Marked in this session"
        subtitle="5 marks · 4 words · 12:34"
        desktop="anchored"
        snapPoints={[0.62, 1]}
        data={{ 'data-live-panel': true }}
        action={
          <GlassButton variant="gray" size="sm" onClick={() => setSheet(null)}>
            Finish
          </GlassButton>
        }
      >
        <ListGroup>
          {[
            ['3:3:1', 2, 'نَزَّلَ'],
            ['3:4:6', 1, 'ٱلْفُرْقَانَ'],
            ['3:7:9', 1, 'مُّحْكَمَٰتٌ'],
            ['3:2:7', 1, 'ٱلْقَيُّومُ'],
          ].map(([k, n, ar]) => (
            <ListRow
              key={k as string}
              title={<span className="text-subhead text-label-secondary tabular-nums">{(k as string).split(':').slice(0, 2).join(':')}</span>}
              leading={<span className="w-7 text-footnote font-semibold text-mistake-text tabular-nums">×{n}</span>}
              trailing={
                <span className="flex items-center gap-3">
                  <Arabic className="text-[1.35rem] text-label">{ar}</Arabic>
                  <button
                    type="button"
                    aria-label={`Remove one mark from ${k}`}
                    data-remove-mark
                    className="press focus-ring grid size-9 place-items-center rounded-full bg-fill-tertiary text-label outline-none hover:bg-fill-secondary"
                  >
                    <Minus className="size-4" aria-hidden />
                  </button>
                </span>
              }
            />
          ))}
        </ListGroup>
        <p className="mt-2 px-1 text-footnote text-label-secondary">Tap a row to go to the word. − removes one mark.</p>
      </Sheet>

      <ConfirmDialog
        open={confirm === 'clear'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Clear this word’s marks?"
        message="This deletes all 6 recorded mistakes on 3:2:7, from every session. You can undo this right after."
        cancelLabel="Keep"
        confirmLabel="Clear marks"
        destructive
        onConfirm={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={closeConfirm}
        title="Delete this session?"
        message="The session is removed from your history. Its 5 mistakes are kept and still count towards your progress, unless you choose to delete them too."
        body={<GlassCheckbox label="Also delete its 5 mistakes" checked={also} onCheckedChange={(v) => setAlso(v === true)} disabled={pending} data-delete-mistakes-box />}
        confirmLabel={also ? 'Delete session and 5 mistakes' : 'Delete session'}
        destructive
        pending={pending}
        confirmData={{ 'data-confirm-delete': true }}
        onConfirm={work}
      />
      <ConfirmDialog
        open={confirm === 'import'}
        onOpenChange={closeConfirm}
        title="Merge 3 sessions and 12 mistakes?"
        message="Nothing will be deleted. Entries already on this device are kept exactly as they are; only new ones are added from hifz-backup-2026-12-01.json."
        confirmLabel="Merge"
        pending={pending}
        data={{ 'data-import-confirm': true }}
        confirmData={{ 'data-import-merge': true }}
        onConfirm={work}
      />

      <GlassPalette open={palette} onOpenChange={setPalette} query={query} onQueryChange={setQuery}>
        <PaletteGroup heading="Actions">
          <PaletteItem value="action-start" onSelect={() => setPalette(false)} title="Start recitation" hint="Choose a surah, pages or juz" />
          <PaletteItem value="action-theme" onSelect={() => setPalette(false)} title="Toggle theme" hint="Light / dark" />
          <PaletteItem value="action-layout" onSelect={() => setPalette(false)} title="Switch layout" hint="Mushaf / verse by verse" />
        </PaletteGroup>
        <PaletteGroup heading="Surahs">
          {surahs.map(([n, name, ar]) => (
            <PaletteItem
              key={n}
              value={`surah-${n}`}
              onSelect={() => setPalette(false)}
              icon={<span className="text-caption-1 font-semibold tabular-nums">{n}</span>}
              title={name}
              hint={<Arabic className="text-[1.1rem]">{ar}</Arabic>}
            />
          ))}
        </PaletteGroup>
      </GlassPalette>
    </div>
  );
}

function SettingBlock({ title, id, children }: { title: string; id: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <section data-setting={id} aria-label={title}>
      <h3 className="mb-1.5 px-1 text-footnote font-semibold text-label-secondary">{title}</h3>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ states */

export function StatesSection(): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card>
        <EmptyState data-empty message="No mistakes yet. Start a recitation from the reader and tap a word you got wrong." />
      </Card>
      <Card>
        <ErrorState message="This page could not be loaded. Check your connection." action={<GlassButton variant="gray" size="sm">Try again</GlassButton>} />
      </Card>
      <Card>
        <LoadingState label="Loading" lines={4} />
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ mini pill */

export function MiniPillDemo(): React.JSX.Element {
  return (
    <div className="mt-4 flex flex-col gap-2 sm:max-w-[366px]">
      <Caption>Mini pill: a live session on a tab screen. One tap returns to the reader. Thick glass by default.</Caption>
      <MiniPill elapsed={754} count={5} href="/showcase" />
      <MiniPill elapsed={754} count={5} href="/showcase" wide />
    </div>
  );
}
