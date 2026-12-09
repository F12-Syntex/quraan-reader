'use client';

/** Quiet pulsing bars standing in for a page's lines while data or fonts load. */
export function PageSkeleton({ lines = 15 }: { lines?: number }): React.JSX.Element {
  return (
    <div className="flex w-full flex-col gap-[1.15em] py-2" role="status" aria-label="Loading page" data-skeleton="true">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className="h-[0.75em] rounded-full bg-foreground/[0.06] motion-safe:animate-pulse"
          style={{ width: i === lines - 1 ? '62%' : `${94 - ((i * 7) % 9)}%`, marginInlineStart: 'auto' }}
        />
      ))}
    </div>
  );
}
