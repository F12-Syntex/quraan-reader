'use client';

/*
 * The import confirm (LAYOUT_PLAN §3.15, F185): an Apple alert in the system ConfirmDialog's skin
 * (thick glass card, centred title and sentence, Cancel focused so Enter never merges by accident).
 * Built locally because an alert's buttons stack full width on phones (Gate 3, round 2, point 5)
 * and ConfirmDialog always sets them side by side. Merge is last; while it runs both buttons are
 * disabled and Merge shows a spinner (aria-busy), and the alert stays open until the work settles.
 */

import { AlertDialog as A } from 'radix-ui';
import { Spinner, glassButtonVariants } from '@/components/system/GlassButton';
import { cn } from '@/lib/utils';

export function ImportConfirm({
  open,
  onOpenChange,
  title,
  message,
  pending,
  onConfirm,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  message: React.ReactNode;
  pending: boolean;
  onConfirm(): void;
}): React.JSX.Element {
  return (
    <A.Root open={open} onOpenChange={onOpenChange}>
      <A.Portal>
        <A.Overlay className="glass-scrim fixed inset-0 z-50 data-[state=open]:animate-[hifz-fade-in_var(--dur-base)_var(--ease-out-soft)]" />
        <A.Content
          data-confirm-dialog
          data-import-confirm
          aria-busy={pending || undefined}
          className={cn(
            'glass-thick corner-continuous fixed top-1/2 left-1/2 z-50 flex w-[min(300px,calc(100vw-48px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-1 rounded-[var(--radius-3xl)] p-5 text-center outline-none [--glass-elevation:var(--elev-modal)] md:w-[340px]',
            'data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]',
          )}
        >
          <A.Title className="text-headline text-label">{title}</A.Title>
          <A.Description className="text-footnote text-label-secondary">{message}</A.Description>
          <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
            <A.Cancel disabled={pending} className={cn(glassButtonVariants({ variant: 'gray', size: 'md' }), 'w-full')}>
              Cancel
            </A.Cancel>
            <A.Action
              data-import-merge
              onClick={(e) => {
                // keep the alert open (busy) until the merge settles
                e.preventDefault();
                onConfirm();
              }}
              disabled={pending}
              aria-busy={pending || undefined}
              className={cn(glassButtonVariants({ variant: 'filled', size: 'md' }), 'w-full', pending && 'relative disabled:opacity-100')}
            >
              <span className={cn(pending && 'opacity-0')}>Merge</span>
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
