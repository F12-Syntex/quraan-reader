'use client';

import { useEffect } from 'react';

/**
 * Displacement map for edge refraction: red carries x, green carries y; 50% grey is "no shift".
 * The ramps live only in the outer 14% of each side, so the middle of the glass is undistorted
 * and only the rim bends what is behind it (the Liquid Glass lens edge).
 */
const MAP = [
  "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200' viewBox='0 0 200 200' preserveAspectRatio='none'>",
  "<defs>",
  "<linearGradient id='x' x1='0' x2='1' y1='0' y2='0'><stop offset='0' stop-color='#ff0000'/><stop offset='.14' stop-color='#800000'/><stop offset='.86' stop-color='#800000'/><stop offset='1' stop-color='#000000'/></linearGradient>",
  "<linearGradient id='y' x1='0' x2='0' y1='0' y2='1'><stop offset='0' stop-color='#00ff00'/><stop offset='.14' stop-color='#008000'/><stop offset='.86' stop-color='#008000'/><stop offset='1' stop-color='#000000'/></linearGradient>",
  "</defs>",
  "<rect width='200' height='200' fill='url(#x)'/>",
  "<rect width='200' height='200' fill='url(#y)' style='mix-blend-mode:screen'/>",
  "</svg>",
].join('');
const MAP_URI = `data:image/svg+xml;utf8,${encodeURIComponent(MAP)}`;

/** Chromium desktop only: other engines either ignore url() in backdrop-filter or drop the blur. */
function refractionSupported(): boolean {
  if (typeof window === 'undefined' || typeof CSS === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } };
  const chromium = Boolean(nav.userAgentData?.brands?.some((b) => /Chromium/i.test(b.brand)));
  if (!chromium) return false;
  if (!CSS.supports('backdrop-filter', 'url(#a) blur(1px)')) return false;
  const desktop = window.matchMedia('(min-width: 768px) and (pointer: fine)').matches;
  const reduce = window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
  return desktop && !reduce;
}

/**
 * Mount once, before any `glass-refract` surface paints (DESIGN_SYSTEM.md §5.4). Renders the SVG
 * filter and turns refraction on for the document when the engine and device can afford it.
 */
export function GlassFilters(): React.JSX.Element {
  useEffect(() => {
    const root = document.documentElement;
    if (refractionSupported()) root.setAttribute('data-glass-refraction', 'on');
    return () => root.removeAttribute('data-glass-refraction');
  }, []);

  return (
    <svg aria-hidden width="0" height="0" focusable="false" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}>
      <filter
        id="hifz-glass-refraction"
        x="0"
        y="0"
        width="1"
        height="1"
        filterUnits="objectBoundingBox"
        primitiveUnits="objectBoundingBox"
        colorInterpolationFilters="sRGB"
      >
        <feImage href={MAP_URI} x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="0.12" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
