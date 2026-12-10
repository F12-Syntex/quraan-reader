'use client';

/*
 * The shell's floating circles and capsules (LAYOUT_PLAN §1.2, §1.7, §1.8): Aa (reader settings),
 * the gear (settings scrolled to Data, off the reader), the search circle (phone tabs) and the
 * Search ⌘K capsule (tablet and desktop tabs). All 44 px, thick glass without its own elevation,
 * so they sit as calm as the title capsule.
 */

import { Search, Settings } from 'lucide-react';
import { Kbd } from '@/components/system/Stats';
import { Tip } from '@/components/system/Tooltip';
import { openSettings } from '@/features/settings/open-settings';
import { useUi } from '@/lib/store/ui';
import { cn } from '@/lib/utils';

const CIRCLE = 'press focus-ring glass-thick glass-flat grid size-11 shrink-0 place-items-center rounded-full text-label outline-none';

/** Aa: settings at Reading. Keeps the accessible name "Reading settings" (settings.cjs). */
export function AaButton({ className }: { className?: string }): React.JSX.Element {
  return (
    <button type="button" aria-label="Reading settings" data-settings-trigger="reading" onClick={() => openSettings('reading')} className={cn(CIRCLE, 'text-callout font-semibold', className)}>
      Aa
    </button>
  );
}

/** Gear: the same sheet, opened at Data. */
export function GearButton({ className }: { className?: string }): React.JSX.Element {
  return (
    <Tip label="Settings">
      <button type="button" aria-label="Settings" data-settings-trigger="data" onClick={() => openSettings('data')} className={cn(CIRCLE, className)}>
        <Settings className="size-5" aria-hidden />
      </button>
    </Tip>
  );
}

/** Phone tabs: a search circle that opens the jump palette. */
export function SearchCircle({ className }: { className?: string }): React.JSX.Element {
  const setJumpOpen = useUi((s) => s.setJumpOpen);
  return (
    <button type="button" aria-label="Jump to surah, verse or page" onClick={() => setJumpOpen(true)} className={cn(CIRCLE, className)}>
      <Search className="size-5" aria-hidden />
    </button>
  );
}

/** Tablet and desktop tabs: "Search ⌘K". */
export function SearchCapsule({ className }: { className?: string }): React.JSX.Element {
  const setJumpOpen = useUi((s) => s.setJumpOpen);
  return (
    <button
      type="button"
      aria-label="Jump to surah, verse or page"
      onClick={() => setJumpOpen(true)}
      className={cn('press focus-ring glass-thick glass-flat inline-flex h-11 shrink-0 items-center gap-2 rounded-full pr-2.5 pl-4 text-subhead font-semibold text-label outline-none', className)}
    >
      <Search className="size-4" aria-hidden />
      Search
      <Kbd className="hidden lg:inline-flex">⌘K</Kbd>
    </button>
  );
}
