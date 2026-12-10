'use client';

/*
 * Anatomy adapted from the 21st.dev "Drawer" by wensity
 * (https://21st.dev/@wensity/components/drawer): an inset floating bottom sheet with a grabber,
 * a titled header, a close control and a scroll body that keeps dragging out of the way.
 * Rebuilt on vaul (already in the stack, via shadcn) instead of Base UI, on our thick glass.
 */

import { X } from 'lucide-react';
import { Drawer } from 'vaul';
import { cn } from '@/lib/utils';

/**
 * The sheet's look, without the dialog behaviour: grabber, centred title, close circle, body.
 * Used by GlassSheet and by static previews so both are pixel-identical.
 */
export function SheetSurface({
  title,
  onClose,
  children,
  footer,
  titleSlot,
  grabber = true,
  className,
}: {
  title: string;
  onClose?(): void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Replace the plain title node (e.g. vaul's Drawer.Title for the accessible name). */
  titleSlot?: React.ReactNode;
  /** Off for centred sheets and inspectors (they are not dragged). */
  grabber?: boolean;
  className?: string;
}): React.JSX.Element {
  return (
    <div data-sheet className={cn('glass-thick corner-continuous flex max-h-full flex-col overflow-hidden rounded-[var(--radius-4xl)]', className)}>
      {grabber ? <div aria-hidden className="mx-auto mt-2 h-[5px] w-9 shrink-0 rounded-full bg-fill" /> : <div aria-hidden className="h-2 shrink-0" />}
      <div className="relative flex h-12 shrink-0 items-center justify-center px-14">
        {titleSlot ?? <h2 className="truncate text-headline text-label">{title}</h2>}
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="press focus-ring absolute top-1/2 right-3 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-fill-tertiary text-label-secondary outline-none hover:bg-fill-secondary hover:text-label"
        >
          <X className="size-4" strokeWidth={2.4} aria-hidden />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
        {children}
      </div>
      {footer && <div className="shrink-0 px-4 pt-2 pb-4">{footer}</div>}
    </div>
  );
}

/**
 * A modal bottom sheet: inset 8px from the screen edges, thick glass, scrim behind, spring in.
 * Phone form only; the desktop inspector form is built in Phase 3 on the same SheetSurface.
 */
export function GlassSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}): React.JSX.Element {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} autoFocus>
      <Drawer.Portal>
        <Drawer.Overlay className="glass-scrim fixed inset-0 z-50" />
        <Drawer.Content
          className="fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-h-[88dvh] max-w-lg flex-col outline-none"
        >
          {description && <Drawer.Description className="sr-only">{description}</Drawer.Description>}
          <SheetSurface
            title={title}
            onClose={() => onOpenChange(false)}
            footer={footer}
            className="[--glass-elevation:var(--elev-modal)]"
            titleSlot={<Drawer.Title className="truncate text-headline text-label">{title}</Drawer.Title>}
          >
            {children}
          </SheetSurface>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
