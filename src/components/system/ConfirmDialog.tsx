'use client';

/*
 * Adapted from the 21st.dev "Alert Dialog" by shadcn/ui
 * (https://21st.dev/@shadcn/components/alert-dialog, destructive-button demo): Radix AlertDialog
 * with a title, a description, Cancel and a destructive action. Restyled as an iOS alert: a 300 px
 * thick-glass card, centred text, two equal capsules (Cancel left, the action right), focus on
 * Cancel so Enter never destroys by accident. Used for clear marks, delete session, import backup.
 * `body` holds a control under the message (the delete dialog's "Also delete its mistakes" box,
 * F207); `confirmData` carries the hook the checks click (e.g. `data-confirm-delete`).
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
          className={cn(
            'glass-thick corner-continuous fixed top-1/2 left-1/2 z-50 flex w-[min(300px,calc(100vw-48px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-1 rounded-[var(--radius-3xl)] p-5 text-center outline-none [--glass-elevation:var(--elev-modal)]',
            'data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]',
          )}
        >
          <A.Title className="text-headline text-label">{title}</A.Title>
          <A.Description className="text-footnote text-label-secondary">{message}</A.Description>
          {body && <div className="mt-3 rounded-[var(--radius-lg)] bg-fill-quaternary px-3 py-2.5">{body}</div>}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <A.Cancel disabled={pending} className={glassButtonVariants({ variant: 'gray', size: 'md' })}>
              {cancelLabel}
            </A.Cancel>
            <A.Action
              {...confirmData}
              onClick={onConfirm}
              disabled={pending}
              aria-busy={pending || undefined}
              className={cn(glassButtonVariants({ variant: destructive ? 'destructive' : 'filled', size: 'md' }), 'h-auto min-h-11 py-2 whitespace-normal', pending && 'relative disabled:opacity-100')}
            >
              <span className={cn(pending && 'invisible')}>{confirmLabel}</span>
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
