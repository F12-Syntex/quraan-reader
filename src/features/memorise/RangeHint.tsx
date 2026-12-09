'use client';

import { X } from 'lucide-react';

/** Slim chip shown while a range start is set. Tapping it (or Esc) cancels the range. */
export function RangeHint({ onCancel }: { onCancel(): void }): React.JSX.Element {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+3.5rem)] z-40 flex justify-center px-4">
      <button
        type="button"
        data-range-hint
        onClick={onCancel}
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
