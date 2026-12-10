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

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {
  asChild?: boolean;
}

export const GlassButton = forwardRef<HTMLButtonElement, GlassButtonProps>(function GlassButton(
  { className, variant, size, shape, asChild = false, type, ...props },
  ref,
) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : (type ?? 'button')}
      data-variant={variant ?? 'gray'}
      className={cn(glassButtonVariants({ variant, size, shape }), className)}
      {...props}
    />
  );
});
