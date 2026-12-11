'use client';

/*
 * Switch: adapted from the 21st.dev "Switch" by Halaska Studio
 * (https://21st.dev/@halaska-studio/components/switch, MIT): a role="switch" capsule whose thumb
 * slides on a spring. Rebuilt on Radix Switch at iOS proportions (51 x 31, 27 px thumb), tint when on.
 *
 * Slider: adapted from the 21st.dev "Slider" by Halaska Studio
 * (https://21st.dev/@halaska-studio/components/slider, MIT): a thin track with an accent fill and
 * a thumb that grows while held. Rebuilt on Radix Slider (keyboard, RTL, touch) with a 28 px white
 * thumb on a 4 px track, like iOS.
 *
 * Checkbox: our own, on Radix Checkbox (Gate 3: "also delete its mistakes" in the delete dialog,
 * F207). A 22 px rounded square, tint-filled with a white check when on; the label is the hit area.
 */

import { useId } from 'react';
import { Check } from 'lucide-react';
import { Checkbox as CheckboxPrimitive, Slider as SliderPrimitive, Switch as SwitchPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

export function GlassSwitch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>): React.JSX.Element {
  return (
    <SwitchPrimitive.Root
      data-glass-switch
      className={cn(
        'peer relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full p-0.5 outline-none focus-ring',
        'bg-fill transition-colors duration-[var(--dur-fast)] ease-[var(--ease-standard)] data-[state=checked]:bg-tint',
        'disabled:opacity-40',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'block size-[27px] rounded-full bg-white shadow-[0_3px_8px_rgb(0_0_0/0.15),0_1px_1px_rgb(0_0_0/0.16)]',
          'transition-transform duration-[var(--dur-spring-snappy)] ease-[var(--ease-spring-snappy)] data-[state=checked]:translate-x-5',
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export function GlassSlider({ className, 'aria-label': label, ...props }: React.ComponentProps<typeof SliderPrimitive.Root>): React.JSX.Element {
  // The name belongs on the thumb (role="slider"); on the role-less root span it is not allowed.
  return (
    <SliderPrimitive.Root
      data-glass-slider
      className={cn('relative flex h-11 w-full touch-none items-center select-none data-[disabled]:opacity-40', className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1 grow overflow-hidden rounded-full bg-fill">
        <SliderPrimitive.Range className="absolute h-full rounded-full bg-tint" />
      </SliderPrimitive.Track>
      {(props.value ?? props.defaultValue ?? [0]).map((_, i) => (
        <SliderPrimitive.Thumb
          key={i}
          aria-label={label}
          className={cn(
            'block size-7 rounded-full bg-white shadow-[0_0.5px_4px_rgb(0_0_0/0.12),0_6px_13px_rgb(0_0_0/0.12)] outline-none focus-ring',
            'transition-[scale] duration-[var(--dur-fast)] ease-[var(--ease-standard)] active:scale-110',
          )}
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export function GlassCheckbox({
  label,
  hint,
  className,
  id,
  ...props
}: { label: React.ReactNode; hint?: React.ReactNode } & React.ComponentProps<typeof CheckboxPrimitive.Root>): React.JSX.Element {
  const auto = useId();
  const cid = id ?? auto;
  return (
    <div className={cn('flex items-start gap-3 text-left', className)}>
      <CheckboxPrimitive.Root
        id={cid}
        data-glass-checkbox
        className={cn(
          'peer mt-px grid size-[22px] shrink-0 place-items-center rounded-[7px] outline-none focus-ring',
          'bg-fill-tertiary shadow-[inset_0_0_0_1.5px_var(--separator)] transition-colors duration-[var(--dur-fast)]',
          'data-[state=checked]:bg-tint data-[state=checked]:shadow-none disabled:opacity-40',
        )}
        {...props}
      >
        <CheckboxPrimitive.Indicator className="text-tint-foreground data-[state=checked]:animate-[hifz-pop_var(--dur-fast)_var(--ease-out-soft)]">
          <Check className="size-4" strokeWidth={3} aria-hidden />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <label htmlFor={cid} className="min-w-0 cursor-pointer text-subhead text-label select-none peer-disabled:cursor-default peer-disabled:opacity-40">
        {label}
        {hint && <span className="block text-footnote text-label-secondary">{hint}</span>}
      </label>
    </div>
  );
}
