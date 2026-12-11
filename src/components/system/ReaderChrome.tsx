'use client';

/*
 * The reader's top band parts (LAYOUT_PLAN §1.2), promoted from showcase markup at Gate 3.
 *
 * TitleCapsule (F022, F024): the surah name glyph, "Juz N", " · Page N" in verse layout only (the
 * mushaf prints its folio under the page), the ⌘K hint from `lg`, and a small ⌄ (the wireframe's
 * affordance) at every width. It opens the jump palette.
 * Keeps the current accessible name ("Juz 3, page 50. Jump to…") and `data-header-title`.
 *
 * IconToggleGroup (F023): from `sm`, two icon buttons with `aria-pressed` ("Mushaf layout",
 * "Verse by verse layout"); on phones, one circle that cycles and names the next state ("Switch to
 * verse by verse"). A pair of toggle buttons, not a radiogroup: the checks press them by name.
 */

import { ChevronDown, type LucideIcon } from 'lucide-react';
import { SurahName } from '@/components/quran/SurahName';
import { cn } from '@/lib/utils';
import { Kbd } from './Stats';

export function TitleCapsule({
  surah,
  juz,
  page,
  showPage = false,
  shortcut = true,
  onOpen,
  className,
}: {
  /** First surah on the page (its name glyph leads). */
  surah?: number;
  juz: number;
  page: number;
  /** Verse layout: append " · Page N". */
  showPage?: boolean;
  /** Show the ⌘K hint (from `lg`). */
  shortcut?: boolean;
  onOpen(): void;
  className?: string;
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Juz ${juz}, page ${page}. Jump to…`}
      data-header-title
      className={cn(
        'press focus-ring glass-thick glass-flat flex h-11 min-w-0 items-center gap-2.5 rounded-full pr-3 pl-4 text-label outline-none',
        className,
      )}
    >
      {surah !== undefined && <SurahName id={surah} className="translate-y-[0.06em] text-[1.45rem]" />}
      <span className="text-footnote whitespace-nowrap text-label-secondary tabular-nums">
        Juz {juz}
        {showPage && ` · Page ${page}`}
      </span>
      {shortcut && <Kbd className="hidden lg:inline-flex">⌘K</Kbd>}
      {/* the wireframe's ⌄: says "this opens something" (the jump palette), at every width */}
      <ChevronDown data-title-chevron className="-ml-1 size-3.5 shrink-0 text-label-secondary" strokeWidth={2.6} aria-hidden />
    </button>
  );
}

export interface IconToggleOption<T extends string> {
  value: T;
  /** Name of the button that selects it, e.g. "Mushaf layout". */
  label: string;
  /** Name of the phone circle when it would switch to this, e.g. "Switch to mushaf". */
  switchLabel: string;
  icon: LucideIcon;
}

export function IconToggleGroup<T extends string>({
  options,
  value,
  onValueChange,
  'aria-label': groupLabel,
  className,
}: {
  options: readonly [IconToggleOption<T>, IconToggleOption<T>];
  value: NoInfer<T>;
  onValueChange(value: NoInfer<T>): void;
  'aria-label': string;
  className?: string;
}): React.JSX.Element {
  const i = options.findIndex((o) => o.value === value);
  const next = options[(i + 1) % options.length];
  const NextIcon = next.icon;
  return (
    <>
      <div role="group" aria-label={groupLabel} data-icon-toggle className={cn('glass-thick glass-flat hidden h-11 items-center gap-0.5 rounded-full p-1 sm:flex', className)}>
        {options.map((o) => {
          const Icon = o.icon;
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              aria-label={o.label}
              data-option={o.value}
              onClick={() => onValueChange(o.value)}
              className={cn(
                'press focus-ring-inset grid size-9 place-items-center rounded-full outline-none transition-colors duration-[var(--dur-fast)]',
                on ? 'bg-lens-fill text-label' : 'text-label-secondary hover:text-label',
              )}
            >
              <Icon className="size-[18px]" aria-hidden />
            </button>
          );
        })}
      </div>
      <button
        type="button"
        aria-label={next.switchLabel}
        data-icon-toggle-cycle
        onClick={() => onValueChange(next.value)}
        className={cn('press focus-ring glass-thick glass-flat grid size-11 place-items-center rounded-full text-label outline-none sm:hidden', className)}
      >
        <NextIcon className="size-[18px]" aria-hidden />
      </button>
    </>
  );
}
