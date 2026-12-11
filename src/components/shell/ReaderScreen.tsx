'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ActiveSessionWords } from '@/components/quran/ActiveSessionWords';
import { PhoneTabBar } from '@/components/shell/ShellTabBar';
import { AyahSheet } from '@/features/verses/AyahSheet';
import { VerseView } from '@/features/verses/VerseView';
import { MushafView } from '@/features/mushaf/MushafView';
import { DESKTOP_MIN, DOCK_MIN_MARGIN, FLOW_COLUMN, VERSE_PAPER, glyphColumn, paperWidth } from '@/features/mushaf/geometry';
import { SessionBar } from '@/features/memorise/SessionBar';
import { WordInteractionLayer } from '@/features/memorise/WordInteractionLayer';
import { touchSession } from '@/lib/db/actions';
import { useActiveSession } from '@/lib/db/hooks';
import { useRenderMode } from '@/lib/fonts/page-fonts';
import { useReaderLocation } from '@/lib/nav';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';
import { INSPECTOR_INSET } from '@/components/system/Sheet';
import { ContinuesCue } from './ContinuesCue';
import { ARROW_GAP, ARROW_STRIP, MarginArrows, PageNav } from './PageNav';
import { SkipToControls } from './SkipToControls';

const FOCUS_WAIT_MS = 4000;
const FOCUS_PULSE_MS = 1600;

const getMain = () => document.querySelector<HTMLElement>('main[data-layout]');

/** Waits (MutationObserver, <= 4 s) for the jump target in a ready reader, centres it and pulses it. */
function useFocusPulse(root: () => HTMLElement | null, verseKey: string | undefined, word: number | undefined, layout: string): void {
  useEffect(() => {
    if (!verseKey) return;
    const container = root();
    if (!container) return;
    let done = false;
    let clearTimer: number | undefined;
    const find = (): HTMLElement | null => {
      if (!container.querySelector('[data-reader-ready="true"]')) return null;
      const byWord = word !== undefined ? container.querySelector<HTMLElement>(`[data-word-key="${verseKey}:${word}"]`) : null;
      return byWord ?? container.querySelector<HTMLElement>(`[data-verse-key="${verseKey}"]`);
    };
    const apply = (): boolean => {
      const el = find();
      if (!el) return false;
      done = true;
      observer.disconnect();
      window.clearTimeout(giveUp);
      container.querySelectorAll('[data-focus]').forEach((n) => n.removeAttribute('data-focus'));
      el.scrollIntoView({ block: 'center', behavior: 'auto' });
      el.setAttribute('data-focus', '1');
      clearTimer = window.setTimeout(() => el.removeAttribute('data-focus'), FOCUS_PULSE_MS);
      return true;
    };
    const observer = new MutationObserver(() => {
      if (!done) apply();
    });
    const giveUp = window.setTimeout(() => observer.disconnect(), FOCUS_WAIT_MS);
    if (!apply()) observer.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-reader-ready'] });
    return () => {
      observer.disconnect();
      window.clearTimeout(giveUp);
      window.clearTimeout(clearTimer);
    };
  }, [root, verseKey, word, layout]);
}

/**
 * A page turn (and only a page turn: not a script, layout or size change) starts the new page at
 * the top of `main`, the reader's scroll container (F006; the window never scrolls here), and slides
 * the new paper in from its side once it is ready: in the RTL mushaf the next page arrives from the
 * left (DESIGN_SYSTEM §6, 24 px and a fade over --dur-page). The animation is a Web Animation with
 * no fill, so nothing lingers on the page afterwards; tints never animate on their own.
 */
function usePageTurn(page: number): void {
  const last = useRef(page);
  useLayoutEffect(() => {
    const from = last.current;
    if (from === page) return;
    last.current = page;
    const main = getMain();
    if (!main) return;
    main.scrollTop = 0;
    const dir = page > from ? 'next' : 'prev';
    let anim: Animation | undefined;
    const run = (): boolean => {
      const ready = main.querySelector<HTMLElement>(`[data-reader-ready="true"][data-page="${page}"]`);
      const paper = ready?.querySelector<HTMLElement>('[data-paper]');
      if (!paper) return false;
      const css = getComputedStyle(document.documentElement);
      const duration = parseFloat(css.getPropertyValue('--dur-page')) || 280;
      const distance = (parseFloat(css.getPropertyValue('--motion-distance')) || 0) * 24;
      const dx = dir === 'next' ? -distance : distance;
      anim = paper.animate(
        [
          { opacity: 0, translate: `${dx}px 0` },
          { opacity: 1, translate: '0 0' },
        ],
        { duration, easing: css.getPropertyValue('--ease-out-soft').trim() || 'ease-out' },
      );
      return true;
    };
    if (run()) return () => anim?.cancel();
    const observer = new MutationObserver(() => {
      if (run()) observer.disconnect();
    });
    observer.observe(main, { subtree: true, attributes: true, childList: true, attributeFilter: ['data-reader-ready'] });
    const giveUp = window.setTimeout(() => observer.disconnect(), 8000);
    return () => {
      observer.disconnect();
      window.clearTimeout(giveUp);
    };
  }, [page]);
}

/**
 * The top band (A's AppHeader, sticky in flow above us) has a height that changes with the
 * breakpoint and the safe area; the reader fills exactly the rest of the viewport, so the window
 * never scrolls and the bands never overlap the page.
 */
function useReaderTop(root: React.RefObject<HTMLDivElement | null>): number | null {
  const [top, setTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setTop(Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY)));
    measure();
    const band = document.querySelector('header[data-top-band]');
    const ro = new ResizeObserver(measure);
    if (band) ro.observe(band);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [root]);
  return top;
}

/**
 * Where the session pill sits from 1024 px: in the right margin (bottom-right, inset 24) when the
 * margin holds it, otherwise in a centred bottom band (LAYOUT_PLAN §3.1, the 1024-1279 rule). The
 * probe is sized as the paper would be with the pill in the margin, so the answer never flips the
 * layout that it measures.
 */
function useDock(probe: React.RefObject<HTMLDivElement | null>): 'margin' | 'band' {
  const [dock, setDock] = useState<'margin' | 'band'>('band');
  useLayoutEffect(() => {
    const el = probe.current;
    if (!el) return;
    const decide = () => {
      const vw = document.documentElement.clientWidth;
      const free = (vw - el.getBoundingClientRect().width) / 2;
      setDock(vw >= DESKTOP_MIN && free >= DOCK_MIN_MARGIN ? 'margin' : 'band');
    };
    decide();
    const ro = new ResizeObserver(decide);
    ro.observe(el);
    window.addEventListener('resize', decide);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', decide);
    };
  }, [probe]);
  return dock;
}

/**
 * Whether the page overflows its scrollport (`main`). A glyph page is drawn exact and normally fits;
 * where it cannot (a small phone under the floor, fontScale above 1, a very short window) it scrolls,
 * and then it gets the closed paper card and the continues cue like a flowing page (FINAL_GATE fix 1).
 * Framing changes no sizes, so the answer cannot flip-flop. Re-armed per page, layout and mode.
 */
function useOverflows(enabled: boolean, key: string): boolean {
  const [over, setOver] = useState(false);
  useEffect(() => {
    const main = getMain();
    if (!enabled || !main) return;
    const read = () => setOver(main.scrollHeight - main.clientHeight > 1);
    const ro = new ResizeObserver(read);
    ro.observe(main);
    const content = main.firstElementChild;
    if (content) ro.observe(content);
    // fonts, data and the fitted glyph size land inside the content without resizing `main`
    const mo = new MutationObserver(read);
    mo.observe(main, { subtree: true, attributes: true, attributeFilter: ['data-reader-ready', 'style'] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [enabled, key]);
  return enabled && over;
}

/** Room kept between the page (or its arrows) and the inspector's edge. */
const INSPECTOR_AIR = 16;
/** Room kept between the page (or its arrows) and the viewport's left edge while it slides (GATE r2). */
const EDGE_AIR = 24;

/**
 * Gate 4 (A1, B1): from 1024 px the settings and ayah inspectors (360 px at the right, under the top
 * band) must never cover a page arrow or leave one clickable under their edge. While one is open the
 * page column, its arrows and its status line slide left, re-centred in the space beside the
 * inspector as far as both arrows stay on screen (or, when nothing overlaps, they stay put). Where
 * the arrows cannot both fit (narrow desktops, the 640 px verse column), they are hidden, the page
 * turn falls back to the status-line chevrons, and the page alone moves out from under the glass as
 * far as it can. Measured from the paper frame, so it follows the script, layout and font scale.
 *
 * The same no-room rule holds with no inspector open (FINAL_GATE round 2): a large IndoPak page at
 * 1024 to 1199 px leaves the margins too narrow for the arrow lanes, so the arrows are hidden and
 * the status-line chevrons turn the page. The text keeps the size the reader chose, and the
 * document never scrolls sideways. Beside an open inspector the verse column and the flowing
 * mushaf column are capped to the room left of it (`--verse-max`, `--flow-max`), so they reflow
 * there instead of running under the glass, and both status-line chevrons stay clickable.
 */
function useInspectorShift(
  root: React.RefObject<HTMLDivElement | null>,
  frame: React.RefObject<HTMLDivElement | null>,
  open: boolean,
): { shift: number; arrowsHidden: boolean } {
  const [state, setState] = useState({ shift: 0, arrowsHidden: false });
  useLayoutEffect(() => {
    const r = root.current;
    const f = frame.current;
    if (!r || !f) return;
    const decide = () => {
      const vw = document.documentElement.clientWidth;
      if (vw < DESKTOP_MIN) {
        setState((s) => (s.shift === 0 && !s.arrowsHidden ? s : { shift: 0, arrowsHidden: false }));
        return;
      }
      const box = r.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const half = f.offsetWidth / 2;
      if (!open) {
        // both arrow lanes must fit beside the page inside the viewport, or they give way
        const reach = ARROW_GAP + ARROW_STRIP;
        const hide = cx - half - reach < 0 || cx + half + reach > vw;
        setState((s) => (s.shift === 0 && s.arrowsHidden === hide ? s : { shift: 0, arrowsHidden: hide }));
        return;
      }
      const edge = vw - INSPECTOR_INSET; // the inspector's left edge
      const centre = cx - edge / 2; // the shift that centres the page beside the inspector
      const fit = (reach: number): { min: number; max: number } => ({
        min: cx + half + reach + INSPECTOR_AIR - edge,
        max: cx - half - reach - EDGE_AIR,
      });
      const pick = ({ min, max }: { min: number; max: number }) => (min <= 0 ? 0 : Math.max(0, Math.round(Math.min(max, Math.max(min, centre)))));
      const arrows = fit(ARROW_GAP + ARROW_STRIP);
      const next = arrows.min <= arrows.max ? { shift: pick(arrows), arrowsHidden: false } : { shift: pick(fit(0)), arrowsHidden: true };
      setState((s) => (s.shift === next.shift && s.arrowsHidden === next.arrowsHidden ? s : next));
    };
    decide();
    const ro = new ResizeObserver(decide);
    ro.observe(f);
    ro.observe(r);
    window.addEventListener('resize', decide);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', decide);
    };
  }, [root, frame, open]);
  return state;
}

/**
 * The reader route (LAYOUT_PLAN §3.1, §3.2): reserved bands around the page, never chrome over it.
 *
 *   top band (A, in flow above) · main[data-layout] (the page, its own scroll container)
 *   · status line (page turn, folio, every memorise message) · bottom band (phone: tabs + pill;
 *   tablet and narrow desktop: the pill, centred; wide desktop: the pill docks in the right margin)
 *
 * On desktop the margins also hold the page arrows. The paper is opaque and nothing floats over it.
 *
 * Scrolling pages (verses, IndoPak and CSS tajweed) sit in a closed paper card (Gate 4, B2): the
 * card is a static frame behind `main`, and `main` (still the scroll container) is clipped to the
 * card (its rounded rectangle on phones, its top and bottom edges from 768), so text leaves through
 * the card's clean edge instead of a square cut. No fade: nothing is drawn over ayat (LAYOUT_PLAN
 * §0, rule 1). The exact QPC / COLR glyph pages keep their own paper while they fit, and take the
 * same card and cue when they have to scroll (FINAL_GATE fix 1).
 */
export function ReaderScreen(): React.JSX.Element {
  const location = useReaderLocation();
  const { page, focus, next, prev } = location;
  const layout = useSettings((s) => s.layout);
  const script = useSettings((s) => s.script);
  const fontScale = useSettings((s) => s.fontScale);
  const mistakeOverlay = useSettings((s) => s.mistakeOverlay);
  const mode = useRenderMode();
  const active = useActiveSession();
  const activeId = active?.id;
  const setRangeAnchor = useUi((s) => s.setRangeAnchor);
  const rootRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const top = useReaderTop(rootRef);
  const dock = useDock(probeRef);
  const inspectorOpen = useUi((s) => s.settingsOpen || s.ayahSheet !== null);
  const { shift, arrowsHidden } = useInspectorShift(rootRef, frameRef, inspectorOpen);

  useEffect(() => {
    if (activeId) touchSession(activeId, page).catch(() => {});
  }, [activeId, page]);

  // A range cannot span a page turn.
  useEffect(() => {
    setRangeAnchor(null);
  }, [page, setRangeAnchor]);

  usePageTurn(page);
  useFocusPulse(getMain, focus?.verseKey, focus?.word, layout);

  const mushaf = layout === 'mushaf';
  const glyph = mode === 'qpc' || mode === 'tajweed-colr';
  const paper = mushaf ? paperWidth(glyph ? glyphColumn() : FLOW_COLUMN) : VERSE_PAPER;
  const dockedPaper = mushaf ? paperWidth(glyph ? glyphColumn('var(--band-margin)') : FLOW_COLUMN) : VERSE_PAPER;
  // the closed, scrolling paper card (B2). Flowing pages always scroll inside it; exact glyph pages
  // keep their own paper while they fit, and take the card (and the cue) only when they overflow.
  const glyphOverflows = useOverflows(mushaf && glyph, `${page}-${mode}-${fontScale}`);
  const framed = !(mushaf && glyph) || glyphOverflows;
  const shifted: React.CSSProperties | undefined = shift ? { translate: `${-shift}px 0` } : undefined;
  // the inspector slide moves the page, so it uses the system spring (smooth: no bounce on paper),
  // paired with its own settle time; instant under reduced motion (DESIGN_SYSTEM §6)
  const slide = 'transition-[translate] duration-[var(--dur-spring-smooth)] ease-[var(--ease-spring-smooth)] motion-reduce:transition-none';

  return (
    <div
      ref={rootRef}
      data-reader-root
      data-dock={dock}
      data-snug={mushaf && inspectorOpen ? '' : undefined}
      data-inspector={inspectorOpen ? '' : undefined}
      className={cn(
        'relative flex w-full flex-col',
        // page geometry per breakpoint (geometry.ts): gutter, paper padding, gap under the band, bottom band
        '[--band-margin:8px] [--page-gutter:12px] [--page-pad-x:8px] [--page-pad-y:8px] [--page-top:4px] [--status-h:40px] [--verse-max:100%]',
        '[--band-b:calc(64px+max(12px,env(safe-area-inset-bottom)))]',
        // the glyph column's floor (geometry.ts): from 1024 the height fit wins down to 17 rem
        'lg:[--glyph-floor:17rem]',
        'md:[--band-b:88px] md:[--page-gutter:32px] md:[--page-pad-x:24px] md:[--page-pad-y:14px] md:[--page-top:8px] md:[--verse-max:600px]',
        'lg:[--band-b:80px] lg:[--page-gutter:24px] lg:[--page-pad-x:32px] lg:[--page-pad-y:12px] lg:[--page-top:4px] lg:[--verse-max:640px]',
        'lg:data-[dock=margin]:[--band-b:var(--band-margin)]',
        // beside an open inspector the mushaf paper's side margins tighten (32 to 24 px, the text
        // keeps its size), so a 1024 px window still leaves 24 px each side of the page (GATE r2)
        'lg:data-[snug]:[--page-pad-x:24px]',
        // beside an open inspector the flowing page and the verse column reflow (same text size) into
        // the room left of it: viewport less the inspector (384), its air (16) and the edge air (24)
        'lg:data-[inspector]:[--verse-max:min(640px,calc(100vw-424px))]',
        'lg:data-[inspector]:[--flow-max:calc(100vw-424px-2*var(--page-pad-x))]',
      )}
      style={
        {
          height: `calc(100dvh - ${top ?? 64}px)`,
          '--reader-top': `${top ?? 64}px`,
          '--mushaf-scale': String(fontScale),
          '--paper-w': paper,
        } as React.CSSProperties
      }
    >
      <SkipToControls />
      {/* desktop: centre the page and its status line in the space between the bands */}
      {mushaf && <div aria-hidden className="hidden min-h-0 shrink lg:block lg:flex-1" />}
      <div
        data-page-column
        data-inspector-shift={shift || undefined}
        className={cn('relative flex min-h-0 flex-col [container-type:inline-size]', mushaf ? 'shrink' : 'flex-1', slide)}
        style={{ ...shifted, '--frame-b': mushaf ? '0px' : '12px' } as React.CSSProperties}
      >
        {/* the paper card behind a scrolling page; on glyph pages only a measure for the shift */}
        <div
          ref={frameRef}
          aria-hidden
          data-paper-frame={framed ? '' : undefined}
          className={cn(
            'pointer-events-none absolute top-[var(--page-top)] bottom-[var(--frame-b)] left-1/2 w-[var(--paper-w)] -translate-x-1/2',
            framed ? 'paper corner-continuous rounded-[var(--radius-2xl)]' : 'invisible',
          )}
        />
        <main
          data-overlay={mistakeOverlay}
          data-layout={layout}
          data-script={script}
          data-framed={framed || undefined}
          className={cn(
            'relative min-h-0 w-full overflow-x-clip overflow-y-auto overscroll-contain [container-type:inline-size]',
            !mushaf && 'flex-1',
            framed && [
              '[scrollbar-width:none]',
              // phones: the card's rounded rectangle; from 768 the column is paper-width already
              // (inner padding >= the 20 px radius), so only top and bottom are cut and the
              // margins stay part of `main` for wheel and drag (PageNav takes swipes from the
              // whole column, so the phone gutters still turn the page, F042)
              '[clip-path:inset(var(--page-top)_calc((100%-var(--paper-w))/2)_var(--frame-b)_round_var(--radius-2xl))]',
              'md:[clip-path:inset(var(--page-top)_0_var(--frame-b))]',
            ],
          )}
        >
          <ActiveSessionWords>
            <WordInteractionLayer>{mushaf ? <MushafView page={page} framed={framed} /> : <VerseView page={page} />}</WordInteractionLayer>
          </ActiveSessionWords>
        </main>
        <ContinuesCue enabled={framed} gap={!mushaf} page={page} layout={`${layout}-${script}`} />
        <MarginArrows page={page} onPrev={prev} onNext={next} hidden={arrowsHidden} />
      </div>
      <PageNav
        page={page}
        onPrev={prev}
        onNext={next}
        chevrons={arrowsHidden}
        className={cn('px-[var(--page-gutter)] lg:w-[var(--paper-w)] lg:px-0', slide)}
        style={shifted}
      />
      <div aria-hidden className={cn('min-h-0', mushaf ? 'flex-1' : 'h-0')} />
      <div
        data-reader-band
        data-dock={dock}
        className={cn(
          'group/band relative z-30 flex w-full shrink-0 items-center gap-2 px-3 pt-2 pb-[max(12px,env(safe-area-inset-bottom))]',
          'md:justify-center md:px-8 md:pt-4 md:pb-4 lg:pt-2',
          // under 360 (a 320 phone) the tab bar gives way so the pill keeps its "Start" word inside
          // the viewport: icon-only tabs (names stay as sr-only text), 44 px each
          'max-[359px]:[&_[data-tab-bar]_a>span]:sr-only max-[359px]:[&_[data-tab-bar]_a]:min-w-11',
          'lg:data-[dock=margin]:absolute lg:data-[dock=margin]:right-6 lg:data-[dock=margin]:bottom-6 lg:data-[dock=margin]:w-auto lg:data-[dock=margin]:p-0',
        )}
      >
        <PhoneTabBar />
        <div className="flex min-w-36 flex-1 md:w-[360px] md:flex-none lg:group-data-[dock=margin]/band:w-[340px]">
          <SessionBar />
        </div>
      </div>
      <div ref={probeRef} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 h-px" style={{ width: dockedPaper }} />
      <AyahSheet />
    </div>
  );
}
