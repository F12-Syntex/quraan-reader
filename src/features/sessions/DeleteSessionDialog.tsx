'use client';

import { useState } from 'react';
import { ConfirmDialog } from '@/components/system/ConfirmDialog';
import { GlassCheckbox } from '@/components/system/Controls';

/**
 * Delete confirmation (F207, LAYOUT_PLAN §3.15), opened from the detail's ⋯ menu. "Also delete its N
 * mistakes" is UNCHECKED every time the dialog opens: by default the session goes but its mistakes
 * stay in the history. The dialog stays open, spinning, until the delete has finished.
 */
export function DeleteSessionDialog({
  open,
  onOpenChange,
  mistakeCount,
  onConfirm,
  returnFocus,
}: {
  open: boolean;
  onOpenChange(open: boolean): void;
  mistakeCount: number;
  onConfirm(deleteMistakes: boolean): Promise<void>;
  /** The ⋯ trigger the dialog was opened from: focus goes back there on close. */
  returnFocus?: React.RefObject<HTMLElement | null>;
}): React.JSX.Element {
  const [alsoMistakes, setAlsoMistakes] = useState(false);
  const [pending, setPending] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setAlsoMistakes(false);
  }
  const n = mistakeCount;
  const noun = n === 1 ? 'mistake' : 'mistakes';

  const confirm = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      await onConfirm(alsoMistakes && n > 0);
    } finally {
      setPending(false);
      onOpenChange(false);
    }
  };

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(v) => {
        if (!pending) onOpenChange(v);
      }}
      title="Delete this session?"
      message={
        n === 0
          ? 'It has no mistakes. Only the session record is removed.'
          : `The session is removed from your history. Its ${n} ${noun} are kept and still count towards your progress, unless you choose to delete them too.`
      }
      body={
        n > 0 ? (
          <GlassCheckbox
            label={`Also delete its ${n} ${noun}`}
            checked={alsoMistakes}
            onCheckedChange={(v) => setAlsoMistakes(v === true)}
            disabled={pending}
            data-delete-mistakes-box
          />
        ) : undefined
      }
      destructive
      confirmLabel={alsoMistakes && n > 0 ? `Delete session and ${n} ${noun}` : 'Delete session'}
      onConfirm={confirm}
      pending={pending}
      confirmData={{ 'data-confirm-delete': true }}
      data={{ 'data-delete-dialog': true }}
      returnFocus={returnFocus}
    />
  );
}
