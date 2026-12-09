'use client';

import { useTheme } from 'next-themes';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { BackupSection } from '@/features/backup/BackupSection';
import { supportsColrV1 } from '@/lib/fonts/page-fonts';
import type { Layout, Script } from '@/lib/quran/types';
import { useSettings, type Settings } from '@/lib/store/settings';
import { Segmented, type SegmentedOption } from './Segmented';
import { useIsNarrow } from './useIsDesktop';

const SCRIPTS: readonly SegmentedOption<Script>[] = [
  { value: 'uthmani', label: 'Uthmani' },
  { value: 'tajweed', label: 'Tajweed' },
  { value: 'indopak', label: 'IndoPak' },
];
const LAYOUTS: readonly SegmentedOption<Layout>[] = [
  { value: 'mushaf', label: 'Mushaf' },
  { value: 'verses', label: 'Verse by verse' },
];
const OVERLAYS: readonly SegmentedOption<Settings['mistakeOverlay']>[] = [
  { value: 'off', label: 'Off' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'full', label: 'Full' },
];
type ThemeChoice = 'light' | 'dark' | 'system';
const THEMES: readonly SegmentedOption<ThemeChoice>[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const MIN_SCALE = 0.8;
const MAX_SCALE = 1.6;

function Section({ title, children, id }: { title: string; children: React.ReactNode; id: string }): React.JSX.Element {
  return (
    <section className="flex flex-col gap-2.5" aria-labelledby={`settings-${id}`} data-section={id}>
      <h3 id={`settings-${id}`} className="text-[0.7rem] font-medium tracking-[0.08em] text-muted-foreground uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

function SwitchRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange(v: boolean): void;
}): React.JSX.Element {
  return (
    <div className="flex min-h-10 items-center justify-between gap-4">
      <label htmlFor={id} className="flex min-w-0 cursor-pointer flex-col">
        <span className="text-sm">{label}</span>
        <span className="text-[0.75rem] leading-5 text-muted-foreground">{hint}</span>
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} data-setting={id} />
    </div>
  );
}

/** The body of the "Aa" sheet. Every control writes straight to the persisted settings store. */
export function SettingsPanel(): React.JSX.Element {
  const script = useSettings((s) => s.script);
  const layout = useSettings((s) => s.layout);
  const fontScale = useSettings((s) => s.fontScale);
  const showTranslation = useSettings((s) => s.showTranslation);
  const showWordByWord = useSettings((s) => s.showWordByWord);
  const mistakeOverlay = useSettings((s) => s.mistakeOverlay);
  const set = useSettings((s) => s.set);
  const { theme, setTheme } = useTheme();
  const themeValue: ThemeChoice = theme === 'light' || theme === 'dark' ? theme : 'system';
  const colr = supportsColrV1();
  const narrow = useIsNarrow();
  // The glyph mushaf (Uthmani, colour Tajweed) is fitted to the column, and on a phone the column
  // is the screen width: a larger size has nowhere to go there.
  const glyphMushaf = layout === 'mushaf' && (script === 'uthmani' || (script === 'tajweed' && colr));

  return (
    <div className="flex flex-col gap-7">
      <Section title="Script" id="script">
        <Segmented name="script" label="Script" value={script} options={SCRIPTS} onChange={(v) => set('script', v)} />
        {script === 'tajweed' && !colr && (
          <p className="text-[0.75rem] leading-5 text-muted-foreground" data-tajweed-note>
            This browser can&rsquo;t draw the colour mushaf font, so tajweed is shown as coloured flowing text.
          </p>
        )}
      </Section>

      <Section title="Layout" id="layout">
        <Segmented name="layout" label="Layout" value={layout} options={LAYOUTS} onChange={(v) => set('layout', v)} />
      </Section>

      <Section title="Text size" id="size">
        <div className="flex items-center gap-3" data-vaul-no-drag>
          <span aria-hidden className="text-xs text-muted-foreground">
            A
          </span>
          <Slider
            min={MIN_SCALE}
            max={MAX_SCALE}
            step={0.1}
            value={[fontScale]}
            onValueChange={(v) => {
              const next = v[0];
              if (typeof next === 'number') set('fontScale', Math.round(next * 10) / 10);
            }}
            aria-label="Text size"
            data-setting="fontScale"
            className="flex-1 py-3"
          />
          <span aria-hidden className="text-base text-muted-foreground">
            A
          </span>
          <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{fontScale.toFixed(1)}×</span>
        </div>
        <div
          className="flex h-[5.5rem] items-center justify-center overflow-hidden rounded-lg bg-muted/50"
          aria-hidden
        >
          <p
            dir="rtl"
            lang="ar"
            translate="no"
            className="font-uthmani leading-none whitespace-nowrap text-foreground"
            style={{ fontSize: `${1.75 * fontScale}rem` }}
            data-size-preview
          >
            بِسْمِ ٱللَّهِ
          </p>
        </div>
        {glyphMushaf && narrow && (
          <p className="text-[0.75rem] leading-5 text-muted-foreground" data-size-note>
            The mushaf page already fills the width of this screen, so it can only get smaller here. Larger sizes apply to verse by
            verse and to wider screens.
          </p>
        )}
      </Section>

      <div className="flex flex-col gap-1">
        <SwitchRow
          id="showTranslation"
          label="Translation"
          hint="Saheeh International, in verse by verse"
          checked={showTranslation}
          onChange={(v) => set('showTranslation', v)}
        />
        <SwitchRow
          id="showWordByWord"
          label="Word by word"
          hint="English meaning under each word"
          checked={showWordByWord}
          onChange={(v) => set('showWordByWord', v)}
        />
      </div>

      <Section title="Past mistakes" id="overlay">
        <Segmented
          name="mistakeOverlay"
          label="Past mistakes"
          value={mistakeOverlay}
          options={OVERLAYS}
          onChange={(v) => set('mistakeOverlay', v)}
        />
        <p className="text-[0.75rem] leading-5 text-muted-foreground">
          {mistakeOverlay === 'off'
            ? 'Hidden, to test yourself on a clean page. Marks from the current session still show.'
            : mistakeOverlay === 'subtle'
              ? 'A quiet dotted underline under words you have missed before.'
              : 'Words you have missed before are tinted; repeated and recent ones more strongly.'}
        </p>
      </Section>

      <Section title="Theme" id="theme">
        <Segmented name="theme" label="Theme" value={themeValue} options={THEMES} onChange={(v) => setTheme(v)} />
      </Section>

      <Separator />

      <Section title="Backup" id="backup">
        <BackupSection />
      </Section>
    </div>
  );
}
