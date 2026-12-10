'use client';

/*
 * Adapted from the 21st.dev "Tooltip" by Origin UI (https://21st.dev/@originui/components/tooltip),
 * an enhanced shadcn/Radix tooltip. Kept: Radix behaviour (hover and keyboard focus open it, touch
 * does not), portal, side offset. Changed: a small glass-thick capsule on our type scale, no arrow,
 * a fade only (no zoom or slide), so it reads as a label rather than a popover.
 */

import { Tooltip as TooltipPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export const TipProvider = TooltipPrimitive.Provider;

/**
 * A hover/focus label for an icon-only control on desktop (e.g. the Mistakes "Map" toggle). It
 * repeats the control's accessible name for sighted pointer users; it never carries information
 * the name does not. Touch devices never see it (Radix opens tooltips on hover and focus only).
 */
export function Tip({
  label,
  children,
  side = 'bottom',
  className,
}: {
  label: React.ReactNode;
  children: React.ReactElement;
  side?: 'top' | 'bottom' | 'left' | 'right';
  className?: string;
}): React.JSX.Element {
  return (
    <TooltipPrimitive.Root delayDuration={400}>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          side={side}
          sideOffset={8}
          data-tip
          className={cn(
            'glass-thick z-50 rounded-full px-3 py-1 text-footnote font-semibold text-label [--glass-elevation:var(--elev-float)]',
            'data-[state=delayed-open]:animate-[hifz-fade-in_var(--dur-fast)_var(--ease-out-soft)] data-[state=instant-open]:animate-[hifz-fade-in_var(--dur-fast)_var(--ease-out-soft)]',
            className,
          )}
        >
          {label}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
