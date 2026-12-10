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
import { MarginArrows, PageNav } from './PageNav';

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
 * The reader route (LAYOUT_PLAN §3.1, §3.2): reserved bands around the page, never chrome over it.
 *
 *   top band (A, in flow above) · main[data-layout] (the page, its own scroll container)
 *   · status line (page turn, folio, every memorise message) · bottom band (phone: tabs + pill;
 *   tablet and narrow desktop: the pill, centred; wide desktop: the pill docks in the right margin)
 *
 * On desktop the margins also hold the page arrows. The paper is opaque and nothing floats over it.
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
  const top = useReaderTop(rootRef);
  const dock = useDock(probeRef);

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

  return (
    <div
      ref={rootRef}
      data-reader-root
      data-dock={dock}
      className={cn(
        'relative flex w-full flex-col',
        // page geometry per breakpoint (geometry.ts): gutter, paper padding, gap under the band, bottom band
        '[--band-margin:8px] [--page-gutter:12px] [--page-pad-x:8px] [--page-pad-y:8px] [--page-top:4px] [--status-h:40px] [--verse-max:100%]',
        '[--band-b:calc(64px+max(12px,env(safe-area-inset-bottom)))]',
        'md:[--band-b:88px] md:[--page-gutter:32px] md:[--page-pad-x:24px] md:[--page-pad-y:14px] md:[--page-top:8px] md:[--verse-max:600px]',
        'lg:[--band-b:80px] lg:[--page-gutter:24px] lg:[--page-pad-x:32px] lg:[--page-pad-y:12px] lg:[--page-top:4px] lg:[--verse-max:640px]',
        'lg:data-[dock=margin]:[--band-b:var(--band-margin)]',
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
      {/* desktop: centre the page and its status line in the space between the bands */}
      {mushaf && <div aria-hidden className="hidden min-h-0 shrink lg:block lg:flex-1" />}
      <div className={cn('relative flex min-h-0 flex-col', mushaf ? 'shrink' : 'flex-1')}>
        <main
          data-overlay={mistakeOverlay}
          data-layout={layout}
          data-script={script}
          className={cn('min-h-0 w-full overflow-x-clip overflow-y-auto overscroll-contain [container-type:inline-size]', !mushaf && 'flex-1')}
        >
          <ActiveSessionWords>
            <WordInteractionLayer>{mushaf ? <MushafView page={page} /> : <VerseView page={page} />}</WordInteractionLayer>
          </ActiveSessionWords>
        </main>
        <MarginArrows page={page} onPrev={prev} onNext={next} />
      </div>
      <PageNav page={page} onPrev={prev} onNext={next} className="px-[var(--page-gutter)] lg:w-[var(--paper-w)] lg:px-0" />
      <div aria-hidden className={cn('min-h-0', mushaf ? 'flex-1' : 'h-0')} />
      <div
        data-reader-band
        data-dock={dock}
        className={cn(
          'group/band relative z-30 flex w-full shrink-0 items-center gap-2 px-3 pt-2 pb-[max(12px,env(safe-area-inset-bottom))]',
          'md:justify-center md:px-8 md:pt-4 md:pb-4 lg:pt-2',
          'lg:data-[dock=margin]:absolute lg:data-[dock=margin]:right-6 lg:data-[dock=margin]:bottom-6 lg:data-[dock=margin]:w-auto lg:data-[dock=margin]:p-0',
        )}
      >
        <PhoneTabBar />
        <div className="flex min-w-0 flex-1 md:w-[360px] md:flex-none lg:group-data-[dock=margin]/band:w-[340px]">
          <SessionBar />
        </div>
      </div>
      <div ref={probeRef} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 h-px" style={{ width: dockedPaper }} />
      <AyahSheet />
    </div>
  );
}
