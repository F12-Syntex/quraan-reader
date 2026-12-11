/*
 * One header style per level, app-wide (GATE4 polish: "choose one style per level").
 *
 * - `section` (default): an in-page section such as "Recent sessions", "By surah" or "Mistakes in
 *   reading order". Title 3, semibold, primary label colour, sentence case.
 * - `group`: the header of an inset grouped list (settings "Reading", "Data", the ayah sheet's
 *   groups). Footnote, regular weight, secondary label colour, sentence case. No caps, no tracking.
 *
 * Both sit on the list card's text column (16 px inset) and can carry a trailing link or count.
 * Pass the text in sentence case; the component never transforms it.
 */

import { cn } from '@/lib/utils';

export type SectionHeaderLevel = 'section' | 'group';

export type SectionHeaderProps = {
  /** The heading text, in sentence case ("Recent sessions", "By surah"). Omit for a trailing-only row. */
  children?: React.ReactNode;
  /** `section` = in-page section header (default). `group` = grouped-list header. */
  level?: SectionHeaderLevel;
  /** Heading element. Defaults to h2 for `section`, h3 for `group`. */
  as?: 'h2' | 'h3' | 'h4';
  /** Id on the heading element, for `aria-labelledby` on the enclosing section. */
  id?: string;
  /** Right-aligned link, count or control ("See all ›", "12 with mistakes"). */
  trailing?: React.ReactNode;
  /** Classes for the outer row (e.g. to change the inset in a pane: `px-1`). */
  className?: string;
} & Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'id'>;

export function SectionHeader({ children, level = 'section', as, id, trailing, className, ...rest }: SectionHeaderProps): React.JSX.Element {
  const H = as ?? (level === 'section' ? 'h2' : 'h3');
  const section = level === 'section';
  return (
    <div
      data-section-header={level}
      className={cn(
        'flex justify-between gap-3 px-4',
        section ? 'min-h-11 items-center pb-1' : 'min-h-8 items-end pb-1.5',
        trailing && section && 'pr-2',
        className,
      )}
      {...rest}
    >
      {children != null && children !== false && (
        <H id={id} className={cn('min-w-0', section ? 'text-title-3 text-label' : 'text-footnote text-label-secondary')}>
          {children}
        </H>
      )}
      {trailing && !children && <span className="flex-1" />}
      {trailing && <div className="flex shrink-0 items-center text-subhead text-label-secondary">{trailing}</div>}
    </div>
  );
}
