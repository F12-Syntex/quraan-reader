'use client';

import { forwardRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/lib/utils';

/**
 * Buttons of the glass system (DESIGN_SYSTEM.md §7). Capsules and circles only; 44px is the default
 * hit target. `filled` is the one prominent action per screen; `glass` is for controls that float
 * over content; `gray` and `plain` are for everything inside a surface.
 */
export const glassButtonVariants = cva(
  [
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap select-none',
    'press focus-ring outline-none',
    'disabled:pointer-events-none disabled:opacity-40',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[1.15em]",
  ],
  {
    variants: {
      variant: {
        filled: 'bg-tint text-tint-foreground hover:bg-tint-pressed active:bg-tint-pressed',
        tinted: 'bg-tint-fill text-tint hover:bg-[color-mix(in_oklab,var(--tint)_24%,transparent)]',
        gray: 'bg-fill-tertiary text-label hover:bg-fill-secondary active:bg-fill',
        glass: 'glass glass-flat text-label hover:bg-[color-mix(in_oklab,var(--glass-regular),var(--label)_6%)]',
        plain: 'text-tint hover:bg-fill-quaternary active:bg-fill-tertiary',
        destructive: 'bg-[color-mix(in_oklab,var(--mistake)_14%,transparent)] text-mistake-text hover:bg-[color-mix(in_oklab,var(--mistake)_22%,transparent)]',
      },
      size: {
        sm: 'h-8 px-3 text-subhead',
        md: 'h-11 px-4 text-callout',
        lg: 'h-[3.125rem] px-5 text-headline',
      },
      shape: {
        capsule: '',
        circle: 'aspect-square px-0',
      },
    },
    defaultVariants: { variant: 'gray', size: 'md', shape: 'capsule' },
  },
);

/** A 16 px activity arc (busy state). Spins; under reduced motion it spins slower, never stops. */
export function Spinner({ className }: { className?: string }): React.JSX.Element {
  return (
    <svg viewBox="0 0 16 16" aria-hidden data-spinner className={cn('spinner size-4', className)}>
      <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2" />
      <path d="M8 1.75a6.25 6.25 0 0 1 6.25 6.25" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {
  asChild?: boolean;
  /**
   * Busy (Gate 3, point 6): a spinner over the label, which stays in place (invisible) so the width
   * never changes; `aria-busy`, and taps are ignored. Not available with `asChild`.
   */
  loading?: boolean;
}

export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(function GlassButton(
  { className, variant, size, shape, asChild = false, loading = false, type, onClick, children, ...props },
  ref,
) {
  const Comp = asChild ? Slot.Root : 'button';
  const busy = loading && !asChild;
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : (type ?? 'button')}
      data-variant={variant ?? 'gray'}
      data-loading={busy || undefined}
      aria-busy={busy || undefined}
      aria-disabled={busy || undefined}
      onClick={busy ? (e: React.MouseEvent<HTMLButtonElement>) => e.preventDefault() : onClick}
      className={cn(glassButtonVariants({ variant, size, shape }), busy && 'relative cursor-progress', className)}
      {...props}
    >
      {busy ? (
        <>
          <span className="inline-flex items-center gap-[inherit] opacity-0">{children}</span>
          <span className="absolute inset-0 grid place-items-center">
            <Spinner />
          </span>
        </>
      ) : (
        children
      )}
    </Comp>
  );
});
