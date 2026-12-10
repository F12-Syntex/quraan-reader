'use client';

/*
 * Adapted from the 21st.dev "Dropdown Menu" by Origin UI
 * (https://21st.dev/@originui/components/dropdown-menu, radio-items demo): the enhanced shadcn/Radix
 * dropdown with radio groups, labels and separators, and focus returned only on keyboard close.
 * Restyled as an iOS context menu: thick glass, 14 px corners, 44 px rows, a leading checkmark for
 * the chosen radio item, caps group labels.
 */

import { DropdownMenu as M } from 'radix-ui';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Menu = M.Root;
export const MenuTrigger = M.Trigger;
export const MenuRadioGroup = M.RadioGroup;

export function MenuContent({ className, sideOffset = 8, align = 'end', ...props }: React.ComponentProps<typeof M.Content>): React.JSX.Element {
  return (
    <M.Portal>
      <M.Content
        sideOffset={sideOffset}
        align={align}
        data-glass-menu
        className={cn(
          'glass-thick corner-continuous z-50 min-w-56 overflow-hidden rounded-[var(--radius-xl)] p-1.5 text-label outline-none',
          'data-[state=open]:animate-[hifz-pop_var(--dur-fast)_var(--ease-out-soft)]',
          className,
        )}
        {...props}
      />
    </M.Portal>
  );
}

export function MenuLabel({ className, ...props }: React.ComponentProps<typeof M.Label>): React.JSX.Element {
  return <M.Label className={cn('px-3 pt-2 pb-1 text-footnote font-semibold tracking-[0.06em] text-label-secondary uppercase', className)} {...props} />;
}

export function MenuSeparator({ className, ...props }: React.ComponentProps<typeof M.Separator>): React.JSX.Element {
  return <M.Separator className={cn('mx-1 my-1.5 h-px bg-separator', className)} {...props} />;
}

const item =
  'relative flex min-h-11 cursor-default items-center gap-2 rounded-[var(--radius-md)] pr-3 pl-9 text-body outline-none select-none ' +
  'data-[highlighted]:bg-fill-tertiary data-[disabled]:opacity-40';

export function MenuRadioItem({ className, children, ...props }: React.ComponentProps<typeof M.RadioItem>): React.JSX.Element {
  return (
    <M.RadioItem className={cn(item, className)} {...props}>
      <M.ItemIndicator className="absolute left-3 flex items-center text-tint">
        <Check className="size-4" strokeWidth={2.6} aria-hidden />
      </M.ItemIndicator>
      {children}
    </M.RadioItem>
  );
}

export function MenuItem({ className, destructive, ...props }: React.ComponentProps<typeof M.Item> & { destructive?: boolean }): React.JSX.Element {
  return <M.Item className={cn(item, 'pl-3', destructive && 'text-mistake-text', className)} {...props} />;
}
