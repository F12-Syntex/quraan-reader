'use client';

/*
 * The one sheet of the system (Gate 3, point 3). Anatomy adapted from the 21st.dev "Drawer" by
 * wensity (https://21st.dev/@wensity/components/drawer): an inset floating sheet with a grabber, a
 * titled header, a close control and a scroll body. Rebuilt on vaul and Radix Dialog (both already
 * in the stack) on our thick glass. `SheetSurface` is the shared skin; `Sheet` picks the form:
 *
 *  - phone (< 768 px), every sheet: the inset bottom sheet (vaul), modal, optional detents;
 *  - `desktop="inspector"` (default): from 1024 px a 360 px right panel under the top band
 *    (settings, ayah sheet), non-modal so the page stays live; below 1024 the bottom sheet;
 *  - `desktop="centre"`: a centred card (start sheet 480, summary 420), modal, scrim behind;
 *  - `desktop="anchored"`: a non-modal card in the right margin above the session pill, 340 wide,
 *    max 60vh (the live marks sheet, LAYOUT_PLAN §3.5). Words stay tappable; Esc closes it.
 */

import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Drawer } from 'vaul';
import { cn } from '@/lib/utils';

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

/**
 * Focus goes back to whatever opened a surface (DESIGN_DECISIONS: "Sheets take focus ... return it
 * to the trigger on close"). Our sheets are opened from state, not a Radix `Dialog.Trigger`, so
 * Radix's own close handler would focus a null trigger and leave focus on <body> (VALIDATION A3).
 * Spread the result on a Radix/vaul Content: `onOpenAutoFocus` notes the opener before focus moves
 * in; `onCloseAutoFocus` puts it back, but only when focus would otherwise be lost (on <body>, or
 * still inside the closing surface), so a surface opened from this one keeps its focus and a page
 * the reader clicked into while a non-modal sheet was open is left alone. When the opener has left
 * the DOM (a menu item, a Finish button that unmounts), `fallback` names where focus goes instead.
 */
export function useReturnFocus(fallback?: () => HTMLElement | null | undefined): {
  onOpenAutoFocus(e: Event): void;
  onCloseAutoFocus(e: Event): void;
} {
  const opener = useRef<HTMLElement | null>(null);
  const fallbackRef = useRef(fallback);
  useEffect(() => {
    fallbackRef.current = fallback;
  });
  const onOpenAutoFocus = useCallback(() => {
    const a = document.activeElement;
    opener.current = a instanceof HTMLElement && a !== document.body ? a : null;
  }, []);
  const onCloseAutoFocus = useCallback((e: Event) => {
    const from = opener.current;
    opener.current = null;
    const a = document.activeElement;
    const surface = e.target instanceof Node ? e.target : null;
    if (a && a !== document.body && !(surface && surface.contains(a))) return;
    const to = from?.isConnected ? from : fallbackRef.current?.();
    if (!to?.isConnected) return;
    e.preventDefault();
    to.focus({ preventScroll: true });
  }, []);
  return { onOpenAutoFocus, onCloseAutoFocus };
}

/** `data-*` hooks the check scripts query (e.g. `data-settings-sheet`), set on the dialog element. */
export type DataAttrs = Partial<Record<`data-${string}`, string | boolean>>;

/**
 * The sheet's look, without the dialog behaviour: grabber, title (with an optional subtitle), close
 * circle, body and footer. With an `action` (Finish on the live marks sheet) the title moves to the
 * leading edge and the action sits before the close circle. Static previews use it too.
 */
export function SheetSurface({
  title,
  subtitle,
  onClose,
  children,
  footer,
  titleSlot,
  action,
  grabber = true,
  className,
}: {
  title: string;
  subtitle?: React.ReactNode;
  onClose?(): void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Replace the plain title node (e.g. Drawer.Title / Dialog.Title for the accessible name). */
  titleSlot?: React.ReactNode;
  /** A header action before the close circle (e.g. Finish on the live marks sheet). */
  action?: React.ReactNode;
  /** Off for centred, inspector and anchored forms (they are not dragged). */
  grabber?: boolean;
  className?: string;
}): React.JSX.Element {
  return (
    <div data-sheet className={cn('glass-thick corner-continuous flex max-h-full flex-col overflow-hidden rounded-[var(--radius-4xl)]', className)}>
      {grabber ? <div aria-hidden className="mx-auto mt-2 h-[5px] w-9 shrink-0 rounded-full bg-fill" /> : <div aria-hidden className="h-2 shrink-0" />}
      <div className={cn('flex shrink-0 items-center gap-2 pr-3', action ? 'pl-4' : 'pl-14', subtitle ? 'min-h-14 py-1' : 'h-12')}>
        <div className={cn('flex min-w-0 flex-1 flex-col', action ? 'items-start' : 'items-center')}>
          {titleSlot ?? <h2 className="truncate text-headline text-label">{title}</h2>}
          {subtitle && <p className="max-w-full truncate text-footnote text-label-secondary tabular-nums">{subtitle}</p>}
        </div>
        {action}
        {!action && <span aria-hidden className="w-3" />}
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="press focus-ring flex size-8 shrink-0 items-center justify-center rounded-full bg-fill-tertiary text-label-secondary outline-none hover:bg-fill-secondary hover:text-label"
        >
          <X className="size-4" strokeWidth={2.4} aria-hidden />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
      {footer && <div className="shrink-0 px-4 pt-2 pb-4">{footer}</div>}
    </div>
  );
}

export interface SheetProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  subtitle?: React.ReactNode;
  /** Accessible description (visually hidden), e.g. "Changes apply as you make them." */
  description?: string;
  /** The form from 768 px up (`inspector` from 1024 only). Phones always get the bottom sheet. */
  desktop?: 'inspector' | 'centre' | 'anchored';
  /** Centre card width in px. */
  width?: number;
  /** Phone detents, as vaul snap points (fractions of the viewport). */
  snapPoints?: (number | string)[];
  /** Header action before the close circle (Finish on the live marks sheet). */
  action?: React.ReactNode;
  footer?: React.ReactNode;
  data?: DataAttrs;
  /** Where focus goes on close when the opener is gone (see `useReturnFocus`). */
  returnFocus?(): HTMLElement | null | undefined;
  children: React.ReactNode;
  className?: string;
}

/** Narrowest viewport with the inspector form; below it an inspector sheet is the bottom sheet. */
export const INSPECTOR_MIN = 1024;

export function Sheet(props: SheetProps): React.JSX.Element {
  const wide = useMediaQuery('(min-width: 768px)');
  const desktop = useMediaQuery(`(min-width: ${INSPECTOR_MIN}px)`);
  if (!wide) return <PhoneSheet {...props} />;
  if (props.desktop === 'centre') return <CentreSheet {...props} />;
  if (props.desktop === 'anchored') return <AnchoredSheet {...props} />;
  // Below 1024 the page has no room to slide out from under a 360 px inspector, which would cover
  // the paper and the session pill (GATE4, `settings-sheet-768`): tablets get the bottom sheet.
  if (!desktop) return <PhoneSheet {...props} />;
  return <InspectorSheet {...props} />;
}


function PhoneSheet({ open, onOpenChange, title, subtitle, description, snapPoints, action, footer, data, returnFocus, children, className }: SheetProps): React.JSX.Element {
  const focus = useReturnFocus(returnFocus);
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} snapPoints={snapPoints} autoFocus>
      <Drawer.Portal>
        <Drawer.Overlay className="glass-scrim fixed inset-0 z-50" />
        <Drawer.Content
          {...data}
          {...focus}
          data-sheet-form="phone"
          className={cn(
            'fixed inset-x-2 bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-lg flex-col outline-none',
            snapPoints ? 'h-[92dvh]' : 'max-h-[88dvh]',
          )}
        >
          <Drawer.Description className="sr-only">{description ?? title}</Drawer.Description>
          <SheetSurface
            title={title}
            subtitle={subtitle}
            action={action}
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

/** The inspector's width plus its right inset: its left edge is this far from the viewport's right. */
export const INSPECTOR_INSET = 360 + 24;

/** Elements Tab can reach inside `root` (or the document), in DOM order, visible and enabled. */
function tabbables(root: ParentNode = document): HTMLElement[] {
  const sel = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]';
  return Array.from(root.querySelectorAll<HTMLElement>(sel)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !(el as HTMLButtonElement).disabled &&
      !el.closest('[inert], [hidden], [aria-hidden="true"]') &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== 'hidden',
  );
}

/**
 * Keyboard side of the non-modal inspector (VALIDATION §4, A11Y-inspector-tab-reach). Radix's
 * FocusScope `loop` would wrap Tab inside the dialog even with `modal={false}`; this runs first (in
 * the capture phase) at the dialog's edges and hands focus back to the page instead: Shift+Tab from
 * the first control returns to the opener, Tab past the last goes to whatever follows the opener in
 * the page (the dialog is portalled to the end of <body>, so DOM order alone would leave the page).
 * Focus has already left when FocusScope's own handler runs, so it no longer wraps.
 */
function useInspectorTabOut(): {
  noteOpener(): void;
  onKeyDownCapture(e: React.KeyboardEvent<HTMLElement>): void;
} {
  const opener = useRef<HTMLElement | null>(null);
  const noteOpener = useCallback(() => {
    const a = document.activeElement;
    opener.current = a instanceof HTMLElement && a !== document.body ? a : null;
  }, []);
  const onKeyDownCapture = useCallback((e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return;
    const own = tabbables(e.currentTarget);
    if (!own.length) return;
    const at = document.activeElement;
    const first = own[0];
    const last = own[own.length - 1];
    if (e.shiftKey ? at !== first && at !== e.currentTarget : at !== last) return;
    const from = opener.current?.isConnected ? opener.current : null;
    const page = tabbables().filter((el) => !e.currentTarget.contains(el) && !el.closest('[role="dialog"]'));
    let to: HTMLElement | undefined;
    if (e.shiftKey) to = from ?? page[page.length - 1];
    else if (from) {
      to = page.find((el) => from.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) ?? page[0];
    } else to = page[0];
    if (!to) return;
    e.preventDefault();
    to.focus();
  }, []);
  return { noteOpener, onKeyDownCapture };
}

/**
 * The inspector starts under the top band (72) and ends 96 px above the bottom, 16 px clear of the
 * session pill wherever it docks (bottom-right margin, or the centred bottom band), so the pill never
 * peeks out under it (Gate 4, B1). Its body scrolls inside.
 *
 * It is a non-modal Radix dialog, not vaul (FINAL_GATE r2): vaul's Root never hands `modal={false}`
 * to Radix, so its "non-modal" drawer still set `pointer-events: none` on <body>, hid the page from
 * assistive tech and trapped focus, and the page-turn controls beside it could not be clicked.
 * Here the page stays live: no scrim, no focus trap (Tab and Shift+Tab leave it at its edges, see
 * `useInspectorTabOut`), outside taps (words, verse keys, chevrons) never close it; Esc and the
 * close button do. It slides in with the page's spring (instant under
 * reduced motion, where the token durations collapse) and fades out.
 */
function InspectorSheet({ open, onOpenChange, title, subtitle, description, action, footer, data, returnFocus, children, className }: SheetProps): React.JSX.Element {
  const focus = useReturnFocus(returnFocus);
  const tab = useInspectorTabOut();
  const content = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <Dialog.Portal>
        <Dialog.Content
          ref={content}
          {...data}
          {...focus}
          onOpenAutoFocus={(e) => {
            tab.noteOpener();
            focus.onOpenAutoFocus(e);
          }}
          onKeyDownCapture={tab.onKeyDownCapture}
          // Esc dismisses the inspector from anywhere, also after Tab took the reader out to the page;
          // either way focus goes back to the opener (pulled in first, so `useReturnFocus` returns it)
          onEscapeKeyDown={() => {
            if (content.current && !content.current.contains(document.activeElement)) content.current.focus();
          }}
          data-sheet-form="inspector"
          onInteractOutside={(e) => e.preventDefault()}
          className={cn(
            'fixed top-[72px] right-6 z-40 flex max-h-[calc(100dvh-168px)] w-[360px] flex-col outline-none',
            'transition-[translate,opacity] duration-(--dur-spring-smooth) ease-(--ease-spring-smooth)',
            'starting:translate-x-[calc((100%+24px)*var(--motion-distance,1))] starting:opacity-0',
            'data-[state=closed]:animate-[hifz-fade-out_var(--dur-fast)_var(--ease-in-soft)_both]',
          )}
        >
          <Dialog.Description className="sr-only">{description ?? title}</Dialog.Description>
          <SheetSurface
            title={title}
            subtitle={subtitle}
            action={action}
            grabber={false}
            onClose={() => onOpenChange(false)}
            footer={footer}
            className={cn('[--glass-elevation:var(--elev-overlay)]', className)}
            titleSlot={<Dialog.Title className="truncate text-headline text-label">{title}</Dialog.Title>}
          >
            {children}
          </SheetSurface>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CentreSheet({ open, onOpenChange, title, subtitle, description, width = 480, action, footer, data, returnFocus, children, className }: SheetProps): React.JSX.Element {
  const focus = useReturnFocus(returnFocus);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="glass-scrim fixed inset-0 z-50 data-[state=open]:animate-[hifz-fade-in_var(--dur-base)_var(--ease-out-soft)]" />
        <Dialog.Content
          {...data}
          {...focus}
          data-sheet-form="centre"
          className="fixed top-[12vh] left-1/2 z-50 flex max-h-[76vh] -translate-x-1/2 flex-col outline-none data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]"
          style={{ width: `min(${width}px, calc(100vw - 32px))` }}
        >
          <Dialog.Description className="sr-only">{description ?? title}</Dialog.Description>
          <SheetSurface
            title={title}
            subtitle={subtitle}
            action={action}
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

/** Non-modal: no scrim, no focus trap, outside taps (marking words) never close it; Esc does. */
function AnchoredSheet({ open, onOpenChange, title, subtitle, description, action, footer, data, returnFocus, children, className }: SheetProps): React.JSX.Element {
  const focus = useReturnFocus(returnFocus);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <Dialog.Portal>
        <Dialog.Content
          {...data}
          {...focus}
          data-sheet-form="anchored"
          onInteractOutside={(e) => e.preventDefault()}
          className="fixed right-6 bottom-[88px] z-40 flex max-h-[60vh] w-[340px] flex-col outline-none data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]"
        >
          <Dialog.Description className="sr-only">{description ?? title}</Dialog.Description>
          <SheetSurface
            title={title}
            subtitle={subtitle}
            action={action}
            grabber={false}
            onClose={() => onOpenChange(false)}
            footer={footer}
            className={cn('[--glass-elevation:var(--elev-overlay)]', className)}
            titleSlot={<Dialog.Title className="truncate text-headline text-label">{title}</Dialog.Title>}
          >
            {children}
          </SheetSurface>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
