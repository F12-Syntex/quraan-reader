'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

interface Tip {
  text: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * One delegated tooltip for a whole grid (adapted from the 21st.dev Activity Heatmap Calendar):
 * cells carry `data-tip`; hover or focus shows a single fixed bubble above the cell. The bubble is
 * the same thick-glass capsule as the system `Tip`.
 */
export function useCellTip(): {
  handlers: {
    onPointerOver(e: React.PointerEvent): void;
    onPointerLeave(): void;
    onFocus(e: React.FocusEvent): void;
    onBlur(): void;
  };
  bubble: React.ReactNode;
} {
  const [tip, setTip] = useState<Tip | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);

  const show = useCallback((target: EventTarget | null) => {
    const el = target instanceof Element ? target.closest<HTMLElement>('[data-tip]') : null;
    if (!el?.dataset.tip) {
      setTip(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setTip({ text: el.dataset.tip, left: r.left, top: r.top, right: r.right, bottom: r.bottom });
  }, []);
  const hide = useCallback(() => setTip(null), []);

  useEffect(() => {
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [hide]);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !tip) return;
    const b = node.getBoundingClientRect();
    const left = (tip.left + tip.right - b.width) / 2;
    const top = tip.top - b.height - 8 >= 8 ? tip.top - b.height - 8 : tip.bottom + 8;
    node.style.left = `${Math.max(8, Math.min(window.innerWidth - b.width - 8, left))}px`;
    node.style.top = `${Math.max(8, top)}px`;
    node.style.visibility = 'visible';
  }, [tip]);

  const bubble = tip ? (
    <div
      ref={ref}
      role="tooltip"
      className="glass-thick pointer-events-none fixed z-50 w-max max-w-[calc(100vw-16px)] rounded-full px-3 py-1 text-footnote font-semibold text-label tabular-nums [--glass-elevation:var(--elev-float)]"
      style={{ left: 8, top: 8, visibility: 'hidden' }}
    >
      {tip.text}
    </div>
  ) : null;

  return {
    handlers: {
      onPointerOver: (e) => {
        if (e.pointerType === 'mouse' || e.pointerType === 'pen') show(e.target);
      },
      onPointerLeave: hide,
      onFocus: (e) => show(e.target),
      onBlur: hide,
    },
    bubble,
  };
}
