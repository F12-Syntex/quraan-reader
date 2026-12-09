'use client';

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Calm full-width segmented control (a single-select ToggleGroup). Clicking the active segment
 * again emits "" from Radix; that is ignored so a value is always selected.
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  name,
}: {
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange(v: T): void;
  name: string;
}): React.JSX.Element {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => {
        const next = options.find((o) => o.value === v);
        if (next) onChange(next.value);
      }}
      aria-label={label}
      spacing={0}
      data-setting={name}
      className="grid w-full grid-flow-col auto-cols-fr gap-0 rounded-lg bg-muted/70 p-0.5"
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.value}
          value={o.value}
          data-option={o.value}
          className={cn(
            'h-9 w-full rounded-md! px-2 text-[0.8rem] font-normal text-muted-foreground transition-colors duration-150',
            'hover:bg-transparent hover:text-foreground',
            'data-[state=on]:bg-background data-[state=on]:font-medium data-[state=on]:text-foreground data-[state=on]:shadow-sm',
          )}
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
