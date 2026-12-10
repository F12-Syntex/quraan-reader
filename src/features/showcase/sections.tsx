'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import {
  BookOpen,
  ChartColumn,
  Grid3x3,
  MessageSquareWarning,
  Plus,
  Rows3,
  Search,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import { GlassButton, glassButtonVariants } from '@/components/system/GlassButton';
import { SegmentedControl } from '@/components/system/SegmentedControl';
import { SessionPill } from '@/components/system/SessionPill';
import { StatusCapsule, StatusLine } from '@/components/system/StatusLine';
import { TabBar, type TabItem } from '@/components/system/TabBar';
import { ToggleCircle } from '@/components/system/ToggleCircle';
import { AmbientField } from '@/components/system/AmbientField';
import { SheetSurface } from '@/components/system/GlassSheet';
import { cn } from '@/lib/utils';

export const TABS: readonly TabItem[] = [
  { id: 'read', label: 'Read', icon: BookOpen },
  { id: 'progress', label: 'Progress', icon: ChartColumn },
  { id: 'mistakes', label: 'Mistakes', icon: MessageSquareWarning },
];

export function Section({ id, title, lede, children }: { id: string; title: string; lede?: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <section data-section={id} aria-labelledby={`s-${id}`} className="scroll-mt-6 py-8 sm:py-10">
      <h2 id={`s-${id}`} className="text-title-2 text-label">
        {title}
      </h2>
      {lede && <p className="mt-1 max-w-[62ch] text-subhead text-label-secondary">{lede}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }): React.JSX.Element {
  return <div className={cn('corner-continuous rounded-3xl bg-surface p-3.5 shadow-raised sm:p-5', className)}>{children}</div>;
}

function Caption({ children, className }: { children: React.ReactNode; className?: string }): React.JSX.Element {
  return <p className={cn('text-caption-1 text-label-secondary', className)}>{children}</p>;
}

/* ------------------------------------------------------------------ colour */

const COLOR_GROUPS: { name: string; tokens: [string, string][] }[] = [
  {
    name: 'Surfaces',
    tokens: [
      ['canvas', 'App background, under the ambient field'],
      ['paper', 'The page. Opaque, never blurred'],
      ['surface', 'Grouped cards and rows'],
      ['surface-elevated', 'Solid popovers, menus'],
    ],
  },
  {
    name: 'Labels',
    tokens: [
      ['label', 'Primary text and Arabic ink'],
      ['label-secondary', 'Secondary text (AA)'],
      ['label-tertiary', 'Placeholders, large text, icons'],
      ['label-quaternary', 'Disabled, decorative'],
    ],
  },
  {
    name: 'Fills and separators',
    tokens: [
      ['fill', 'Strong control fill'],
      ['fill-secondary', 'Hover'],
      ['fill-tertiary', 'Control rest (segmented track, gray button)'],
      ['fill-quaternary', 'Subtle hover in lists'],
      ['separator', 'Hairline over any surface'],
      ['separator-opaque', 'Hairline on canvas (border)'],
    ],
  },
  {
    name: 'Tint (interaction)',
    tokens: [
      ['tint', 'Selection, primary action, links'],
      ['tint-pressed', 'Pressed / hover of filled'],
      ['tint-fill', 'Tinted button background'],
      ['focus', 'Focus ring'],
    ],
  },
  {
    name: 'Mistakes',
    tokens: [
      ['mistake', 'Overlay base (unchanged)'],
      ['mistake-text', 'Mistake / destructive text (AA)'],
      ['mistake-1', 'Overlay level 1 · 14%'],
      ['mistake-2', 'Overlay level 2 · 24%'],
      ['mistake-3', 'Overlay level 3 · 32%'],
      ['mistake-4', 'Overlay level 4 · 40%'],
    ],
  },
];

function useTokenValues(names: string[]): Record<string, string> {
  const { resolvedTheme } = useTheme();
  const [vals, setVals] = useState<Record<string, string>>({});
  useEffect(() => {
    // after the theme class has been applied, read the resolved custom properties
    const id = requestAnimationFrame(() => {
      const cs = getComputedStyle(document.documentElement);
      setVals(Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(`--${n}`).trim()])));
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedTheme]);
  return vals;
}

function short(v: string | undefined): string {
  if (!v) return '';
  const m = /color-mix\(in oklab, var\(--mistake\) (\d+%)/.exec(v);
  if (m) return `mistake @ ${m[1]}`;
  return v.replace(/\s+/g, ' ');
}

export function ColorSection(): React.JSX.Element {
  const vals = useTokenValues(COLOR_GROUPS.flatMap((g) => g.tokens.map(([n]) => n)));
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {COLOR_GROUPS.map((g) => (
        <Card key={g.name}>
          <h3 className="text-headline text-label">{g.name}</h3>
          <ul className="mt-3 flex flex-col gap-2.5">
            {g.tokens.map(([n, role]) => (
              <li key={n} className="flex items-center gap-3">
                <span
                  className={cn('size-10 shrink-0 rounded-xl shadow-[inset_0_0_0_0.5px_var(--separator)]', n.startsWith('mistake-') && 'bg-paper')}
                  style={{ backgroundImage: `linear-gradient(var(--${n}), var(--${n}))` }}
                />
                <span className="min-w-0">
                  <span className="block font-mono text-footnote text-label">--{n}</span>
                  <span className="block truncate text-caption-1 text-label-secondary">
                    {role} · {short(vals[n])}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ type, spacing, radii, elevation */

const TYPE: [string, string, string, string][] = [
  ['large-title', '34/41 bold', 'Progress', 'text-large-title'],
  ['title-1', '28/34 bold', 'Recent sessions', 'text-title-1'],
  ['title-2', '22/28 semibold', 'Across the Quran', 'text-title-2'],
  ['title-3', '20/25 semibold', 'Ali ʿImran', 'text-title-3'],
  ['headline', '17/22 semibold', 'Marked in this session', 'text-headline'],
  ['body', '17/22 regular', 'Tap a word you got wrong to mark it.', 'text-body'],
  ['callout', '16/21 regular', 'Start a recitation of a surah, pages or juz', 'text-callout'],
  ['subhead', '15/20 regular', 'Last 20 weeks · 27 Jul – 10 Dec 2026', 'text-subhead'],
  ['footnote', '13/18 regular', 'Imports merge; nothing is overwritten.', 'text-footnote'],
  ['caption-1', '12/16 regular', 'Juz 3 · Page 50', 'text-caption-1'],
  ['caption-2', '11/13 regular', 'Fewer · More', 'text-caption-2'],
];

export function TypeSection(): React.JSX.Element {
  return (
    <Card className="divide-y divide-separator p-0 sm:p-0">
      {TYPE.map(([name, spec, sample, cls]) => (
        <div key={name} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-6 sm:px-5">
          <span className="w-44 shrink-0 font-mono text-caption-1 text-label-secondary">
            text-{name} <span className="text-label-tertiary">· {spec}</span>
          </span>
          <span className={cn('min-w-0 text-label', cls)}>{sample}</span>
        </div>
      ))}
      <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-6 sm:px-5">
        <span className="w-44 shrink-0 font-mono text-caption-1 text-label-secondary">numerals · tabular</span>
        <span className="text-title-3 tabular-nums text-label">12:34 · 1:00:00 · 128</span>
      </div>
      <div className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-6 sm:px-5">
        <span className="w-44 shrink-0 font-mono text-caption-1 text-label-secondary">Arabic (unchanged)</span>
        <span className="flex items-center gap-5 text-label">
          <span className="font-uthmani text-[1.75rem] leading-[1.8]" lang="ar" dir="rtl">
            بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
          </span>
          <span className="font-surah-names text-[2rem] leading-none" aria-label="Surah Ali Imran" role="img">
            003
          </span>
        </span>
      </div>
    </Card>
  );
}

const SPACE = [4, 8, 12, 16, 20, 24, 32, 40, 48, 64];
const RADII: [string, string][] = [
  ['xs', '6'],
  ['sm', '8'],
  ['md', '10'],
  ['lg', '12'],
  ['xl', '16'],
  ['2xl', '20'],
  ['3xl', '26'],
  ['4xl', '34'],
  ['full', 'capsule'],
];
const ELEV: [string, string][] = [
  ['raised', 'cards, inline capsules'],
  ['float', 'tab bar, pill, circles'],
  ['overlay', 'popovers, sheets, palette'],
  ['modal', 'dialogs, modal sheets'],
];

export function ScaleSection(): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card>
        <h3 className="text-headline text-label">Spacing · 4px grid</h3>
        <ul className="mt-3 flex flex-col gap-1.5">
          {SPACE.map((s) => (
            <li key={s} className="flex items-center gap-3">
              <span className="w-8 text-right font-mono text-caption-1 tabular-nums text-label-secondary">{s}</span>
              <span className="h-3 rounded-full bg-tint/70" style={{ width: s * 3 }} />
            </li>
          ))}
        </ul>
        <Caption className="mt-3">Margins 16 phone · 32 tablet · 24 desktop chrome. Targets ≥ 44.</Caption>
      </Card>
      <Card>
        <h3 className="text-headline text-label">Radii · continuous</h3>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {RADII.map(([n, v]) => (
            <div key={n} className="flex flex-col items-center gap-1.5">
              <span
                className={cn('h-14 w-full bg-fill-tertiary shadow-[inset_0_0_0_1px_var(--separator)]', n !== 'full' && 'corner-continuous')}
                style={{ borderRadius: n === 'full' ? 9999 : `var(--radius-${n})` }}
              />
              <span className="font-mono text-caption-2 text-label-secondary">
                {n} · {v}
              </span>
            </div>
          ))}
        </div>
      </Card>
      <Card className="bg-canvas">
        <h3 className="text-headline text-label">Elevation</h3>
        <div className="mt-3 grid grid-cols-2 gap-4">
          {ELEV.map(([n, role]) => (
            <div key={n} className="corner-continuous flex h-20 flex-col justify-end rounded-2xl bg-surface-elevated p-3" style={{ boxShadow: `var(--elev-${n})` }}>
              <span className="font-mono text-caption-1 text-label">shadow-{n}</span>
              <span className="text-caption-2 text-label-secondary">{role}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ materials */

const MATERIALS: { cls: string; name: string; recipe: string; use: string; refract?: boolean }[] = [
  { cls: 'glass-thin', name: 'Thin', recipe: 'blur 12 · saturate 170% · 44% / 56% fill', use: 'Circles, the tab lens. Icons and large labels only.' },
  { cls: 'glass', name: 'Regular', recipe: 'blur 20 · saturate 180% · 66% / 72% fill', use: 'Tab bar, session pill, capsules.', refract: true },
  { cls: 'glass-thick', name: 'Thick', recipe: 'blur 36 · saturate 160% · 86% / 90% fill', use: 'Sheets, palette, popovers over the page.' },
];

export function MaterialsSection(): React.JSX.Element {
  return (
    <div className="relative overflow-hidden rounded-[var(--radius-4xl)] p-4 sm:p-6" data-materials>
      <AmbientField contained />
      {/* high-contrast stripes behind the glass make blur, saturation and refraction visible */}
      <div aria-hidden className="absolute inset-x-0 top-1/2 h-24 -translate-y-1/2 opacity-80" style={{ backgroundImage: 'repeating-linear-gradient(100deg, var(--label) 0 6px, transparent 6px 26px, var(--tint) 26px 32px, transparent 32px 52px, var(--mistake) 52px 58px, transparent 58px 78px)' }} />
      <div className="relative grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {MATERIALS.map((m) => (
          <div key={m.name} className={cn(m.cls, 'corner-continuous flex min-h-44 flex-col justify-between rounded-[var(--radius-3xl)] p-4', m.refract && 'glass-refract')}>
            <div>
              <p className="text-headline text-label">
                {m.name}
                {m.refract && <span className="ml-2 text-caption-1 font-normal text-label-secondary">+ edge refraction (Chromium desktop)</span>}
              </p>
              <p className="mt-1 font-mono text-caption-1 text-label-secondary">.{m.cls}</p>
            </div>
            <div>
              <p className="text-footnote text-label">{m.use}</p>
              <p className="mt-1 text-caption-1 text-label-secondary">{m.recipe}</p>
            </div>
          </div>
        ))}
        <div className="glass-thick glass-solid corner-continuous flex min-h-44 flex-col justify-between rounded-[var(--radius-3xl)] p-4">
          <div>
            <p className="text-headline text-label">Solid fallback</p>
            <p className="mt-1 font-mono text-caption-1 text-label-secondary">reduced transparency</p>
          </div>
          <div>
            <p className="text-footnote text-label">Same edge and elevation; the backdrop pass and sheen are dropped.</p>
            <p className="mt-1 text-caption-1 text-label-secondary">Also used when backdrop-filter is unsupported.</p>
          </div>
        </div>
      </div>
      <div className="relative mt-4 flex flex-wrap items-center gap-3">
        <div className="relative flex h-20 w-72 items-center justify-center overflow-hidden rounded-2xl" style={{ backgroundImage: 'repeating-linear-gradient(90deg, var(--label) 0 3px, transparent 3px 14px)' }}>
          <div className="glass-thin glass-refract flex h-14 w-56 items-center justify-center rounded-full text-subhead font-semibold text-label">Refraction lens</div>
        </div>
        <p className="text-caption-1 text-label-secondary">Edge refraction bends the backdrop at the rim only (Chromium on desktop; elsewhere plain blur).</p>
      </div>
      <p className="relative mt-4 text-caption-1 text-label-secondary">
        At most 3 glass layers on screen on phones; glass inside glass drops its own blur. The paper is never glass.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ buttons */

const VARIANTS = ['filled', 'tinted', 'gray', 'glass', 'plain', 'destructive'] as const;
type Variant = (typeof VARIANTS)[number];
const FORCED_HOVER: Record<Variant, string> = {
  filled: 'bg-tint-pressed',
  tinted: 'bg-[color-mix(in_oklab,var(--tint)_24%,transparent)]',
  gray: 'bg-fill-secondary',
  glass: 'bg-[color-mix(in_oklab,var(--glass-regular),var(--label)_6%)]',
  plain: 'bg-fill-quaternary',
  destructive: 'bg-[color-mix(in_oklab,var(--mistake)_22%,transparent)]',
};
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled'] as const;
const LABEL: Record<Variant, string> = {
  filled: 'Start recitation',
  tinted: 'Recite again',
  gray: 'Cancel',
  glass: 'Juz 3',
  plain: 'See all',
  destructive: 'Delete session',
};

export function ButtonsSection(): React.JSX.Element {
  return (
    <div className="flex flex-col gap-4">
      <Card className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-x-3 border-spacing-y-2">
          <thead>
            <tr>
              <th className="text-left text-caption-1 font-normal text-label-secondary">variant</th>
              {STATES.map((s) => (
                <th key={s} className="text-left text-caption-1 font-normal text-label-secondary">
                  {s}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {VARIANTS.map((v) => (
              <tr key={v}>
                <td className="font-mono text-caption-1 text-label">{v}</td>
                {STATES.map((s) => (
                  <td key={s}>
                    <GlassButton
                      variant={v}
                      size="md"
                      disabled={s === 'disabled'}
                      tabIndex={-1}
                      className={cn(
                        (s === 'hover' || s === 'pressed') && FORCED_HOVER[v],
                        s === 'pressed' && 'scale-[0.96]',
                        s === 'focus' && 'outline-2 outline-offset-2 outline-focus outline-solid',
                      )}
                    >
                      {LABEL[v]}
                    </GlassButton>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card className="flex flex-wrap items-center gap-3">
        <GlassButton variant="filled" size="sm">
          Small · 32
        </GlassButton>
        <GlassButton variant="filled" size="md">
          Medium · 44
        </GlassButton>
        <GlassButton variant="filled" size="lg">
          Large · 50
        </GlassButton>
        <span className="mx-2 h-8 w-px bg-separator" />
        <GlassButton variant="glass" shape="circle" aria-label="Search">
          <Search />
        </GlassButton>
        <GlassButton variant="glass" shape="circle" aria-label="Settings">
          <Settings />
        </GlassButton>
        <GlassButton variant="glass" shape="circle" aria-label="Reading settings" className="text-callout">
          Aa
        </GlassButton>
        <GlassButton variant="gray" shape="circle" size="sm" aria-label="Add">
          <Plus />
        </GlassButton>
        <span className="mx-2 h-8 w-px bg-separator" />
        <a href="#buttons" className={glassButtonVariants({ variant: 'plain', size: 'sm' })}>
          Link as button
        </a>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ controls */

export function ControlsSection(): React.JSX.Element {
  const [chip, setChip] = useState<'all' | 'recurring' | 'week'>('all');
  const [unit, setUnit] = useState<'pages' | 'juz' | 'surahs'>('pages');
  const [map, setMap] = useState(false);
  const [script, setScript] = useState<'uthmani' | 'tajweed' | 'indopak'>('uthmani');
  const [layout, setLayout] = useState<'mushaf' | 'verses'>('mushaf');
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <h3 className="text-headline text-label">Mistakes control row</h3>
        <Caption className="mt-0.5">One row; the Map toggle is the only door between Words and Map.</Caption>
        <div className="mt-4 flex items-center gap-2">
          {map ? (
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
          ) : (
            <>
              <SegmentedControl
                aria-label="Show"
                size="sm"
                className="h-11 min-w-0 flex-1"
                value={chip}
                onValueChange={setChip}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'recurring', label: 'Recurring' },
                  { value: 'week', label: '7 days' },
                ]}
              />
              <GlassButton variant="glass" shape="circle" aria-label="Sort and filter">
                <SlidersHorizontal />
              </GlassButton>
            </>
          )}
          <ToggleCircle icon={Grid3x3} label="Map" pressed={map} onPressedChange={setMap} />
        </div>
        <div className="mt-5 flex items-center gap-6">
          <div className="flex items-center gap-2">
            <ToggleCircle icon={Grid3x3} label="Map (example, not pressed)" pressed={false} onPressedChange={() => {}} />
            <span className="text-caption-1 text-label-secondary">aria-pressed=false</span>
          </div>
          <div className="flex items-center gap-2">
            <ToggleCircle icon={Grid3x3} label="Map (example, pressed)" pressed onPressedChange={() => {}} />
            <span className="text-caption-1 text-label-secondary">aria-pressed=true</span>
          </div>
        </div>
      </Card>
      <Card>
        <h3 className="text-headline text-label">Settings segmented</h3>
        <Caption className="mt-0.5">2–4 values; arrow keys move the thumb; spring-smooth.</Caption>
        <div className="mt-4 flex flex-col gap-3">
          <SegmentedControl
            aria-label="Script"
            value={script}
            onValueChange={setScript}
            options={[
              { value: 'uthmani', label: 'Uthmani' },
              { value: 'tajweed', label: 'Tajweed' },
              { value: 'indopak', label: 'IndoPak' },
            ]}
          />
          <SegmentedControl
            aria-label="Layout"
            size="sm"
            value={layout}
            onValueChange={setLayout}
            options={[
              { value: 'mushaf', label: 'Mushaf', icon: BookOpen },
              { value: 'verses', label: 'Verse by verse', icon: Rows3 },
            ]}
          />
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ navigation */

export function NavigationSection(): React.JSX.Element {
  const [tab, setTab] = useState('read');
  const [tabD, setTabD] = useState('progress');
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[400px_1fr]">
      <div className="relative h-[220px] overflow-hidden rounded-[var(--radius-4xl)] shadow-raised" data-frame="phone">
        <AmbientField contained />
        <div className="absolute inset-x-3 top-3 h-24 rounded-2xl paper p-3">
          <p className="font-uthmani text-[1.3rem] leading-[1.9] text-label" lang="ar" dir="rtl">
            الٓمٓ ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ
          </p>
        </div>
        <p className="absolute top-[7.6rem] left-4 text-caption-1 text-label-secondary">Phone · bottom row, tabs 188 + idle pill</p>
        <div className="absolute inset-x-3 bottom-3 flex gap-2">
          <TabBar form="phone" items={TABS} value={tab} onSelect={setTab} className="w-[188px] shrink-0" />
          <SessionPill state="idle" compact className="h-11 min-w-0 flex-1" />
        </div>
      </div>
      <div className="relative h-[220px] overflow-hidden rounded-[var(--radius-4xl)] shadow-raised" data-frame="desktop">
        <AmbientField contained />
        <div className="absolute inset-x-4 top-3 flex items-center justify-between gap-3">
          <GlassButton variant="glass" className="gap-2 px-3.5">
            <span className="font-surah-names text-[1.4rem] leading-none" role="img" aria-label="Surah Ali Imran">
              003
            </span>
            <span className="text-footnote text-label-secondary">Juz 3</span>
            <kbd className="rounded-md bg-fill-tertiary px-1.5 font-sans text-caption-2 text-label-secondary">⌘K</kbd>
          </GlassButton>
          <TabBar form="desktop" items={TABS} value={tabD} onSelect={setTabD} className="hidden sm:block" />
          <div className="flex gap-2">
            <GlassButton variant="glass" shape="circle" aria-label="Settings">
              <Settings />
            </GlassButton>
          </div>
        </div>
        <TabBar form="desktop" items={TABS} value={tabD} onSelect={setTabD} className="absolute top-[4.25rem] left-1/2 w-max -translate-x-1/2 sm:hidden" />
        <p className="absolute top-[7.25rem] left-4 text-caption-1 text-label-secondary sm:top-auto sm:bottom-4">Tablet and desktop · top-centre pill, icon + label inline</p>
        <div className="absolute right-4 bottom-4 w-[300px] max-w-[60%]">
          <SessionPill state="live" elapsed={754} count={5} scope="Ali ʿImran" />
        </div>
      </div>
    </div>
  );
}

export function PillSection(): React.JSX.Element {
  return (
    <Card className="bg-canvas">
      <div className="flex flex-col gap-3 sm:max-w-[366px]">
        <Caption>Idle (phone label “Start”, accessible name “Start recitation”)</Caption>
        <SessionPill state="idle" />
        <Caption className="mt-2">Live · Finish never moves as the count and clock grow</Caption>
        <div className="relative flex flex-col gap-2" data-pill-stability>
          <SessionPill state="live" elapsed={42} count={0} scope="Free recitation" />
          <SessionPill state="live" elapsed={754} count={5} scope="Ali ʿImran" />
          <SessionPill state="live" elapsed={3600} count={128} scope="Pages 50–52" />
          <SessionPill state="live" elapsed={3600} count={128} scope="Al-Baqarah, verses 1–141 and the rest of the juz" />
          <span aria-hidden className="pointer-events-none absolute inset-y-0 right-[4.625rem] w-px border-l border-dashed border-tint" />
        </div>
        <Caption>Bottom row: the scope that cannot fit is dropped, never cut. Dashed line: Finish&apos;s edge.</Caption>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ sheet + status line */

export function SheetPreview(): React.JSX.Element {
  return (
    <div className="relative h-[420px] overflow-hidden rounded-[var(--radius-4xl)] shadow-raised" data-frame="sheet">
      <AmbientField contained />
      <div className="absolute inset-x-3 top-3 bottom-24 rounded-2xl paper p-4">
        <p className="font-uthmani text-[1.4rem] leading-[2] text-label" lang="ar" dir="rtl">
          نَزَّلَ عَلَيْكَ ٱلْكِتَٰبَ بِٱلْحَقِّ مُصَدِّقًا لِّمَا بَيْنَ يَدَيْهِ وَأَنزَلَ ٱلتَّوْرَىٰةَ وَٱلْإِنجِيلَ
        </p>
      </div>
      <div className="glass-scrim absolute inset-0" />
      <div className="absolute inset-x-2 bottom-2">
        <SheetSurface title="Marked in this session" className="[--glass-elevation:var(--elev-modal)]">
          <p className="text-center text-footnote text-label-secondary">5 marks · 4 words · 12:34</p>
          <ul className="corner-continuous mt-3 divide-y divide-separator overflow-hidden rounded-2xl bg-fill-quaternary">
            {[
              ['3:3', '×2', 'نَزَّلَ'],
              ['3:4', '×1', 'ٱلْفُرْقَانَ'],
              ['3:7', '×1', 'مُّحْكَمَٰتٌ'],
            ].map(([k, n, ar]) => (
              <li key={k} className="flex h-12 items-center gap-3 px-3.5">
                <span className="font-mono text-footnote text-label-secondary tabular-nums">{k}</span>
                <span className="text-footnote font-semibold text-mistake-text">{n}</span>
                <span className="ml-auto font-uthmani text-[1.35rem] text-label" lang="ar" dir="rtl">
                  {ar}
                </span>
              </li>
            ))}
          </ul>
        </SheetSurface>
      </div>
    </div>
  );
}

export function StatusSection(): React.JSX.Element {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card className="flex flex-col gap-4 bg-canvas">
        <Caption>Default: chevrons flank the folio</Caption>
        <StatusLine page={50} />
        <Caption>Short message replaces only the folio (countdown ring 2.5 s)</Caption>
        <StatusLine page={50}>
          <StatusCapsule message="Marked ×2" action={{ label: 'Undo', countdownMs: 2500 }} />
        </StatusLine>
        <StatusLine page={50}>
          <StatusCapsule message="Tap the last word" action={{ label: 'Cancel' }} />
        </StatusLine>
        <StatusLine page={50}>
          <StatusCapsule tone="error" message="Could not save that change. Please try again." />
        </StatusLine>
      </Card>
      <Card className="flex flex-col gap-4 bg-canvas">
        <Caption>Long messages (F123, F127): column width, two lines at most, grow downward</Caption>
        <StatusLine page={50} long>
          <StatusCapsule long message="Marked · new session (the earlier one ended after 30 idle min)" action={{ label: 'Undo', countdownMs: 4000 }} />
        </StatusLine>
        <StatusLine page={50} long>
          <StatusCapsule long tone="error" message="This browser is not letting Hifz Reader save. Mistakes cannot be recorded here." />
        </StatusLine>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ focus */

export function FocusSection(): React.JSX.Element {
  const ring = 'outline-2 outline-offset-2 outline-focus outline-solid';
  return (
    <Card className="flex flex-wrap items-center gap-5">
      <GlassButton variant="filled" className={ring} tabIndex={-1}>
        Filled
      </GlassButton>
      <GlassButton variant="glass" shape="circle" className={ring} aria-label="Search (focus example)" tabIndex={-1}>
        <Search />
      </GlassButton>
      <div className="inline-flex h-9 items-center rounded-full bg-fill-tertiary p-[3px]">
        <span className="flex h-full items-center rounded-full bg-control-thumb px-3 text-subhead font-semibold text-label shadow-raised outline-2 -outline-offset-2 outline-focus outline-solid">
          Recurring
        </span>
        <span className="px-3 text-subhead font-semibold text-label-secondary">7 days</span>
      </div>
      <span className="paper inline-flex rounded-xl px-3 py-1">
        <span className="word-token font-uthmani text-[1.6rem] leading-[1.7] text-label" style={{ boxShadow: '0 0 0 2.5px var(--ring)' }} lang="ar" dir="rtl">
          ٱلْقَيُّومُ
        </span>
      </span>
      <Caption className="basis-full">2px tint ring, 2px gap (inset on segments, box ring on words so a session outline stays visible). Contrast ≥ 3:1 on every surface.</Caption>
    </Card>
  );
}
