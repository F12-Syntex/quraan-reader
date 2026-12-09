'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { dismissMemoriseToast } from './session-utils';

/**
 * Slim chip shown while a range start is set. Tapping it (or Esc) cancels the range. It sits just
 * above the session bar, never over the text, so any visible word can end the range and the
 * long-press that set the anchor can never land on it.
 */
export function RangeHint({ onCancel }: { onCancel(): void }): React.JSX.Element {
  // Only a press that started on the chip cancels: the release of the long-press that created it
  // (which began on a word, before the chip existed) must not.
  const pressed = useRef(false);
  useEffect(() => {
    dismissMemoriseToast();
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4rem)] z-40 flex justify-center px-4 lg:right-6 lg:left-auto">
      <button
        type="button"
        data-range-hint
        onPointerDown={() => {
          pressed.current = true;
        }}
        onClick={(e) => {
          e.stopPropagation();
          // e.detail === 0: keyboard activation (Enter / Space)
          if (!pressed.current && e.detail !== 0) return;
          pressed.current = false;
          onCancel();
        }}
        className="pointer-events-auto flex h-10 items-center gap-2 rounded-full border border-border bg-card/95 pr-2 pl-4 text-sm text-foreground shadow-sm backdrop-blur-sm transition-opacity duration-150 animate-in fade-in-0 motion-reduce:animate-none"
      >
        <span className="size-1.5 rounded-full bg-mistake" aria-hidden />
        Tap the last word
        <span className="flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted-foreground">
          <X className="size-3.5" aria-hidden />
          Cancel
        </span>
      </button>
    </div>
  );
}
