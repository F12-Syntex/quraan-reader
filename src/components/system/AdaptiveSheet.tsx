'use client';

/*
 * One sheet, three forms (LAYOUT_PLAN §3.4-§3.8), all on SheetSurface (21st.dev 31360, wensity
 * "Drawer"):
 *  - phone: the inset bottom sheet (vaul), optional detents (medium 55 %, large 92 %);
 *  - `inspector` from 768 px: a 360 px right panel under the top band (top 72, right 24), sized to
 *    its content, non-modal so the page stays live (ayah sheet, settings);
 *  - `centre` from 768 px: a centred card (start sheet 480, summary 420), modal, scrim behind.
 */

import { useSyncExternalStore } from 'react';
import { Dialog } from 'radix-ui';
import { Drawer } from 'vaul';
import { cn } from '@/lib/utils';
import { SheetSurface } from './GlassSheet';

/** Reactive media query (SSR: false). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export interface AdaptiveSheetProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  /** Accessible description (visually hidden), e.g. "Changes apply as you make them." */
  description?: string;
  /** The form from 768 px up. */
  wide?: 'inspector' | 'centre';
  /** Centre width in px (480 start sheet, 420 summary). */
  width?: number;
  /** Phone detents, as vaul snap points (fractions of the viewport). */
  snapPoints?: (number | string)[];
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function AdaptiveSheet(props: AdaptiveSheetProps): React.JSX.Element {
  const wide = useMediaQuery('(min-width: 768px)');
  if (!wide) return <PhoneSheet {...props} />;
  return props.wide === 'centre' ? <CentreSheet {...props} /> : <InspectorSheet {...props} />;
}

function PhoneSheet({ open, onOpenChange, title, description, snapPoints, footer, children, className }: AdaptiveSheetProps): React.JSX.Element {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} snapPoints={snapPoints} autoFocus>
      <Drawer.Portal>
        <Drawer.Overlay className="glass-scrim fixed inset-0 z-50" />
        <Drawer.Content
          data-adaptive-sheet="phone"
          className={cn(
            'fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-lg flex-col outline-none',
            snapPoints ? 'h-[92dvh]' : 'max-h-[88dvh]',
          )}
        >
          <Drawer.Description className="sr-only">{description ?? title}</Drawer.Description>
          <SheetSurface
            title={title}
            onClose={() => onOpenChange(false)}
            footer={footer}
            className={cn('h-full [--glass-elevation:var(--elev-modal)]', className)}
            titleSlot={<Drawer.Title className="truncate text-headline text-label">{title}</Drawer.Title>}
          >
            {children}
          </SheetSurface>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function InspectorSheet({ open, onOpenChange, title, description, footer, children, className }: AdaptiveSheetProps): React.JSX.Element {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} direction="right" modal={false} autoFocus>
      <Drawer.Portal>
        <Drawer.Content
          data-adaptive-sheet="inspector"
          className="fixed top-[72px] right-6 z-40 flex max-h-[calc(100dvh-96px)] w-[360px] flex-col outline-none"
        >
          <Drawer.Description className="sr-only">{description ?? title}</Drawer.Description>
          <SheetSurface
            title={title}
            grabber={false}
            onClose={() => onOpenChange(false)}
            footer={footer}
            className={cn('[--glass-elevation:var(--elev-overlay)]', className)}
            titleSlot={<Drawer.Title className="truncate text-headline text-label">{title}</Drawer.Title>}
          >
            {children}
          </SheetSurface>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function CentreSheet({ open, onOpenChange, title, description, width = 480, footer, children, className }: AdaptiveSheetProps): React.JSX.Element {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="glass-scrim fixed inset-0 z-50 data-[state=open]:animate-[hifz-fade-in_var(--dur-base)_var(--ease-out-soft)]" />
        <Dialog.Content
          data-adaptive-sheet="centre"
          className="fixed top-[12vh] left-1/2 z-50 flex max-h-[76vh] -translate-x-1/2 flex-col outline-none data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]"
          style={{ width: `min(${width}px, calc(100vw - 32px))` }}
        >
          <Dialog.Description className="sr-only">{description ?? title}</Dialog.Description>
          <SheetSurface
            title={title}
            grabber={false}
            onClose={() => onOpenChange(false)}
            footer={footer}
            className={cn('[--glass-elevation:var(--elev-modal)]', className)}
            titleSlot={<Dialog.Title className="truncate text-headline text-label">{title}</Dialog.Title>}
          >
            {children}
          </SheetSurface>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
