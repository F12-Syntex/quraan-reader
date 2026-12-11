'use client';

/*
 * The shell's chrome on every route (LAYOUT_PLAN §1). One component, mounted by the root layout
 * before the page, so the tab nav and the top band come first in DOM and keyboard order.
 *
 *  Reader (`/`), the top band (§1.2). Static and sticky, padded by the top safe area, in flow (the
 *  reader grid sizes the page frame under it). Phone: 60 px, [title capsule][layout circle][Aa].
 *  From 768 px: 64 px, [title capsule][tab pill][layout pair][Aa]. The title capsule is the reader's
 *  one search door (⌘K kbd from `lg`). The phone tab bar lives in the reader's bottom row
 *  (`PhoneTabBar`, composed there), not here.
 *
 *  Other routes. From 768 px: a 64 px top band, [back capsule slot][tab pill][mini pill · Search ⌘K ·
 *  gear] (compact forms below 1440 / 1280 px, see TabTopBand). Phone: the floating bottom row [tab bar][mini pill]; the screens' TabHeader carries the
 *  title, search and gear.
 *
 *  Every band exposes `data-scroll-edge="on|off"` (F020): it takes the glass bar material and its
 *  hairline once whatever scrolls under it has scrolled more than 4 px.
 */

import { BookOpen, Rows3 } from 'lucide-react';
import { MiniPill } from '@/components/system/SessionPill';
import { useMediaQuery } from '@/components/system/Sheet';
import { IconToggleGroup, TitleCapsule } from '@/components/system/ReaderChrome';
import type { Layout } from '@/lib/quran/types';
import { useReaderLocation } from '@/lib/nav';
import { juzOfPage, surahsOfPage } from '@/lib/quran/meta';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';
import { setBandLeadingSlot } from './band-slot';
import { AaButton, GearButton, SearchCapsule, SearchCircle } from './ChromeButtons';
import { DesktopTabBar, PhoneTabBar, useLiveSession, useRoute } from './ShellTabBar';
import { useShellScrollEdge } from './useShellScrollEdge';

const LAYOUTS = [
  { value: 'mushaf', label: 'Mushaf layout', switchLabel: 'Switch to mushaf', icon: BookOpen },
  { value: 'verses', label: 'Verse by verse layout', switchLabel: 'Switch to verse by verse', icon: Rows3 },
] as const;

const BAND = 'sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-[background-color,box-shadow] duration-[var(--dur-base)] ease-[var(--ease-standard)]';

/** The reader's top band (F022, F023, F024). */
export function ReaderTopBand(): React.JSX.Element {
  const { page } = useReaderLocation();
  const layout = useSettings((s) => s.layout);
  const setSetting = useSettings((s) => s.set);
  const setJumpOpen = useUi((s) => s.setJumpOpen);
  const wide = useMediaQuery('(min-width: 768px)');
  const desktop = useMediaQuery('(min-width: 1024px)');
  const edge = useShellScrollEdge(true);

  return (
    <header data-top-band="reader" data-scroll-edge={edge ? 'on' : 'off'} className={cn(BAND, edge && 'glass-bar')}>
      <div
        className={cn(
          'grid items-center gap-2',
          // under 1024 the side columns size to their content and the tab pill centres in what is
          // left (as on the tab band), so "Juz 3 · Page 50 ⌄" never runs under the pill at 768
          wide
            ? cn('h-16 px-6', desktop ? 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]' : 'grid-cols-[auto_minmax(0,1fr)_auto]')
            : 'h-[60px] grid-cols-[minmax(0,1fr)_auto] px-3',
        )}
      >
        {/* The tab nav comes first in DOM order (§3.1 content order); the grid places it centre. */}
        {wide && <DesktopTabBar className="col-start-2 row-start-1 justify-self-center" />}
        <div className="col-start-1 row-start-1 flex min-w-0 justify-start">
          <TitleCapsule
            surah={surahsOfPage(page)[0]}
            juz={juzOfPage(page)}
            page={page}
            showPage={layout !== 'mushaf'}
            onOpen={() => setJumpOpen(true)}
            className="max-w-full"
          />
        </div>
        <div className={cn('row-start-1 flex items-center justify-end gap-2', wide ? 'col-start-3' : 'col-start-2')}>
          <IconToggleGroup<Layout> aria-label="Layout" options={LAYOUTS} value={layout} onValueChange={(v) => setSetting('layout', v)} />
          <AaButton />
        </div>
      </div>
    </header>
  );
}

/**
 * Tablet and desktop band on the tabs and pushed views. The trailing group gives way before it can
 * reach the tab pill: "Continue recitation" in words only from 1440 px, the Search ⌘K capsule from
 * 1280 px (a search circle below), and under 1024 px the side columns size to their content and the
 * pill centres in what is left, so a back capsule, the mini pill, search and gear all fit at 768.
 */
function TabTopBand(): React.JSX.Element {
  const edge = useShellScrollEdge(false);
  const live = useLiveSession();
  const desktop = useMediaQuery('(min-width: 1024px)');
  const roomy = useMediaQuery('(min-width: 1280px)');
  const wideLive = useMediaQuery('(min-width: 1440px)');
  return (
    <header data-top-band="tabs" data-scroll-edge={edge ? 'on' : 'off'} className={cn(BAND, edge && 'glass-bar')}>
      <div
        className={cn(
          'grid h-16 items-center gap-3 px-6',
          desktop ? 'grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]' : 'grid-cols-[auto_minmax(0,1fr)_auto]',
        )}
      >
        <DesktopTabBar className="col-start-2 row-start-1 justify-self-center" />
        {/* TabHeader portals a pushed view's back capsule here. */}
        <div ref={setBandLeadingSlot} data-band-leading className="col-start-1 row-start-1 flex min-w-0 items-center justify-start" />
        <div className="col-start-3 row-start-1 flex min-w-0 items-center justify-end gap-2">
          {live && <MiniPill elapsed={live.elapsed} count={live.count} wide={wideLive} />}
          {roomy ? <SearchCapsule /> : <SearchCircle />}
          <GearButton />
        </div>
      </div>
    </header>
  );
}

/** Phone bottom row off the reader: [tab bar][mini pill], floating over the scrolling content. */
function PhoneBottomRow(): React.JSX.Element {
  const live = useLiveSession();
  return (
    <div
      data-bottom-row="tabs"
      className="pointer-events-none fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center gap-2 [&>*]:pointer-events-auto"
    >
      <PhoneTabBar />
      {live && <MiniPill elapsed={live.elapsed} count={live.count} />}
    </div>
  );
}

export function AppHeader(): React.JSX.Element | null {
  const route = useRoute();
  const wide = useMediaQuery('(min-width: 768px)');
  // The design-system showcase (/showcase, unlinked) draws its own chrome.
  if (route === '/showcase') return null;
  if (route === '/') return <ReaderTopBand />;
  return wide ? <TabTopBand /> : <PhoneBottomRow />;
}
