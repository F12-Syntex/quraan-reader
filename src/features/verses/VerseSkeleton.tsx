'use client';

/** Quiet stand-in for verse blocks while data or fonts load (never shows glyph text). */
export function VerseSkeleton({ blocks = 3 }: { blocks?: number }): React.JSX.Element {
  return (
    <div role="status" aria-label="Loading verses" data-skeleton="true">
      {Array.from({ length: blocks }, (_, b) => (
        <div key={b} className={b > 0 ? 'border-t border-border py-10' : 'py-10'}>
          <div className="mb-6 h-2.5 w-8 rounded-full bg-foreground/[0.06] motion-safe:animate-pulse" />
          <div className="flex flex-col items-end gap-4">
            <div className="h-4 w-[92%] rounded-full bg-foreground/[0.06] motion-safe:animate-pulse" />
            <div className="h-4 w-[58%] rounded-full bg-foreground/[0.06] motion-safe:animate-pulse" />
          </div>
          <div className="mt-7 flex flex-col gap-2.5">
            <div className="h-2.5 w-[86%] rounded-full bg-foreground/[0.045] motion-safe:animate-pulse" />
            <div className="h-2.5 w-[64%] rounded-full bg-foreground/[0.045] motion-safe:animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}
