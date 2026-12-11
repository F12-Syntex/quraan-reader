'use client';

/*
 * One settings sheet (LAYOUT_PLAN §1.8, §3.8), opened by Aa on the reader and by the gear on the
 * other tabs. Phone and tablet (< 1024 px): the inset bottom sheet (88dvh cap, F180). From 1024 px:
 * the 360 px right inspector under the top band, non-modal, beside the page and never over it.
 *
 * The title is "Settings"; "Changes apply as you make them." is the dialog's accessible
 * description only. The gear opens it scrolled to Data (`openSettings('data')`).
 */

import { useEffect } from 'react';
import { Sheet } from '@/components/system/Sheet';
import { useUi } from '@/lib/store/ui';
import { takeSettingsSection } from './open-settings';
import { SettingsPanel } from './SettingsPanel';

const TITLE = 'Settings';
const DESCRIPTION = 'Changes apply as you make them.';

/** Scrolls the sheet body so the Data group sits at its top (after the sheet has laid out). */
function scrollToData(): () => void {
  let tries = 0;
  let frame = requestAnimationFrame(function step() {
    const target = document.querySelector<HTMLElement>('[data-settings-sheet] [data-section="backup"]');
    const scroller = target?.closest<HTMLElement>('.overflow-y-auto');
    if (!target || !scroller) {
      if (++tries < 30) frame = requestAnimationFrame(step);
      return;
    }
    const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - 4;
    scroller.scrollTop = Math.max(0, top);
  });
  return () => cancelAnimationFrame(frame);
}

export function SettingsSheet(): React.JSX.Element {
  const open = useUi((s) => s.settingsOpen);
  const setOpen = useUi((s) => s.setSettingsOpen);

  useEffect(() => {
    if (!open) return;
    if (takeSettingsSection() === 'data') return scrollToData();
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={setOpen} title={TITLE} description={DESCRIPTION} desktop="inspector" data={{ 'data-settings-sheet': true }}>
      <SettingsPanel />
    </Sheet>
  );
}
