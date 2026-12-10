'use client';

/*
 * The clear-marks confirm (LAYOUT_PLAN §3.15, F143): an Apple alert. It wears the system
 * ConfirmDialog's skin (thick glass card, centred title and sentence, Keep focused so Enter never
 * destroys), built locally because the alert's buttons must stack full width on phones (Gate 3,
 * round 2, point 5) and ConfirmDialog always sets them side by side. The destructive action is last.
 */

import { AlertDialog as A } from 'radix-ui';
import { glassButtonVariants } from '@/components/system';
import type { WordKey } from '@/lib/quran/types';
import { cn } from '@/lib/utils';
import { plural } from './session-utils';

/** Confirmation before deleting every recorded mistake of one word (its whole history). */
export function ClearMarksDialog({
  target,
  onCancel,
  onConfirm,
}: {
  target: { wordKey: WordKey; count: number } | null;
  onCancel(): void;
  onConfirm(): void;
}): React.JSX.Element {
  return (
    <A.Root
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <A.Portal>
        <A.Overlay className="glass-scrim fixed inset-0 z-50 data-[state=open]:animate-[hifz-fade-in_var(--dur-base)_var(--ease-out-soft)]" />
        <A.Content
          data-confirm-dialog
          data-clear-marks-dialog
          className={cn(
            'glass-thick corner-continuous fixed top-1/2 left-1/2 z-50 flex w-[min(300px,calc(100vw-48px))] -translate-x-1/2 -translate-y-1/2 flex-col gap-1 rounded-[var(--radius-3xl)] p-5 text-center outline-none [--glass-elevation:var(--elev-modal)] md:w-[340px]',
            'data-[state=open]:animate-[hifz-pop_var(--dur-base)_var(--ease-out-soft)]',
          )}
        >
          <A.Title className="text-headline text-label">Clear this word&rsquo;s marks?</A.Title>
          <A.Description className="text-footnote text-label-secondary">
            {target
              ? `This deletes all ${plural(target.count, 'recorded mistake')} on ${target.wordKey}, from every session. You can undo this right after.`
              : ''}
          </A.Description>
          <div className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-2">
            <A.Cancel className={cn(glassButtonVariants({ variant: 'gray', size: 'md' }), 'w-full')}>Keep</A.Cancel>
            <A.Action onClick={onConfirm} className={cn(glassButtonVariants({ variant: 'destructive', size: 'md' }), 'w-full')}>
              Clear marks
            </A.Action>
          </div>
        </A.Content>
      </A.Portal>
    </A.Root>
  );
}
