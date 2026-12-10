'use client';

/*
 * Structure adapted from the 21st.dev "Liquid Glass Tab Bar" components by floodesign
 * (https://21st.dev/@floodesign/components/liquid-glass-tab-bar) and pedro21062014
 * (https://21st.dev/@pedro21062014/components/liquid-glass-tab-bar): a floating glass capsule with
 * a lens that springs to the active tab. Rebuilt as a `nav` of links/buttons (aria-current), with a
 * CSS spring, our tokens, no web-font import and no drag physics. The SVG displacement edge of the
 * second was tried and cut at Gate 2 (only visible over stripes, Chromium-only, costs a filter).
 */

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TabItem {
  id: string;
  label: string;
  icon: LucideIcon;
  href?: string;
}

export interface TabBarProps {
  items: readonly TabItem[];
  value: string;
  onSelect?(id: string): void;
  /** phone: bottom capsule, icon over a 10px label. desktop: top-centre capsule, icon + label inline. */
  form: 'phone' | 'desktop';
  /**
   * Thick by default: measured over real scrolled content (the Arabic page, list rows, calendar
   * cells) regular glass drops secondary and tint labels below 4.5:1 (DESIGN_SYSTEM.md §7.1, Gate 2
   * point 6). `regular` only where nothing but the canvas can ever be behind the bar.
   */
  material?: 'regular' | 'thick';
  className?: string;
}

export function TabBar({ items, value, onSelect, form, material = 'thick', className }: TabBarProps): React.JSX.Element {
  const list = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<{ x: number; w: number } | null>(null);
  const [animate, setAnimate] = useState(false);

  const measure = useCallback(() => {
    const el = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (el) setLens({ x: el.offsetLeft, w: el.offsetWidth });
  }, []);

  useLayoutEffect(() => {
    measure();
  }, [measure, value]);

  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const id = requestAnimationFrame(() => setAnimate(true));
    return () => {
      ro.disconnect();
      cancelAnimationFrame(id);
    };
  }, [measure]);

  const phone = form === 'phone';

  return (
    <nav aria-label="Main" data-tab-bar={form} data-material={material} className={cn(material === 'thick' ? 'glass-thick [--glass-elevation:var(--elev-float)]' : 'glass', 'rounded-full p-1', phone ? 'h-14' : 'h-11', className)}>
      <div ref={list} className="relative flex h-full items-stretch">
        {lens && (
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 rounded-full bg-fill-tertiary"
            style={{
              width: lens.w,
              translate: `${lens.x}px 0`,
              transition: animate
                ? 'translate var(--dur-spring-snappy) var(--ease-spring-snappy), width var(--dur-spring-snappy) var(--ease-spring-snappy)'
                : 'none',
            }}
          />
        )}
        {items.map((t) => {
          const active = t.id === value;
          const Icon = t.icon;
          const cls = cn(
            'relative z-10 flex items-center justify-center rounded-full outline-none focus-ring-inset press',
            'transition-colors duration-[var(--dur-fast)]',
            // phone: 60 px tabs at 188; on narrower rows the padding goes first (min 46 px), so the
            // session pill keeps its "Start" label (Gate 2, point 7).
            phone ? 'min-w-[2.875rem] flex-1 flex-col gap-0.5 px-1' : 'gap-1.5 px-4',
            active ? 'text-tint' : 'text-label hover:text-label-secondary',
          );
          const inner = (
            <>
              <Icon className={phone ? 'size-[1.375rem]' : 'size-[1.125rem]'} strokeWidth={active ? 2.3 : 1.9} aria-hidden />
              <span className={phone ? 'text-[0.625rem] leading-3 font-semibold' : 'text-subhead font-semibold'}>{t.label}</span>
            </>
          );
          return t.href ? (
            <Link key={t.id} href={t.href} aria-current={active ? 'page' : undefined} className={cls} onClick={() => onSelect?.(t.id)}>
              {inner}
            </Link>
          ) : (
            <button key={t.id} type="button" aria-current={active ? 'page' : undefined} className={cls} onClick={() => onSelect?.(t.id)}>
              {inner}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
