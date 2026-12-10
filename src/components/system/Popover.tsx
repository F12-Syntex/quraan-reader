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
  arrowPadding = 14,
  ...props
}: React.ComponentProps<typeof P.Content>): React.JSX.Element {
  return (
    <P.Portal>
      <P.Content
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        arrowPadding={arrowPadding}
        data-glass-popover
        className={cn(
          'glass-thick corner-continuous z-50 w-[min(300px,calc(100vw-32px))] rounded-[var(--radius-2xl)] p-4 text-label outline-none',
          'data-[state=open]:animate-[hifz-pop_var(--dur-fast)_var(--ease-out-soft)]',
          // Radix hides the pointer when it cannot sit exactly over the trigger's centre (a word at the
          // end of a line, under a full-width phone card). It still points at the word from the
          // nearest spot off the rounded corner (`arrowPadding`), so keep it shown.
          '[&>span:last-child]:visible!',
          className,
        )}
        {...props}
      >
        {children}
        {/* The pointer: a soft notch in the card's solid material. The card's own edge is a 0.5 px
            hairline plus a diffuse shadow, which a small notch does not carry, so its two outer edges
            get a hairline of their own; it tucks 1 px under the card so no seam shows at its base. */}
        <P.Arrow asChild width={22} height={11}>
          <svg viewBox="0 0 22 11" aria-hidden data-popover-arrow className="-mt-px overflow-visible fill-[var(--glass-thick-solid)] drop-shadow-[0_1px_1px_rgb(0_0_0/0.1)]">
            <path d="M0 0 C6.5 0 8.8 10 11 10 S15.5 0 22 0 Z" />
            <path
              d="M0 0.5 C6.5 0.5 8.8 10 11 10 S15.5 0.5 22 0.5"
              fill="none"
              className="stroke-[color-mix(in_oklab,var(--label)_24%,transparent)]"
              strokeWidth={1}
            />
          </svg>
        </P.Arrow>
      </P.Content>
    </P.Portal>
  );
}
