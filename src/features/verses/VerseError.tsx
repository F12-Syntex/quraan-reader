'use client';

import { RotateCw } from 'lucide-react';
import { ErrorState, GlassButton } from '@/components/system';

/** Verses, page data or a font failed (F066, F093): one retry, never a fallback font. */
export function VerseError({ onRetry, className }: { onRetry(): void; className?: string }): React.JSX.Element {
  return (
    <ErrorState
      className={className}
      title="Page not loaded"
      message="This page could not be loaded. Check your connection."
      action={
        <GlassButton variant="filled" onClick={onRetry}>
          <RotateCw aria-hidden />
          Try again
        </GlassButton>
      }
    />
  );
}
