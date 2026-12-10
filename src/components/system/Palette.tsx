'use client';

/*
 * Adapted from the 21st.dev "Command Palette" by rafa-porto
 * (https://21st.dev/@rafa-porto/components/command-palette): a cmdk palette in a modal with a
 * search row, grouped results with leading icons and trailing hints, and a keyboard-hint footer.
 * Restyled onto the system (LAYOUT_PLAN §1.6): a thick-glass card. On desktop it is centred, 560
 * wide, 18vh from the top, with "↑↓ navigate · ↵ open · esc close". On phones it sits at the
 * bottom with the field last (next to the thumb and the keyboard) and a detached ✕ circle beside
 * it. Its Raycast chrome (sidebar, action bar, gradients) is dropped. Shell only: the screens own
 * the query and the results.
 */

import { Command } from 'cmdk';
import { Dialog as D } from 'radix-ui';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMediaQuery, type DataAttrs } from './Sheet';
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
          data-palette={desktop ? 'desktop' : 'phone'}
          aria-describedby={undefined}
          className={cn(
            'fixed z-50 outline-none',
            desktop
              ? 'top-[18vh] left-1/2 w-[min(560px,calc(100vw-48px))] -translate-x-1/2 data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]'
              : 'inset-x-2 bottom-[max(8px,env(safe-area-inset-bottom))] flex items-end gap-2 data-[state=open]:animate-[hifz-sheet-up_var(--dur-base)_var(--ease-out-soft)]',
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
              'glass-thick corner-continuous flex min-w-0 flex-1 overflow-hidden rounded-[var(--radius-3xl)] [--glass-elevation:var(--elev-modal)]',
              desktop ? 'flex-col' : 'flex-col-reverse',
            )}
          >
            {field}
            {chips && <div className={cn('flex flex-wrap gap-1.5 px-4', desktop ? 'pb-2' : 'pt-1')}>{chips}</div>}
            <div className="h-px bg-separator" aria-hidden />
            {list}
            {desktop && (
              <div className="flex items-center gap-3 border-t-[0.5px] border-separator px-4 py-2 text-caption-1 text-label-secondary" aria-hidden>
                <span><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span>
                <span><Kbd>↵</Kbd> open</span>
                <span><Kbd>esc</Kbd> close</span>
              </div>
            )}
          </Command>
          {!desktop && (
            <D.Close aria-label="Close" className="glass-thick press focus-ring grid size-12 shrink-0 place-items-center rounded-full text-label outline-none [--glass-elevation:var(--elev-float)]">
              <X className="size-5" aria-hidden />
            </D.Close>
          )}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export function PaletteGroup({ heading, children }: { heading: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <Command.Group
      heading={heading}
      className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-footnote [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-label-secondary"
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
