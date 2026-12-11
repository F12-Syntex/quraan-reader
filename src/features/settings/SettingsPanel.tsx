'use client';

/*
 * The settings sheet's body (LAYOUT_PLAN §3.8): a live preview card, then inset grouped cards with
 * sentence-case group headers (SectionHeader `group`) and footnotes: Reading, Verse by verse, Past mistakes, Appearance, Data. Every
 * control writes straight to the persisted settings store (F187), so there is no Save.
 *
 * Hooks the checks use are kept: `[data-setting="<key>"]` around each control with
 * `[data-option="<value>"]` per segment, `[data-setting="fontScale"] [role="slider"]`, the switches'
 * `data-setting`, and `[data-section="backup"]` on the Data group (the gear scrolls to it).
 */

import { useId } from 'react';
import { useTheme } from 'next-themes';
import { GlassSlider, GlassSwitch } from '@/components/system/Controls';
import { ListRow, ListSection } from '@/components/system/GroupedList';
import { SegmentedControl, type SegmentOption } from '@/components/system/SegmentedControl';
import { BackupSection } from '@/features/backup/BackupSection';
import { supportsColrV1 } from '@/lib/fonts/page-fonts';
import type { Layout, Script } from '@/lib/quran/types';
import { useSettings, type Settings } from '@/lib/store/settings';
import { cn } from '@/lib/utils';
import { useIsNarrow } from './useIsDesktop';

const SCRIPTS: readonly SegmentOption<Script>[] = [
  { value: 'uthmani', label: 'Uthmani' },
  { value: 'tajweed', label: 'Tajweed' },
  { value: 'indopak', label: 'IndoPak' },
];
const LAYOUTS: readonly SegmentOption<Layout>[] = [
  { value: 'mushaf', label: 'Mushaf' },
  { value: 'verses', label: 'Verse by verse' },
];
type Overlay = Settings['mistakeOverlay'];
const OVERLAYS: readonly SegmentOption<Overlay>[] = [
  { value: 'off', label: 'Off' },
  { value: 'subtle', label: 'Subtle' },
  { value: 'full', label: 'Full' },
];
type ThemeChoice = 'light' | 'dark' | 'system';
const THEMES: readonly SegmentOption<ThemeChoice>[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const MIN_SCALE = 0.8;
const MAX_SCALE = 1.6;

const OVERLAY_NOTE: Record<Overlay, string> = {
  off: 'Hidden, to test yourself on a clean page. Marks from the current session still show.',
  subtle: 'A quiet dotted underline under words you have missed before.',
  full: 'Words you have missed before are tinted; repeated and recent ones more strongly.',
};
const OVERLAY_SHORT: Record<Overlay, string> = { off: 'No tint', subtle: 'Subtle', full: 'Full tint' };
const SCRIPT_NAME: Record<Script, string> = { uthmani: 'Uthmani', tajweed: 'Tajweed', indopak: 'IndoPak' };

/** The three sample words and the tint level each one shows (1, 2 and 4). */
const SAMPLE: readonly { text: string; level: 1 | 2 | 4 }[] = [
  { text: 'بِسْمِ', level: 1 },
  { text: 'ٱللَّهِ', level: 2 },
  { text: 'ٱلرَّحْمَٰنِ', level: 4 },
];

/**
 * F183 + F146: the Arabic at the current size, in the current script's text face, with three words
 * tinted at levels 1, 2 and 4 under the current Past mistakes mode. Decorative (aria-hidden); the
 * caption states the same in words.
 */
function PreviewCard({ script, fontScale, overlay }: { script: Script; fontScale: number; overlay: Overlay }): React.JSX.Element {
  return (
    <div data-settings-preview className="flex flex-col items-center gap-1.5 rounded-[var(--radius-xl)] bg-paper px-4 pt-3 pb-2.5 shadow-[0_0_0_0.5px_var(--paper-edge)]">
      <div className="flex h-[4.75rem] w-full items-center justify-center overflow-hidden" aria-hidden data-overlay={overlay}>
        <p
          dir="rtl"
          lang="ar"
          translate="no"
          className={cn('leading-[1.6] whitespace-nowrap text-label', script === 'indopak' ? 'font-indopak' : 'font-uthmani')}
          style={{ fontSize: `${1.75 * fontScale}rem` }}
          data-size-preview
        >
          {SAMPLE.map((w, i) => (
            <span key={w.text}>
              {i > 0 && ' '}
              <span className="word-token px-[0.08em]" data-m={overlay === 'off' ? undefined : w.level}>
                {w.text}
              </span>
            </span>
          ))}
        </p>
      </div>
      <p className="text-caption-1 text-label-secondary tabular-nums">
        Preview · {SCRIPT_NAME[script]} · {fontScale.toFixed(1)}× · {OVERLAY_SHORT[overlay]}
      </p>
    </div>
  );
}

/** A labelled control inside a group card. Stacked (label above) or inline (label beside). */
function ControlRow({ label, labelId, stacked, children }: { label: string; labelId: string; stacked: boolean; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className={cn('flex px-4', stacked ? 'flex-col gap-2 py-3' : 'min-h-14 items-center gap-3 py-2')}>
      <span id={labelId} className={cn('text-body text-label', !stacked && 'w-[4.5rem] shrink-0')}>
        {label}
      </span>
      <div className={cn('min-w-0', !stacked && 'flex-1')}>{children}</div>
    </div>
  );
}

function SwitchRow({ id, label, hint, checked, onChange }: { id: string; label: string; hint: string; checked: boolean; onChange(v: boolean): void }): React.JSX.Element {
  return (
    <ListRow
      title={
        <label htmlFor={id} className="cursor-pointer">
          {label}
        </label>
      }
      subtitle={<span id={`${id}-hint`}>{hint}</span>}
      trailing={<GlassSwitch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={`${id}-hint`} data-setting={id} />}
    />
  );
}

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
  const ids = useId();
  // The glyph mushaf (Uthmani, colour Tajweed) is fitted to the column, and on a phone the column
  // is the screen width: a larger size has nowhere to go there.
  const glyphMushaf = layout === 'mushaf' && (script === 'uthmani' || (script === 'tajweed' && colr));
  // One row pattern for every segmented control, in every form (GATE4: Script inline beside a
  // stacked Layout read as two rules): the label above, the control full width under it. "Verse by
  // verse" does not fit an inline half of the 360 px inspector, so stacked is the pattern that holds
  // everywhere. The Size slider stays inline: a different kind of control.

  const sizeNote =
    glyphMushaf && narrow ? (
      <span data-size-note>
        The mushaf page already fills the width of this screen, so it can only get smaller here. Larger sizes apply to verse by verse and to
        wider screens.
      </span>
    ) : undefined;

  return (
    <div className="flex flex-col gap-6 pt-1 pb-[env(safe-area-inset-bottom)]">
      <PreviewCard script={script} fontScale={fontScale} overlay={mistakeOverlay} />

      <ListSection header="Reading" data-section="reading" aria-label="Reading" footer={sizeNote}>
        <ControlRow label="Script" labelId={`${ids}-script`} stacked>
          <div data-setting="script">
            <SegmentedControl aria-label="Script" value={script} options={SCRIPTS} onValueChange={(v) => set('script', v)} />
          </div>
          {script === 'tajweed' && !colr && (
            <p className="mt-2 text-footnote text-label-secondary" data-tajweed-note>
              This browser can&rsquo;t draw the colour mushaf font, so tajweed is shown as coloured flowing text.
            </p>
          )}
        </ControlRow>
        <ControlRow label="Layout" labelId={`${ids}-layout`} stacked>
          <div data-setting="layout">
            <SegmentedControl aria-label="Layout" value={layout} options={LAYOUTS} onValueChange={(v) => set('layout', v)} />
          </div>
        </ControlRow>
        <ControlRow label="Size" labelId={`${ids}-size`} stacked={false}>
          <div className="flex items-center gap-3" data-vaul-no-drag data-setting="fontScale">
            <span aria-hidden className="text-footnote text-label-secondary">
              A
            </span>
            <GlassSlider
              min={MIN_SCALE}
              max={MAX_SCALE}
              step={0.1}
              value={[fontScale]}
              onValueChange={(v) => {
                const next = v[0];
                if (typeof next === 'number') set('fontScale', Math.round(next * 10) / 10);
              }}
              aria-label="Text size"
              className="flex-1"
            />
            <span aria-hidden className="text-title-3 text-label-secondary">
              A
            </span>
            <span className="w-9 text-right text-footnote text-label-secondary tabular-nums">{fontScale.toFixed(1)}×</span>
          </div>
        </ControlRow>
      </ListSection>

      <ListSection header="Verse by verse" data-section="verses" aria-label="Verse by verse">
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
      </ListSection>

      <ListSection header="Past mistakes" data-section="overlay" aria-label="Past mistakes" footer={OVERLAY_NOTE[mistakeOverlay]}>
        <div className="px-3 py-3" data-setting="mistakeOverlay">
          <SegmentedControl aria-label="Past mistakes" value={mistakeOverlay} options={OVERLAYS} onValueChange={(v) => set('mistakeOverlay', v)} />
        </div>
      </ListSection>

      <ListSection header="Appearance" data-section="appearance" aria-label="Appearance">
        <ControlRow label="Theme" labelId={`${ids}-theme`} stacked>
          <div data-setting="theme">
            <SegmentedControl aria-label="Theme" value={themeValue} options={THEMES} onValueChange={(v) => setTheme(v)} />
          </div>
        </ControlRow>
      </ListSection>

      <BackupSection />
    </div>
  );
}
