'use client';

import { RotateCw } from 'lucide-react';
import { ErrorState, GlassButton } from '@/components/system';

/**
 * A page that could not load (F044, F045, F305): centred in the page frame, so the frame keeps its
 * size and the folio and chevrons stay put. Never falls back to another font.
 */
export function PageError({ onRetry }: { onRetry(): void }): React.JSX.Element {
  return (
    <ErrorState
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
