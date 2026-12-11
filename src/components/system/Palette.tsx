'use client';

/*
 * Adapted from the 21st.dev "Command Palette" by rafa-porto
 * (https://21st.dev/@rafa-porto/components/command-palette): a cmdk palette in a modal with a
 * search row, grouped results with leading icons and trailing hints, and a keyboard-hint footer.
 * Restyled onto the system (LAYOUT_PLAN §1.6): a thick-glass card. On desktop it is centred, 560
 * wide, 18vh from the top, with "↑↓ navigate · ↵ open · esc close". On phones it sits at the
 * bottom: a full-width results card, then the field (next to the thumb and the keyboard) in its own
 * capsule with a detached ✕ circle beside it; only the field row is narrowed for ✕ (Gate 4, A2).
 * Its Raycast chrome (sidebar, action bar, gradients) is dropped. Shell only: the screens own the
 * query and the results.
 */

import { Command } from 'cmdk';
import { Dialog as D } from 'radix-ui';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMediaQuery, useReturnFocus, type DataAttrs } from './Sheet';
import { Kbd } from './Stats';

export function GlassPalette({
  open,
  onOpenChange,
  title = 'Jump to',
  placeholder = 'Surah, 2:255, p 50, j 30…',
  query,
  onQueryChange,
  value,
  onValueChange,
  chips,
  empty,
  children,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  title?: string;
  placeholder?: string;
  query: string;
  onQueryChange(q: string): void;
  value?: string;
  onValueChange?(v: string): void;
  /** Grammar chips under the field (Chip elements). */
  chips?: React.ReactNode;
  /** Shown when there are no results. */
  empty?: React.ReactNode;
  children: React.ReactNode;
}): React.JSX.Element {
  const desktop = useMediaQuery('(min-width: 768px)');
  // Esc or ✕ puts focus back on the title capsule, search control or whatever opened it (A3).
  const focus = useReturnFocus();

  const field = (
    <div className="flex h-12 items-center gap-2 px-4">
      <Search className="size-4 shrink-0 text-label-secondary" aria-hidden />
      <Command.Input
        value={query}
        onValueChange={onQueryChange}
        placeholder={placeholder}
        aria-label={title}
        className="h-full min-w-0 flex-1 bg-transparent text-body text-label outline-none placeholder:text-label-tertiary"
      />
    </div>
  );

  const list = (
    <Command.List className="max-h-[min(24rem,50dvh)] overflow-y-auto overscroll-contain px-2 pb-2">
      <Command.Empty className="py-8 text-center text-subhead text-label-secondary">{empty ?? 'Nothing matches.'}</Command.Empty>
      {children}
    </Command.List>
  );

  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="glass-scrim fixed inset-0 z-50 data-[state=open]:animate-[hifz-fade-in_var(--dur-fast)_var(--ease-out-soft)]" />
        <D.Content
          {...focus}
          data-palette={desktop ? 'desktop' : 'phone'}
          aria-describedby={undefined}
          className={cn(
            'fixed z-50 outline-none',
            desktop
              ? 'top-[18vh] left-1/2 w-[min(560px,calc(100vw-48px))] -translate-x-1/2 data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]'
              : 'inset-x-2 bottom-[max(8px,env(safe-area-inset-bottom))] flex data-[state=open]:animate-[hifz-sheet-up_var(--dur-base)_var(--ease-out-soft)]',
          )}
        >
          <D.Title className="sr-only">{title}</D.Title>
          <Command
            shouldFilter={false}
            vimBindings={false}
            loop
            value={value}
            onValueChange={onValueChange}
            className={cn(
              'flex min-w-0 flex-1 flex-col',
              desktop && 'glass-thick corner-continuous overflow-hidden rounded-[var(--radius-3xl)] [--glass-elevation:var(--elev-modal)]',
              !desktop && 'flex-col-reverse gap-2',
            )}
          >
            {desktop ? (
              <>
                {field}
                {chips && <div className="px-4 pb-2">{chips}</div>}
                <div className="h-px bg-separator" aria-hidden />
                {list}
                <div className="flex items-center gap-3 border-t-[0.5px] border-separator px-4 py-2 text-caption-1 text-label-secondary" aria-hidden>
                  <span><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span>
                  <span><Kbd>↵</Kbd> open</span>
                  <span><Kbd>esc</Kbd> close</span>
                </div>
              </>
            ) : (
              <>
                {/* phone: the results card keeps the full width; only the field row makes room for ✕.
                    DOM order stays field, chips, results (focus lands in the field); drawn reversed. */}
                <div className="flex items-center gap-2">
                  <div className="glass-thick min-w-0 flex-1 rounded-full [--glass-elevation:var(--elev-modal)]">{field}</div>
                  <D.Close
                    aria-label="Close"
                    // inside <Command>, whose Enter handler would otherwise run the selected result
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') e.stopPropagation();
                    }}
                    className="glass-thick press focus-ring grid size-12 shrink-0 place-items-center rounded-full text-label outline-none [--glass-elevation:var(--elev-float)]">
                    <X className="size-5" aria-hidden />
                  </D.Close>
                </div>
                <div className="glass-thick corner-continuous flex min-w-0 flex-col-reverse overflow-hidden rounded-[var(--radius-3xl)] pt-2 [--glass-elevation:var(--elev-modal)]">
                  {chips && (
                    <>
                      <div className="px-4 py-2">{chips}</div>
                      <div className="h-px bg-separator" aria-hidden />
                    </>
                  )}
                  {list}
                </div>
              </>
            )}
          </Command>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export function PaletteGroup({ heading, children }: { heading: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <Command.Group
      heading={heading}
      className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-footnote [&_[cmdk-group-heading]]:text-label-secondary"
    >
      {children}
    </Command.Group>
  );
}

/** One result row. Any `data-*` attribute passed (e.g. `data-jump-item`) lands on the row itself. */
export function PaletteItem({
  value,
  onSelect,
  icon,
  title,
  detail,
  hint,
  ...data
}: {
  value: string;
  onSelect(): void;
  icon?: React.ReactNode;
  title: React.ReactNode;
  detail?: React.ReactNode;
  /** Trailing text, e.g. an Arabic surah name or a shortcut. */
  hint?: React.ReactNode;
} & DataAttrs): React.JSX.Element {
  return (
    <Command.Item
      {...data}
      value={value}
      onSelect={onSelect}
      className="flex min-h-11 cursor-default items-center gap-3 rounded-[var(--radius-md)] px-2 text-body text-label outline-none select-none data-[selected=true]:bg-fill-tertiary"
    >
      {icon && <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-fill-tertiary text-label-secondary [&_svg]:size-4">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">
        {title}
        {detail && <span className="ml-2 text-subhead text-label-secondary">{detail}</span>}
      </span>
      {hint && <span className="shrink-0 text-subhead text-label-secondary">{hint}</span>}
    </Command.Item>
  );
}
