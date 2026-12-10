'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun, SunMoon } from 'lucide-react';
import { AmbientField } from '@/components/system/AmbientField';
import { SegmentedControl } from '@/components/system/SegmentedControl';
import { cn } from '@/lib/utils';
import { MistakeSpecimen } from './MistakeSpecimen';
import { MotionSection } from './MotionDemos';
import {
  HeaderSection,
  InputsSection,
  InventorySection,
  ListsSection,
  MapSection,
  MiniPillDemo,
  OverlaysSection,
  ReaderBandSection,
  StatesSection,
  StatsSection,
} from './library';
import {
  ButtonsSection,
  ColorSection,
  ControlsSection,
  FocusSection,
  MaterialsSection,
  NavigationSection,
  PillSection,
  ScaleSection,
  Section,
  SheetPreview,
  StatusSection,
  TypeSection,
} from './sections';

function PreviewSwitch({ label, on, onChange }: { label: string; on: boolean; onChange(v: boolean): void }): React.JSX.Element {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={cn(
        'press focus-ring h-9 rounded-full px-3.5 text-footnote font-semibold outline-none',
        on ? 'bg-tint text-tint-foreground' : 'bg-fill-tertiary text-label hover:bg-fill-secondary',
      )}
    >
      {label}
    </button>
  );
}

/**
 * /showcase: every token and system component of the glass design system, in the current theme.
 * Not linked from the app. The previews of reduced transparency / motion only scope this page.
 */
export function Showcase(): React.JSX.Element {
  const { theme, setTheme } = useTheme();
  const [reduceT, setReduceT] = useState(false);
  const [reduceM, setReduceM] = useState(false);
  const [arabicReady, setArabicReady] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback((r: boolean) => setArabicReady(r), []);

  useEffect(() => {
    if (!arabicReady) return;
    let alive = true;
    document.fonts.ready.then(() => requestAnimationFrame(() => alive && setReady(true)));
    return () => {
      alive = false;
    };
  }, [arabicReady]);

  return (
    <div
      className="min-h-dvh"
      data-showcase
      data-screen-ready={ready ? 'true' : undefined}
      data-transparency={reduceT ? 'reduce' : undefined}
      data-motion={reduceM ? 'reduce' : undefined}
    >
      <AmbientField />
      <main className="mx-auto max-w-6xl px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-24 sm:px-8">
        <header className="flex flex-col gap-4 pt-4 pb-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-footnote font-semibold tracking-wide text-tint uppercase">Hifz Reader · design system</p>
            <h1 className="mt-1 text-large-title text-label">Glass, paper and ink</h1>
            <p className="mt-1 max-w-[60ch] text-subhead text-label-secondary">
              Calm chrome made of glass, an opaque page that is never touched by it, one tint for interaction and one
              accent for mistakes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              aria-label="Theme"
              size="sm"
              value={(theme as 'light' | 'dark' | 'system' | undefined) ?? 'system'}
              onValueChange={setTheme}
              options={[
                { value: 'light', label: 'Light', icon: Sun },
                { value: 'dark', label: 'Dark', icon: Moon },
                { value: 'system', label: 'Auto', icon: SunMoon },
              ]}
            />
            <PreviewSwitch label="Reduce transparency" on={reduceT} onChange={setReduceT} />
            <PreviewSwitch label="Reduce motion" on={reduceM} onChange={setReduceM} />
          </div>
        </header>

        <Section id="materials" title="Materials" lede="Three glass weights over the ambient field, and the solid fallback. Stripes sit behind them so blur and saturation show.">
          <MaterialsSection />
        </Section>
        <Section id="mistakes" title="Mistake overlay on the page" lede="The paper is opaque. Levels keep their 14 / 24 / 32 / 40 % intensities in both themes and both overlay modes.">
          <MistakeSpecimen onReady={onReady} />
        </Section>
        <Section id="colour" title="Colour" lede="Values below are read live from the current theme.">
          <ColorSection />
        </Section>
        <Section id="type" title="Type" lede="System stack, SF Pro first, Inter next, then the platform UI font. Arabic fonts are unchanged.">
          <TypeSection />
        </Section>
        <Section id="scales" title="Spacing, radii, elevation">
          <ScaleSection />
        </Section>
        <Section id="buttons" title="Buttons" lede="Capsules and circles. One filled action per screen.">
          <ButtonsSection />
        </Section>
        <Section id="controls" title="Segmented control and toggles">
          <ControlsSection />
        </Section>
        <Section id="navigation" title="Tab bar" lede="Three tabs. Bottom capsule on phones, top-centre pill from tablet up. The lens springs to the active tab.">
          <NavigationSection />
        </Section>
        <Section id="pill" title="Session pill" lede="The mini player. Fixed anatomy so nothing moves while you mark.">
          <PillSection />
          <MiniPillDemo />
        </Section>
        <Section id="sheet" title="Sheet" lede="Inset 8 px, thick glass, grabber, centred title, close circle, scrim behind.">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[400px_1fr]">
            <SheetPreview />
            <div className="text-subhead text-label-secondary">
              <p>Partial-height sheets float inset from the screen edges with a 34 px continuous corner, the way iOS 26 does.</p>
              <p className="mt-2">The live sheet (Motion, below) is the same `Sheet`: drag to dismiss on phones, Esc closes, focus moves in.</p>
            </div>
          </div>
        </Section>
        <Section id="status" title="Status line" lede="All reader feedback sits under the page, never over ayat.">
          <StatusSection />
        </Section>
        <Section id="library" title="Component library" lede="Every shared piece the new screens are built from, where it came from on 21st.dev, and where it goes.">
          <InventorySection />
        </Section>
        <Section id="reader-band" title="Reader top band" lede="The title capsule opens the jump palette; the layout pair and Aa sit at the right.">
          <ReaderBandSection />
        </Section>
        <Section id="header" title="Large title and back" lede="Tab screens open on a large title; the bar gets glass and a hairline only when content scrolls under it.">
          <HeaderSection />
        </Section>
        <Section id="lists" title="Grouped lists" lede="Inset groups on the canvas, hairlines inset to the text column, 44 pt rows.">
          <ListsSection />
        </Section>
        <Section id="inputs" title="Inputs, switches, slider, chips">
          <InputsSection />
        </Section>
        <Section id="stats" title="Stats, ring, calendar" lede="Numbers first. The ring is the only ornament; the calendar uses the neutral ink ramp.">
          <StatsSection />
        </Section>
        <Section id="map" title="Filter row and page map" lede="Mistakes in map mode: the unit control, sort and filter menu with tokens, the Map toggle, and the page grid.">
          <MapSection />
        </Section>
        <Section id="overlays" title="Sheets, popover, palette, dialogs, toast" lede="One Sheet with four forms, the word popover, the palette, the three confirm dialogs, a toast.">
          <OverlaysSection />
        </Section>
        <Section id="states" title="Empty, error, loading">
          <StatesSection />
        </Section>
        <Section id="focus" title="Focus">
          <FocusSection />
        </Section>
        <Section id="motion" title="Motion" lede="Springs for things that move, short fades for things that appear. All of it reduces under reduced motion.">
          <MotionSection />
        </Section>
      </main>
    </div>
  );
}
