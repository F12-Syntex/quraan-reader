'use client';

/*
 * Adapted from the 21st.dev "Alert Dialog" by shadcn/ui
 * (https://21st.dev/@shadcn/components/alert-dialog, destructive-button demo): Radix AlertDialog
 * with a title, a description, Cancel and a destructive action. Restyled as an iOS alert: a
 * thick-glass card (300 px on phones, 340 from 640 px), centred text, focus on Cancel so Enter never
 * destroys by accident. Phones (<640 px) stack the buttons full width, at least 44 px tall, with the
 * action on top; from 640 px they sit side by side, Cancel left and the action right. The DOM order
 * stays Cancel, action at every width (only the column is reversed), so focus order never changes
 * between breakpoints. Used for clear marks, delete session and import backup. `body` holds a
 * control under the message (the delete dialog's "Also delete its mistakes" box, F207);
 * `confirmData` carries the hook the checks click (e.g. `data-confirm-delete`, `data-import-merge`).
 */

import { AlertDialog as A } from 'radix-ui';
import { cn } from '@/lib/utils';
import { Spinner, glassButtonVariants } from './GlassButton';
import type { DataAttrs } from './Sheet';

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  pending = false,
  body,
  confirmData,
  data,
  returnFocus,
  children,
}: {
  open?: boolean;
  onOpenChange?(open: boolean): void;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** Call `e.preventDefault()` to keep the dialog open while work runs (then set `pending`). */
  onConfirm(e: React.MouseEvent<HTMLButtonElement>): void;
  /** Work in progress: both buttons disabled, the action shows a spinner (aria-busy). */
  pending?: boolean;
  /** A control under the message, e.g. a GlassCheckbox. */
  body?: React.ReactNode;
  /** Data hooks on the confirm button. */
  confirmData?: DataAttrs;
  /** Data hooks on the dialog. */
  data?: DataAttrs;
  /**
   * Where focus goes when the dialog closes, for a dialog opened from a menu item (the menu has
   * already closed, so Radix would otherwise return focus to whatever held it then). Ignored if the
   * element has left the page.
   */
  returnFocus?: React.RefObject<HTMLElement | null>;
  /** Optional trigger element. */
  children?: React.ReactElement;
}): React.JSX.Element {
  return (
    <A.Root open={open} onOpenChange={onOpenChange}>
      {children && <A.Trigger asChild>{children}</A.Trigger>}
      <A.Portal>
        <A.Overlay className="glass-scrim fixed inset-0 z-50 data-[state=open]:animate-[hifz-fade-in_var(--dur-base)_var(--ease-out-soft)]" />
        <A.Content
          {...data}
          data-confirm-dialog
          aria-busy={pending || undefined}
          onCloseAutoFocus={(e) => {
            const el = returnFocus?.current;
            if (el?.isConnected) {
              e.preventDefault();
              el.focus();
            }
          }}
          className={cn(
            'glass-thick corner-continuous fixed top-1/2 left-1/2 z-50 flex w-[min(300px,calc(100vw-48px))] -translate-x-1/2 sm:w-[340px] -translate-y-1/2 flex-col gap-1 rounded-[var(--radius-3xl)] p-5 text-center outline-none [--glass-elevation:var(--elev-modal)]',
            'data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]',
          )}
        >
          <A.Title className="text-headline text-label">{title}</A.Title>
          <A.Description className="text-footnote text-label-secondary">{message}</A.Description>
          {body && <div className="mt-3 rounded-[var(--radius-lg)] bg-fill-quaternary px-3 py-2.5">{body}</div>}
          {/* Phones: a column with the action on top (column-reverse; Cancel stays first in the DOM
              and keeps the initial focus). From 640 px: two equal capsules, Cancel left. */}
          <div className="mt-4 flex flex-col-reverse gap-2 sm:grid sm:grid-cols-2">
            <A.Cancel disabled={pending} className={cn(glassButtonVariants({ variant: 'gray', size: 'md' }), 'h-auto min-h-11 w-full py-2 whitespace-normal')}>
              {cancelLabel}
            </A.Cancel>
            <A.Action
              {...confirmData}
              onClick={onConfirm}
              disabled={pending}
              aria-busy={pending || undefined}
              className={cn(glassButtonVariants({ variant: destructive ? 'destructive' : 'filled', size: 'md' }), 'h-auto min-h-11 w-full py-2 whitespace-normal', pending && 'relative disabled:opacity-100')}
            >
              <span className={cn(pending && 'opacity-0')}>{confirmLabel}</span>
              {pending && (
                <span className="absolute inset-0 grid place-items-center">
                  <Spinner />
                </span>
              )}
            </A.Action>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
