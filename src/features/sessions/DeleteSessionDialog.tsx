'use client';

import { useId, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

/**
 * Delete confirmation. "Also delete its N mistakes" is UNCHECKED every time the dialog opens:
 * by default the session goes but its mistakes stay in the history.
 */
export function DeleteSessionDialog({
  mistakeCount,
  onConfirm,
}: {
  mistakeCount: number;
  onConfirm(deleteMistakes: boolean): Promise<void>;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [alsoMistakes, setAlsoMistakes] = useState(false);
  const [pending, setPending] = useState(false);
  const boxId = useId();
  const n = mistakeCount;
  const noun = n === 1 ? 'mistake' : 'mistakes';

  const onOpenChange = (v: boolean) => {
    if (pending) return;
    if (v) setAlsoMistakes(false);
    setOpen(v);
  };

  const confirm = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      await onConfirm(alsoMistakes && n > 0);
    } finally {
      setPending(false);
      setOpen(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="h-10 px-3 text-muted-foreground hover:text-destructive" data-delete-session>
          Delete session
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this session?</AlertDialogTitle>
          <AlertDialogDescription>
            {n === 0
              ? 'It has no mistakes. Only the session record is removed.'
              : `The session is removed from your history. Its ${n} ${noun} are kept and still count towards your progress, unless you choose to delete them too.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {n > 0 && (
          <div className="flex items-center gap-3 py-1">
            <Checkbox
              id={boxId}
              checked={alsoMistakes}
              onCheckedChange={(v) => setAlsoMistakes(v === true)}
              disabled={pending}
              data-delete-mistakes-box
            />
            <Label htmlFor={boxId} className="font-normal">
              Also delete its {n} {noun}
            </Label>
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={confirm} disabled={pending} data-confirm-delete>
            {pending ? 'Deleting…' : alsoMistakes && n > 0 ? `Delete session and ${n} ${noun}` : 'Delete session'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
