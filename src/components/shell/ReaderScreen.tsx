'use client';

import { useEffect } from 'react';
import { ActiveSessionWords } from '@/components/quran/ActiveSessionWords';
import { AyahSheet } from '@/features/verses/AyahSheet';
import { VerseView } from '@/features/verses/VerseView';
import { MushafView } from '@/features/mushaf/MushafView';
import { SessionBar } from '@/features/memorise/SessionBar';
import { WordInteractionLayer } from '@/features/memorise/WordInteractionLayer';
import { touchSession } from '@/lib/db/actions';
import { useActiveSession } from '@/lib/db/hooks';
import { useReaderLocation } from '@/lib/nav';
import { useSettings } from '@/lib/store/settings';
import { useUi } from '@/lib/store/ui';
import { PageNav } from './PageNav';

const FOCUS_WAIT_MS = 4000;
const FOCUS_PULSE_MS = 1600;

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

const getMain = () => document.querySelector<HTMLElement>('main[data-layout]');

/** The reader route: current page in the chosen layout, memorise layer, page navigation. */
export function ReaderScreen(): React.JSX.Element {
  const location = useReaderLocation();
  const { page, focus, next, prev } = location;
  const layout = useSettings((s) => s.layout);
  const script = useSettings((s) => s.script);
  const mistakeOverlay = useSettings((s) => s.mistakeOverlay);
  const active = useActiveSession();
  const activeId = active?.id;
  const setRangeAnchor = useUi((s) => s.setRangeAnchor);

  useEffect(() => {
    if (activeId) touchSession(activeId, page).catch(() => {});
  }, [activeId, page]);

  // A range cannot span a page turn.
  useEffect(() => {
    setRangeAnchor(null);
  }, [page, setRangeAnchor]);

  useFocusPulse(getMain, focus?.verseKey, focus?.word, layout);

  return (
    <main
      data-overlay={mistakeOverlay}
      data-layout={layout}
      data-script={script}
      className="min-h-[calc(100dvh-3rem)] pb-28"
    >
      <ActiveSessionWords>
        <WordInteractionLayer>
          {layout === 'mushaf' ? <MushafView page={page} /> : <VerseView page={page} />}
        </WordInteractionLayer>
      </ActiveSessionWords>
      <PageNav page={page} onPrev={prev} onNext={next} />
      <SessionBar />
      <AyahSheet />
    </main>
  );
}
