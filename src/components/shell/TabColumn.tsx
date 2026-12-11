/*
 * The one content column of the tab screens and pushed views (GATE4 polish: "one rule for title left
 * edges"). Every tab (Progress, Mistakes with and without its pane, Sessions, the empty states) lays
 * out inside this frame, with its TabHeader as the first child, ABOVE any split grid, so every large
 * title sits on the same left edge: the content box's.
 *
 *   phone (< 768): full width, no inset (screens keep their own 16 px `px-4` content inset; the phone
 *                  TabHeader insets itself), title x = 16
 *   768 to 1023:   32 px side insets, title x = 32
 *   from 1024:     1008 px max, 24 px insets, a 960 px content box; title x = 32 at 1024, 240 at 1440
 *
 * Split views put their pane grid inside the same box, e.g. Mistakes `lg:grid-cols-[300px_minmax(0,1fr)]`
 * and Sessions `lg:grid-cols-[380px_minmax(0,1fr)]`, so the pane shares the title's left edge.
 * `padBottom` (default on) keeps the last row clear of the phone bottom row (tab bar, mini pill).
 */

import { cn } from '@/lib/utils';

/** The column classes, for a screen that must put them on its own element. */
export const TAB_COLUMN = 'mx-auto w-full md:px-8 lg:max-w-[1008px] lg:px-6';
/** Bottom clearance: the floating phone bottom row, then a calm 64 px from 768. */
export const TAB_COLUMN_BOTTOM = 'pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-16';

export function TabColumn({
  children,
  className,
  padBottom = true,
  ...rest
}: {
  children: React.ReactNode;
  className?: string;
  /** Bottom clearance for the phone bottom row (default true). */
  padBottom?: boolean;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'className'>): React.JSX.Element {
  return (
    <div data-tab-column className={cn(TAB_COLUMN, padBottom && TAB_COLUMN_BOTTOM, className)} {...rest}>
      {children}
    </div>
  );
}
