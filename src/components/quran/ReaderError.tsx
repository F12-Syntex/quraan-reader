'use client';

import { Button } from '@/components/ui/button';

/** Shown when page data or a font failed to load. Never falls back to another font. */
export function ReaderError({ onRetry }: { onRetry(): void }): React.JSX.Element {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="text-sm text-muted-foreground">This page could not be loaded. Check your connection.</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
