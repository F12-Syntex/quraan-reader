'use client';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { WordKey } from '@/lib/quran/types';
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
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Clear this word&rsquo;s marks?</AlertDialogTitle>
          <AlertDialogDescription>
            {target
              ? `This deletes all ${plural(target.count, 'recorded mistake')} on ${target.wordKey}, from every session. You can undo this right after.`
              : ''}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            Clear marks
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
