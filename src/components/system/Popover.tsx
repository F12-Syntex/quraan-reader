'use client';

/*
 * Adapted from the 21st.dev "Liquid Glass Hover Card" by obaidqatan
 * (https://21st.dev/@obaidqatan/components/liquid-glass-hover-card), the reference named for the
 * word popover in LAYOUT_PLAN §3.3: a frosted card with a top highlight and a pointer to its
 * trigger. Rebuilt on Radix Popover (click/tap, focus management, collision-aware placement above or
 * below so it never covers the word) with our thick glass; the reflection blob is dropped.
 */

import { Popover as P } from 'radix-ui';
import { cn } from '@/lib/utils';

export const GlassPopover = P.Root;
export const GlassPopoverTrigger = P.Trigger;
export const GlassPopoverAnchor = P.Anchor;
export const GlassPopoverClose = P.Close;

export function GlassPopoverContent({
  className,
  children,
  sideOffset = 10,
  collisionPadding = 16,
  ...props
}: React.ComponentProps<typeof P.Content>): React.JSX.Element {
  return (
    <P.Portal>
      <P.Content
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        data-glass-popover
        className={cn(
          'glass-thick corner-continuous z-50 w-[min(300px,calc(100vw-32px))] rounded-[var(--radius-2xl)] p-4 text-label outline-none',
          'data-[state=open]:animate-[hifz-pop_var(--dur-fast)_var(--ease-out-soft)]',
          className,
        )}
        {...props}
      >
        {children}
        {/* the pointer: a rotated square in the same material, its outer edges hairlined */}
        <P.Arrow asChild width={18} height={9}>
          <svg viewBox="0 0 18 9" aria-hidden className="fill-[var(--glass-thick-solid)] drop-shadow-[0_0.5px_0_var(--separator)]">
            <path d="M0 0 C5 0 6.5 7.5 9 7.5 S13 0 18 0 Z" />
          </svg>
        </P.Arrow>
      </P.Content>
    </P.Portal>
  );
}
