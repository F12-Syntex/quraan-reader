'use client';

/* Phase 3: the shared component library, each piece shown in the states the screens will use. */

import { useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BookOpen,
  CalendarDays,
  Flame,
  Grid3x3,
  Hash,
  Moon,
  Settings,
  Trash2,
  Type,
} from 'lucide-react';
import { AdaptiveSheet } from '@/components/system/AdaptiveSheet';
import { ConfirmDialog } from '@/components/system/ConfirmDialog';
import { GlassSlider, GlassSwitch } from '@/components/system/Controls';
import { NumberField, SearchField, TextField } from '@/components/system/Fields';
import { Chip, FilterCircle, FilterRow, FilterToken } from '@/components/system/FilterRow';
import { GlassButton } from '@/components/system/GlassButton';
import { ListButtonRow, ListGroup, ListLinkRow, ListRow, ListSection, MeterBar, RowIcon } from '@/components/system/GroupedList';
import { CalendarGrid, Legend, PageMapGrid, type Level, type MapCell } from '@/components/system/HeatmapShells';
import { BackCapsule, LargeTitleHeader } from '@/components/system/LargeTitle';
import { Menu, MenuContent, MenuItem, MenuLabel, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from '@/components/system/Menu';
import { GlassPalette, PaletteGroup, PaletteItem } from '@/components/system/Palette';
import { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverTrigger } from '@/components/system/Popover';
import { SegmentedControl } from '@/components/system/SegmentedControl';
import { MiniPill } from '@/components/system/SessionPill';
import { ActivityRing, CountBadge, HeroStat, Kbd, StatTile } from '@/components/system/Stats';
import { EmptyState, ErrorState, LoadingState } from '@/components/system/States';
import { GlassToaster } from '@/components/system/Toaster';
import { Tip } from '@/components/system/Tooltip';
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

/* ------------------------------------------------------------------ inventory */

const INVENTORY: [string, string, string, string][] = [
  ['TabBar (phone, desktop)', 'TabBar', '47128 · 47161', 'Shell: every screen'],
  ['LargeTitleHeader, BackCapsule', 'LargeTitle', '23562', 'Progress, Mistakes, pushed views'],
  ['SessionPill idle/live, MiniPill', 'SessionPill', '(own)', 'Reader row, tab screens'],
  ['StatusLine, StatusCapsule', 'StatusLine', '29941', 'Reader under the page'],
  ['GlassSheet, SheetSurface', 'GlassSheet', '31360', 'Summary, ayah sheet'],
  ['AdaptiveSheet (phone, inspector, centre)', 'AdaptiveSheet', '31360', 'Settings, start, summary'],
  ['GlassPopover', 'Popover', '32339', 'Word popover'],
  ['GlassPalette, PaletteGroup/Item', 'Palette', '2075', 'Jump palette'],
  ['SegmentedControl', 'SegmentedControl', '34762', 'Settings, Mistakes, Progress'],
  ['ToggleCircle + Tip', 'ToggleCircle, Tooltip', '207', 'Map toggle, icon circles'],
  ['ListSection, ListGroup, rows, RowIcon, MeterBar', 'GroupedList', '30553', 'Progress, Mistakes, Settings'],
  ['HeroStat, StatTile, CountBadge, Kbd', 'Stats', '6579', 'Progress, word rows'],
  ['ActivityRing', 'Stats', '3223', 'Progress hero'],
  ['CalendarGrid, PageMapGrid, Legend', 'HeatmapShells', '35054', 'Progress calendar, Mistakes map'],
  ['FilterRow, FilterCircle, FilterToken, Chip', 'FilterRow', '43620', 'Mistakes, palette chips'],
  ['Menu (radio, destructive)', 'Menu', '389', 'Sort & filter, row actions'],
  ['EmptyState, ErrorState, LoadingState, Skeleton', 'States', '27575 · 24972', 'Every list screen'],
  ['GlassToaster', 'Toaster', '27363', 'Toasts off the reader'],
  ['ConfirmDialog', 'ConfirmDialog', '702', 'Import, delete, clear'],
  ['GlassButton', 'GlassButton', '(own)', 'Everywhere'],
  ['GlassSwitch, GlassSlider', 'Controls', '34781 · 34777', 'Settings'],
  ['SearchField, TextField, NumberField', 'Fields', '16260', 'Mistakes search, start sheet'],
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

/* ------------------------------------------------------------------ header */

export function HeaderSection(): React.JSX.Element {
  const scroller = useRef<HTMLDivElement>(null);
  const pushed = useRef<HTMLDivElement>(null);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div>
        <div ref={scroller} data-header-demo className="relative h-[300px] overflow-y-auto rounded-[var(--radius-3xl)] bg-canvas shadow-raised">
          <LargeTitleHeader
            title="Progress"
            subtitle="Wednesday 10 December"
            scrollRoot={scroller}
            actions={
              <Tip label="Settings">
                <GlassButton variant="glass" shape="circle" size="sm" aria-label="Settings">
                  <Settings />
                </GlassButton>
              </Tip>
            }
          />
          <div className="flex flex-col gap-4 px-4 pb-6">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="h-14 rounded-[var(--radius-xl)] bg-surface" />
            ))}
          </div>
        </div>
        <Caption className="mt-2">Scroll the box: the 34 pt title condenses into the 44 pt bar, and the bar takes regular glass with a hairline only once content is under it.</Caption>
      </div>
      <div>
        <div ref={pushed} className="relative h-[300px] overflow-y-auto rounded-[var(--radius-3xl)] bg-canvas shadow-raised">
          <LargeTitleHeader title="Juz 3" subtitle="Pages 42–61" scrollRoot={pushed} leading={<BackCapsule href="/showcase" label="Progress" />} />
          <div className="px-4 pb-6">
            <ListGroup>
              {[42, 43, 44, 45, 46, 47, 48].map((p, i) => (
                <ListLinkRow key={p} href="/showcase" title={`Page ${p}`} detail={`${[0, 2, 6, 1, 0, 3, 1][i]} mistakes`} />
              ))}
            </ListGroup>
          </div>
        </div>
        <Caption className="mt-2">A pushed view: the back capsule is a real link, so browser history works.</Caption>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ lists */

export function ListsSection(): React.JSX.Element {
  const [daily, setDaily] = useState(true);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <ListSection header="Words to review" trailing={<button className="text-subhead text-tint">See all</button>} footer="Ordered by how often the word was marked in the last 30 days.">
          <ListGroup>
            <ListLinkRow
              href="/showcase"
              leading={<CountBadge count={6} />}
              title={<span className="font-uthmani text-[1.35rem] leading-tight" lang="ar" dir="rtl">ٱلْقَيُّومُ</span>}
              subtitle="Ali ʿImran 3:2 · page 50"
            />
            <ListLinkRow
              href="/showcase"
              leading={<CountBadge count={3} />}
              title={<span className="font-uthmani text-[1.35rem] leading-tight" lang="ar" dir="rtl">مُصَدِّقًا</span>}
              subtitle="Ali ʿImran 3:3 · page 50"
            />
            <ListLinkRow
              href="/showcase"
              leading={<CountBadge count={1} />}
              title={<span className="font-uthmani text-[1.35rem] leading-tight" lang="ar" dir="rtl">ٱلْفُرْقَانَ</span>}
              subtitle="Ali ʿImran 3:4 · page 50"
            />
          </ListGroup>
        </ListSection>
        <ListSection header="Weakest juz">
          <ListGroup>
            {[
              ['Juz 3', 41],
              ['Juz 2', 27],
              ['Juz 30', 9],
            ].map(([j, n]) => (
              <ListLinkRow key={j} href="/showcase" title={j} trailing={<MeterBar value={n as number} max={41} className="w-24" />} detail={String(n)} />
            ))}
          </ListGroup>
        </ListSection>
      </div>
      <div className="flex flex-col gap-6">
        <ListSection header="Reading">
          <ListGroup>
            <ListRow leading={<RowIcon tone="tint"><Moon /></RowIcon>} title="Daily reminder" trailing={<GlassSwitch checked={daily} onCheckedChange={setDaily} aria-label="Daily reminder" />} />
            <ListLinkRow href="/showcase" leading={<RowIcon><Type /></RowIcon>} title="Script" detail="Uthmani" />
            <ListLinkRow href="/showcase" leading={<RowIcon><BookOpen /></RowIcon>} title="Layout" detail="Mushaf" />
          </ListGroup>
        </ListSection>
        <ListSection header="Data" footer="Everything stays on this device. Export to keep a copy.">
          <ListGroup>
            <ListButtonRow leading={<RowIcon><ArrowUpFromLine /></RowIcon>} title="Export backup" onClick={() => toast('Backup saved', { toasterId: 'showcase' })} />
            <ListButtonRow leading={<RowIcon><ArrowDownToLine /></RowIcon>} title="Import backup" chevron />
            <ListButtonRow leading={<RowIcon tone="mistake"><Trash2 /></RowIcon>} title="Delete all data" destructive />
          </ListGroup>
        </ListSection>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ inputs */

export function InputsSection(): React.JSX.Element {
  const [q, setQ] = useState('القيوم');
  const [size, setSize] = useState([28]);
  const [on, setOn] = useState(false);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <h3 className="text-headline text-label">Fields</h3>
        <div className="mt-4 flex flex-col gap-4">
          <SearchField value={q} onValueChange={setQ} placeholder="Search words" aria-label="Search words" />
          <SearchField value="" onValueChange={() => {}} placeholder="Search (field shape)" aria-label="Search, field shape" shape="field" />
          <TextField label="Session note" placeholder="Optional" optional hint="Shown in the summary." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="From page" defaultValue={50} min={1} max={604} />
            <TextField label="To page" defaultValue="700" error="Pages run from 1 to 604." aria-invalid />
          </div>
        </div>
      </Card>
      <Card>
        <h3 className="text-headline text-label">Switches and slider</h3>
        <div className="mt-4 flex flex-col gap-5">
          <div className="flex items-center gap-4">
            <GlassSwitch checked={on} onCheckedChange={setOn} aria-label="Example switch" />
            <GlassSwitch checked aria-label="On" />
            <GlassSwitch checked={false} aria-label="Off" />
            <GlassSwitch checked disabled aria-label="Disabled on" />
            <GlassSwitch checked={false} disabled aria-label="Disabled off" />
          </div>
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-subhead text-label">Arabic size</span>
              <span className="text-subhead text-label-secondary tabular-nums">{size[0]} pt</span>
            </div>
            <GlassSlider value={size} onValueChange={setSize} min={20} max={44} step={1} aria-label="Arabic size" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Chip pressed>Surah</Chip>
            <Chip>Page</Chip>
            <Chip>Juz</Chip>
            <Chip>2:255</Chip>
            <span className="ml-auto flex items-center gap-1 text-caption-1 text-label-secondary">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ stats + calendar */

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
      <Card className="flex flex-col gap-4">
        <HeroStat
          value="38"
          unit="min"
          label="Recited today"
          detail="Goal 45 min · 12-day streak"
          ring={
            <ActivityRing value={38} max={45} size={88} stroke={10} label="38 of 45 minutes">
              <Flame className="size-5 text-tint" aria-hidden />
            </ActivityRing>
          }
        />
        <div className="grid grid-cols-3 gap-2">
          <StatTile label="Pages" value="214" href="/showcase" />
          <StatTile label="Sessions" value="61" />
          <StatTile label="Mistakes" value="1.8" unit="/page" />
        </div>
      </Card>
      <Card className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-headline text-label">Recitation calendar</h3>
          <span className="text-caption-1 text-label-secondary">27 Jul – 10 Dec</span>
        </div>
        <div className="overflow-x-auto">
          <CalendarGrid levels={levels} weeks={weeks} months={months} label="Last 20 weeks, 27 July to 10 December 2026" cell={13} />
        </div>
        <Legend scale="ink" className="self-end" />
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ map + filter */

export function MapSection(): React.JSX.Element {
  const [map, setMap] = useState(true);
  const [sort, setSort] = useState('count');
  const [range, setRange] = useState<string[]>(['Last 30 days']);
  const [unit, setUnit] = useState<'pages' | 'juz' | 'surahs'>('pages');
  const rows = useMemo(() => {
    const r = seq(4 * 20, 3);
    return [1, 2, 3, 4].map((j, ji) => ({
      marker: `Juz ${j}`,
      cells: Array.from({ length: 20 }, (_, i): MapCell => {
        const v = r[ji * 20 + i];
        const level = (v < 0.45 ? 0 : Math.min(4, Math.floor((v - 0.45) * 8) + 1)) as Level;
        const page = (j - 1) * 20 + i + 2;
        return { level, href: `/showcase?p=${page}`, label: `Page ${page}, level ${level}` };
      }),
    }));
  }, []);
  return (
    <Card className="flex flex-col gap-4">
      <FilterRow
        tokens={range.map((t) => (
          <FilterToken key={t} label={t} onRemove={() => setRange((x) => x.filter((y) => y !== t))} />
        ))}
      >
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
            <FilterCircle active={range.length} />
          </MenuTrigger>
          <MenuContent>
            <MenuLabel>Sort by</MenuLabel>
            <MenuRadioGroup value={sort} onValueChange={setSort}>
              <MenuRadioItem value="count">Most mistakes</MenuRadioItem>
              <MenuRadioItem value="recent">Most recent</MenuRadioItem>
              <MenuRadioItem value="order">Mushaf order</MenuRadioItem>
            </MenuRadioGroup>
            <MenuSeparator />
            <MenuItem onSelect={() => setRange(['Last 30 days'])}>
              <CalendarDays /> Last 30 days
            </MenuItem>
            <MenuItem destructive onSelect={() => setRange([])}>
              <Trash2 /> Clear filters
            </MenuItem>
          </MenuContent>
        </Menu>
        <ToggleCircle icon={Grid3x3} label="Map" pressed={map} onPressedChange={setMap} />
      </FilterRow>
      <PageMapGrid rows={rows} columns={20} />
      <div className="flex items-center justify-between">
        <Caption>Each cell is a link to its page. The colours are the page overlay&apos;s mistake levels.</Caption>
        <Legend scale="mistake" low="Fewer" high="More" />
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ overlays */

export function OverlaysSection(): React.JSX.Element {
  const [sheet, setSheet] = useState<null | 'ayah' | 'start' | 'summary' | 'settings'>(null);
  const [confirm, setConfirm] = useState<null | 'delete' | 'import'>(null);
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'page' | 'surah' | 'free'>('page');
  const [daily, setDaily] = useState(true);
  const close = (o: boolean) => !o && setSheet(null);

  const surahs = [
    ['al-fatihah', 'Al-Fatihah', '1', 'الفاتحة'],
    ['al-baqarah', 'Al-Baqarah', '2', 'البقرة'],
    ['ali-imran', 'Ali ʿImran', '3', 'آل عمران'],
    ['an-nisa', 'An-Nisaʾ', '4', 'النساء'],
  ].filter(([, n]) => !query || n.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="flex flex-col gap-4">
      <GlassToaster id="showcase" />
      <Card>
        <h3 className="text-headline text-label">Open the real thing</h3>
        <Caption className="mt-0.5">Each button opens the shared component. On phones sheets come from the bottom; from 768 px settings is an inspector at the right and the rest are centred.</Caption>
        <div className="mt-4 flex flex-wrap gap-2" data-overlay-triggers>
          <GlassPopover>
            <GlassPopoverTrigger asChild>
              <button data-open="word" className="press focus-ring rounded-[var(--radius-md)] bg-paper px-3 py-1 font-uthmani text-[1.5rem] text-ink outline-none" lang="ar" dir="rtl">
                ٱلْقَيُّومُ
              </button>
            </GlassPopoverTrigger>
            <GlassPopoverContent side="top">
              <div className="flex items-center justify-between gap-3">
                <span className="font-uthmani text-[1.6rem] leading-tight text-label" lang="ar" dir="rtl">ٱلْقَيُّومُ</span>
                <CountBadge count={6} />
              </div>
              <p className="mt-1 text-footnote text-label-secondary">Ali ʿImran 3:2 · page 50 · last marked 2 days ago</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <GlassButton variant="tinted" size="sm">Mark again</GlassButton>
                <GlassPopoverClose asChild>
                  <GlassButton variant="gray" size="sm" onClick={() => setSheet('ayah')}>Ayah…</GlassButton>
                </GlassPopoverClose>
              </div>
            </GlassPopoverContent>
          </GlassPopover>
          <GlassButton data-open="ayah" onClick={() => setSheet('ayah')}>Ayah sheet</GlassButton>
          <GlassButton data-open="start" onClick={() => setSheet('start')}>Start session</GlassButton>
          <GlassButton data-open="summary" onClick={() => setSheet('summary')}>Summary</GlassButton>
          <GlassButton data-open="settings" onClick={() => setSheet('settings')}>Settings inspector</GlassButton>
          <GlassButton data-open="palette" onClick={() => setPalette(true)}>
            Palette <Kbd>⌘K</Kbd>
          </GlassButton>
          <GlassButton data-open="delete" variant="destructive" onClick={() => setConfirm('delete')}>Delete session…</GlassButton>
          <GlassButton data-open="import" onClick={() => setConfirm('import')}>Import backup…</GlassButton>
          <GlassButton data-open="toast" onClick={() => toast('3 mistakes cleared', { toasterId: 'showcase', action: { label: 'Undo', onClick: () => {} } })}>
            Toast
          </GlassButton>
        </div>
      </Card>

      <AdaptiveSheet open={sheet === 'ayah'} onOpenChange={close} title="Ali ʿImran 3:2" wide="centre" snapPoints={[0.5, 1]}>
        <p className="font-uthmani text-[1.6rem] leading-[2] text-label" lang="ar" dir="rtl">
          ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ
        </p>
        <p className="mt-2 text-subhead text-label-secondary">Allah, there is no deity except Him, the Ever-Living, the Sustainer of existence.</p>
        <ListGroup className="mt-4">
          <ListButtonRow title="Mark the whole ayah" leading={<RowIcon tone="mistake"><Hash /></RowIcon>} />
          <ListButtonRow title="Clear marks on this ayah" destructive />
        </ListGroup>
      </AdaptiveSheet>

      <AdaptiveSheet
        open={sheet === 'start'}
        onOpenChange={close}
        title="Start recitation"
        wide="centre"
        width={440}
        footer={
          <GlassButton variant="filled" size="lg" className="w-full" onClick={() => setSheet(null)}>
            Start
          </GlassButton>
        }
      >
        <SegmentedControl
          aria-label="Scope"
          value={scope}
          onValueChange={setScope}
          options={[
            { value: 'page', label: 'This page' },
            { value: 'surah', label: 'Surah' },
            { value: 'free', label: 'Free' },
          ]}
        />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <NumberField label="From page" defaultValue={50} />
          <NumberField label="To page" defaultValue={52} />
        </div>
      </AdaptiveSheet>

      <AdaptiveSheet
        open={sheet === 'summary'}
        onOpenChange={close}
        title="Session summary"
        wide="centre"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <GlassButton variant="gray" size="lg" onClick={() => setSheet(null)}>Discard</GlassButton>
            <GlassButton variant="filled" size="lg" onClick={() => setSheet(null)}>Save</GlassButton>
          </div>
        }
      >
        <HeroStat value="12:34" label="Ali ʿImran · pages 50–52" detail="5 mistakes · 2 new words" />
        <ListGroup className="mt-4">
          <ListRow title="Pages" detail="3" />
          <ListRow title="Mistakes" detail="5" />
          <ListRow title="Words marked again" detail="2" />
        </ListGroup>
      </AdaptiveSheet>

      <AdaptiveSheet open={sheet === 'settings'} onOpenChange={close} title="Settings" wide="inspector">
        <ListSection header="Page">
          <ListGroup>
            <ListRow title="Script" trailing={<span className="text-body text-label-secondary">Uthmani</span>} />
            <ListRow title="Daily reminder" trailing={<GlassSwitch checked={daily} onCheckedChange={setDaily} aria-label="Daily reminder" />} />
          </ListGroup>
        </ListSection>
        <div className="mt-4">
          <span className="text-subhead text-label">Arabic size</span>
          <GlassSlider className="mt-2" defaultValue={[28]} min={20} max={44} step={1} aria-label="Arabic size" />
        </div>
      </AdaptiveSheet>

      <ConfirmDialog
        open={confirm === 'delete'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Delete this session?"
        message="Its 5 mistakes stay on the page. This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'import'}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Import backup?"
        message="hifz-backup-2026-12-01.json has 61 sessions and 214 marks. They will be merged with what is here."
        confirmLabel="Import"
        onConfirm={() => setConfirm(null)}
      />

      <GlassPalette
        open={palette}
        onOpenChange={setPalette}
        query={query}
        onQueryChange={setQuery}
        chips={
          <>
            <Chip>Surah</Chip>
            <Chip>2:255</Chip>
            <Chip>p 50</Chip>
            <Chip>j 30</Chip>
          </>
        }
      >
        <PaletteGroup heading="Surahs">
          {surahs.map(([id, name, n, ar]) => (
            <PaletteItem
              key={id}
              value={id}
              onSelect={() => setPalette(false)}
              icon={<span className="text-caption-1 font-semibold tabular-nums">{n}</span>}
              title={name}
              hint={<span className="font-uthmani text-[1.1rem]" lang="ar" dir="rtl">{ar}</span>}
            />
          ))}
        </PaletteGroup>
        <PaletteGroup heading="Go to">
          <PaletteItem value="progress" onSelect={() => setPalette(false)} icon={<CalendarDays />} title="Progress" />
          <PaletteItem value="map" onSelect={() => setPalette(false)} icon={<Grid3x3 />} title="Mistakes map" />
        </PaletteGroup>
      </GlassPalette>
    </div>
  );
}

/* ------------------------------------------------------------------ states */

export function StatesSection(): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card>
        <EmptyState
          icon={<BookOpen />}
          title="No mistakes yet"
          message="Tap a word while you recite to mark it. Marked words collect here."
          action={<GlassButton variant="tinted" size="sm">Start recitation</GlassButton>}
        />
      </Card>
      <Card>
        <ErrorState
          title="Couldn't read the backup"
          message="The file isn't a Hifz Reader backup. Nothing was changed."
          action={<GlassButton variant="gray" size="sm">Choose another file</GlassButton>}
        />
      </Card>
      <Card>
        <LoadingState label="Loading pages" lines={4} />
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
