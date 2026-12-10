'use client';

/*
 * Adapted from the 21st.dev "Dropdown Menu" by Origin UI
 * (https://21st.dev/@originui/components/dropdown-menu, radio-items demo): the enhanced shadcn/Radix
 * dropdown with radio groups, labels and separators, and focus returned only on keyboard close
 * (MenuContent tracks how the menu closed).
 * Restyled as an iOS context menu: thick glass, 14 px corners, 44 px rows, a leading checkmark for
 * the chosen radio item, caps group labels.
 */

import { useRef } from 'react';
import { DropdownMenu as M } from 'radix-ui';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Menu = M.Root;
export const MenuTrigger = M.Trigger;
export const MenuRadioGroup = M.RadioGroup;

/**
 * Focus goes back to the trigger only when the menu was closed from the keyboard (Escape, Enter or
 * Space on an item). After a pointer close (a tap on an item, outside, or on the trigger again) it
 * stays put, so a trigger wrapped in a `Tip` (the FilterCircle) does not reopen its tooltip after a
 * tap. The consumer's own handlers run first; an `onCloseAutoFocus` that calls `preventDefault`
 * still wins.
 */
export function MenuContent({
  className,
  sideOffset = 8,
  align = 'end',
  onPointerDown,
  onKeyDown,
  onPointerDownOutside,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof M.Content>): React.JSX.Element {
  const closedByPointer = useRef(false);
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
        onPointerDown={(e) => {
          closedByPointer.current = true;
          onPointerDown?.(e);
        }}
        onKeyDown={(e) => {
          closedByPointer.current = false;
          onKeyDown?.(e);
        }}
        onPointerDownOutside={(e) => {
          closedByPointer.current = true;
          onPointerDownOutside?.(e);
        }}
        onCloseAutoFocus={(e) => {
          onCloseAutoFocus?.(e);
          if (!e.defaultPrevented && closedByPointer.current) e.preventDefault();
          closedByPointer.current = false;
        }}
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
