'use client';

/*
 * Structure adapted from the 21st.dev "Segmented Control" by Halaska Studio
 * (https://21st.dev/@halaska-studio/components/segmented-control, MIT License, (c) Halaska):
 * a radiogroup whose thumb slides to the measured position of the checked segment, with roving
 * focus on the arrow keys. Rewritten typed, on our tokens, with a spring and equal-width segments
 * (under 360 px a segment takes its label's width when that would not fit its share).
 *
 * Two semantics, one look (Gate 3, point 2): `radio` (a setting's value: script, theme, unit) and
 * `tabs` (a control that swaps a panel: the start sheet's Surah / Pages / Juz, which the check
 * scripts query as `role="tab"`). Every segment carries `data-option="<value>"`, and optionally a
 * second hook such as `data-chip="<value>"`, because the checks click segments by those.
 */

import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<NoInfer<T>>[];
  value: T;
  onValueChange(value: NoInfer<T>): void;
  'aria-label': string;
  size?: 'sm' | 'md';
  /** `radio` (default): radiogroup/radio/aria-checked. `tabs`: tablist/tab/aria-selected + aria-controls. */
  semantics?: 'radio' | 'tabs';
  /** Base for the tab and panel ids (tabs only). Pair the panels with `segmentPanelProps`. */
  idBase?: string;
  /** A second per-segment data hook, e.g. `chip` renders `data-chip="<value>"`. */
  optionAttr?: string;
  className?: string;
}

/** Props for the panel a `semantics="tabs"` control shows: `<div {...segmentPanelProps(id, 'pages')}>`. */
export function segmentPanelProps(idBase: string, value: string): { role: 'tabpanel'; id: string; 'aria-labelledby': string; tabIndex: 0 } {
  return { role: 'tabpanel', id: `${idBase}-panel-${value}`, 'aria-labelledby': `${idBase}-tab-${value}`, tabIndex: 0 };
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onValueChange,
  size = 'md',
  semantics = 'radio',
  idBase,
  optionAttr,
  className,
  ...aria
}: SegmentedControlProps<T>): React.JSX.Element {
  const autoId = useId();
  const base = idBase ?? autoId;
  const tabs = semantics === 'tabs';
  const track = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);
  const [animate, setAnimate] = useState(false);

  const measure = useCallback(() => {
    const el = track.current?.querySelector<HTMLElement>('[data-checked="true"]');
    if (el) setThumb({ x: el.offsetLeft, w: el.offsetWidth });
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [measure, value, options]);

  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // first paint places the thumb without sliding in from 0
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(id);
    };
  }, [measure]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const i = options.findIndex((o) => o.value === value);
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % options.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + options.length) % options.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = options.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onValueChange(options[next].value);
    requestAnimationFrame(() => track.current?.querySelector<HTMLElement>('[data-checked="true"]')?.focus());
  };

  return (
    <div
      ref={track}
      role={tabs ? 'tablist' : 'radiogroup'}
      aria-label={aria['aria-label']}
      onKeyDown={onKeyDown}
      data-segmented
      className={cn(
        // equal segments; under 360 px (a 320 phone) a label that would not fit its share keeps its
        // own width, never overlapping or clipped, and the others share what is left
        'relative grid auto-cols-fr grid-flow-col rounded-full bg-fill-tertiary p-[3px] max-[359px]:auto-cols-[minmax(max-content,1fr)]',
        size === 'md' ? 'h-9' : 'h-8',
        className,
      )}
    >
      {thumb && (
        <span
          aria-hidden
          className="absolute top-[3px] bottom-[3px] left-0 rounded-full bg-control-thumb shadow-raised"
          style={{
            width: thumb.w,
            translate: `${thumb.x}px 0`,
            transition: animate
              ? 'translate var(--dur-spring-smooth) var(--ease-spring-smooth), width var(--dur-spring-smooth) var(--ease-spring-smooth)'
              : 'none',
          }}
        />
      )}
      {options.map((o) => {
        const checked = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role={tabs ? 'tab' : 'radio'}
            aria-checked={tabs ? undefined : checked}
            aria-selected={tabs ? checked : undefined}
            aria-controls={tabs ? `${base}-panel-${o.value}` : undefined}
            id={tabs ? `${base}-tab-${o.value}` : undefined}
            data-checked={checked}
            data-option={o.value}
            {...(optionAttr ? { [`data-${optionAttr}`]: o.value } : {})}
            tabIndex={checked ? 0 : -1}
            onClick={() => onValueChange(o.value)}
            className={cn(
              'relative z-10 flex min-w-0 items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap focus-ring-inset outline-none',
              'transition-colors duration-[var(--dur-fast)]',
              // under 360 px (a 320 phone) labels tighten a step so three fit beside the filters
              size === 'md' ? 'px-3 text-subhead max-[359px]:px-2 max-[359px]:text-footnote' : 'px-2 text-footnote max-[359px]:px-1.5',
              checked ? 'text-label' : 'text-label-secondary hover:text-label',
            )}
          >
            {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
