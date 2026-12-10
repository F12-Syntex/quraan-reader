'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * The signature ambient layer (DESIGN_SYSTEM.md §8): three slow radial blooms over the canvas plus a
 * static grain, behind all chrome. Look adapted from the 21st.dev "Grain Gradient" shader (Paper
 * Shaders, Apache-2.0), rebuilt in CSS so it costs no WebGL context, no per-frame JS and no network.
 *
 * - Motion is transform-only on three layers (compositor work); the drift takes 74–110 s.
 * - Paused while the document is hidden; static under prefers-reduced-motion (CSS).
 * - It sits under the opaque paper, so it is never visible behind or over ayat.
 *
 * `contained` renders it inside a positioned parent (demos) instead of fixed to the viewport.
 */
export function AmbientField({ contained = false, className }: { contained?: boolean; className?: string }): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => {
      if (document.visibilityState === 'hidden') el.setAttribute('data-paused', '');
      else el.removeAttribute('data-paused');
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  return (
    <div ref={ref} aria-hidden className={cn('ambient-field', className)} data-ambient-field data-contained={contained ? '' : undefined}>
      <div className="ambient-bloom" data-bloom="a" />
      <div className="ambient-bloom" data-bloom="b" />
      <div className="ambient-bloom" data-bloom="c" />
      <div className="ambient-grain" />
    </div>
  );
}
