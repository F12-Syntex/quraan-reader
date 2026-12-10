'use client';

/*
 * Adapted from the 21st.dev "Alert Dialog" by shadcn/ui
 * (https://21st.dev/@shadcn/components/alert-dialog, destructive-button demo): Radix AlertDialog
 * with a title, a description, Cancel and a destructive action. Restyled as an iOS alert: a 300 px
 * thick-glass card, centred text, two equal capsules (Cancel left, the action right), focus on
 * Cancel so Enter never destroys by accident. Used for clear marks, delete session, import backup.
 */

import { AlertDialog as A } from 'radix-ui';
import { cn } from '@/lib/utils';
import { glassButtonVariants } from './GlassButton';

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  children,
}: {
  open?: boolean;
  onOpenChange?(open: boolean): void;
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm(): void;
  /** Optional trigger element. */
  children?: React.ReactElement;
}): React.JSX.Element {
  return (
    <A.Root open={open} onOpenChange={onOpenChange}>
      {children && <A.Trigger asChild>{children}</A.Trigger>}
      <A.Portal>
        <A.Overlay className="glass-scrim fixed inset-0 z-50 data-[state=open]:animate-[hifz-fade-in_var(--dur-base)_var(--ease-out-soft)]" />
        <A.Content
          data-confirm-dialog
          className={cn(
            'glass-thick corner-continuous fixed top-1/2 left-1/2 z-50 flex w-[min(300px,calc(100vw-48px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-1 rounded-[var(--radius-3xl)] p-5 text-center outline-none [--glass-elevation:var(--elev-modal)]',
            'data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]',
          )}
        >
          <A.Title className="text-headline text-label">{title}</A.Title>
          <A.Description className="text-footnote text-label-secondary">{message}</A.Description>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <A.Cancel className={glassButtonVariants({ variant: 'gray', size: 'md' })}>{cancelLabel}</A.Cancel>
            <A.Action
              onClick={onConfirm}
              className={glassButtonVariants({ variant: destructive ? 'destructive' : 'filled', size: 'md' })}
            >
              {confirmLabel}
            </A.Action>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
