'use client';

/**
 * Quiet stand-in for verse blocks while data or fonts load (never shows glyph text): the loaded
 * block's shape (Arabic lines from the right, the translation from the left) with the system shimmer.
 */
export function VerseSkeleton({ blocks = 3 }: { blocks?: number }): React.JSX.Element {
  return (
    <div role="status" aria-label="Loading verses" data-skeleton="true" className="flex flex-col gap-8 py-4">
      {Array.from({ length: blocks }, (_, b) => (
        <div key={b} className="flex flex-col">
          <div className="flex flex-col items-end gap-5 py-2">
            <span className="skeleton block h-4 w-[92%] rounded-full" />
            <span className="skeleton block h-4 w-[58%] rounded-full" />
          </div>
          <div className="mt-5 flex flex-col gap-2.5">
            <span className="skeleton block h-2.5 w-[86%] rounded-full" />
            <span className="skeleton block h-2.5 w-[64%] rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
