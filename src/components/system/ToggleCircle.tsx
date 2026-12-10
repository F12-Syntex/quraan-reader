'use client';

import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tip } from './Tooltip';

/**
 * A 44px circular toggle (e.g. the Mistakes "Map" toggle, Gate 1 carry-over). Pressed is
 * unmistakable: the circle fills with the tint and the icon inverts, so state never relies on a
 * subtle shade. `aria-pressed` carries it for assistive tech. On desktop a hover/focus tooltip shows
 * the label, because a glyph alone does not say "map" (Gate 2, point 7). Pass `tip={false}` to skip it.
 */
export function ToggleCircle({
  icon: Icon,
  label,
  pressed,
  onPressedChange,
  tip = true,
  className,
}: {
  icon: LucideIcon;
  label: string;
  pressed: boolean;
  onPressedChange(pressed: boolean): void;
  tip?: boolean;
  className?: string;
}): React.JSX.Element {
  const button = (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      data-toggle-circle
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full press focus-ring outline-none',
        pressed
          ? 'bg-tint text-tint-foreground shadow-raised'
          : 'glass glass-flat text-label hover:text-tint',
        className,
      )}
    >
      <Icon className="size-[1.2rem]" strokeWidth={pressed ? 2.4 : 2} aria-hidden />
    </button>
  );
  return tip ? <Tip label={label}>{button}</Tip> : button;
}
