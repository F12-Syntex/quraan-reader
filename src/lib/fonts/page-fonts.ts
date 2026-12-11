'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';
import { useSettings } from '@/lib/store/settings';

export type RenderMode = 'qpc' | 'tajweed-colr' | 'tajweed-css' | 'indopak';
export type FontStatus = 'loading' | 'ready' | 'error';
type GlyphMode = 'qpc' | 'tajweed-colr';

const TOTAL_PAGES = 604;

/** Static families declared with @font-face in globals.css. */
export const TEXT_FONTS = {
  uthmani: 'UthmanicHafs',
  indopak: 'IndoPak',
  surahNames: 'SurahNames',
} as const;

// ---------------------------------------------------------------- tiny keyed status store

const statuses = new Map<string, FontStatus>();
const listeners = new Set<() => void>();

function setStatus(key: string, s: FontStatus): void {
  if (statuses.get(key) === s) return;
  statuses.set(key, s);
  listeners.forEach((cb) => cb());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

// ---------------------------------------------------------------- COLRv1 detection

let colrMemo: boolean | null = null;

function detectColrV1(): boolean {
  if (typeof window === 'undefined' || typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return false;
  try {
    return CSS.supports('font-tech(color-COLRv1)');
  } catch {
    return false;
  }
}

/** Memoised; false during SSR. A later pixel test (after the first V4 font loads) can turn it off. */
export function supportsColrV1(): boolean {
  if (typeof window === 'undefined') return false;
  if (colrMemo === null) colrMemo = detectColrV1();
  return colrMemo;
}

let colrVerified = false;

/**
 * Canvas pixel test: draw the first 40 glyphs of a loaded V4 page font (every page font maps
 * U+FC41 upwards; 40 words always include tajweed colours or a coloured ayah marker) and look for
 * coloured pixels. A browser that claims COLRv1 support but draws monochrome is downgraded to
 * `tajweed-css`.
 */
const COLR_SAMPLE = String.fromCharCode(...Array.from({ length: 40 }, (_, i) => 0xfc41 + i));

function verifyColrPixels(family: string, sample: string = COLR_SAMPLE): void {
  if (colrVerified || typeof document === 'undefined') return;
  colrVerified = true;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2000;
    canvas.height = 80;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#000000';
    ctx.textBaseline = 'middle';
    ctx.font = `32px '${family}'`;
    ctx.fillText(sample, 10, 40);
    const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let inked = 0;
    let coloured = 0;
    for (let i = 0; i < px.length; i += 4) {
      const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
      if (r < 250 || g < 250 || b < 250) inked++;
      if (Math.max(r, g, b) - Math.min(r, g, b) > 60) coloured++;
    }
    // Only conclude when something was drawn at all; some glyph runs have no coloured parts.
    if (inked > 200 && coloured === 0 && colrMemo) {
      colrMemo = false;
      listeners.forEach((cb) => cb());
    }
  } catch {
    // canvas unavailable: keep the CSS.supports answer
  }
}

function isFirefox(): boolean {
  return typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);
}

/**
 * From settings.script + COLRv1 support. Tajweed -> 'tajweed-colr' only if COLRv1 is supported
 * AND NOT (Firefox with resolved dark theme); else 'tajweed-css'.
 */
export function useRenderMode(): RenderMode {
  const script = useSettings((s) => s.script);
  const { resolvedTheme } = useTheme();
  const colr = useSyncExternalStore(subscribe, supportsColrV1, () => false);
  if (script === 'uthmani') return 'qpc';
  if (script === 'indopak') return 'indopak';
  return colr && !(isFirefox() && resolvedTheme === 'dark') ? 'tajweed-colr' : 'tajweed-css';
}

// ---------------------------------------------------------------- page fonts

/** 'p50-v2' | 'p50-v4' (same names as quran.com). */
export function pageFontFamily(page: number, mode: GlyphMode): string {
  return `p${page}-${mode === 'qpc' ? 'v2' : 'v4'}`;
}

/**
 * Where the 1,208 per-page fonts (~145 MB, most of the static export) come from. Unset (default):
 * self-hosted, `/fonts/qpc-v2/p{N}.woff2` and `/fonts/tajweed-v4/p{N}.woff2` from public/fonts.
 * Set at build time, e.g. NEXT_PUBLIC_FONT_BASE=https://verses.quran.foundation/fonts/quran/hafs,
 * they load from that base in the Quran Foundation CDN layout (`v2/woff2/p{N}.woff2`,
 * `v4/colrv1/woff2/p{N}.woff2`, CORS-enabled) and `npm run build` leaves them out of `out/`
 * (scripts/prune-page-fonts.cjs). The small text fonts stay self-hosted either way.
 */
const FONT_BASE = (process.env.NEXT_PUBLIC_FONT_BASE ?? '').trim().replace(/\/+$/, '');

export function pageFontUrl(page: number, mode: GlyphMode): string {
  if (FONT_BASE) return mode === 'qpc' ? `${FONT_BASE}/v2/woff2/p${page}.woff2` : `${FONT_BASE}/v4/colrv1/woff2/p${page}.woff2`;
  return mode === 'qpc' ? `/fonts/qpc-v2/p${page}.woff2` : `/fonts/tajweed-v4/p${page}.woff2`;
}

let paletteInjected = false;

/**
 * V4 palettes: base palette 0 = light, 1 = dark (quran.com convention), with the base ink pinned
 * to our ink colours. `@font-palette-values` only applies to the families it names, so one rule
 * lists all 604 V4 families. Selectors using it live in globals.css (`font-palette: --hifz-v4-*`).
 */
function injectV4Palettes(): void {
  if (paletteInjected || typeof document === 'undefined') return;
  paletteInjected = true;
  const families = Array.from({ length: TOTAL_PAGES }, (_, i) => `'p${i + 1}-v4'`).join(',');
  const style = document.createElement('style');
  style.id = 'hifz-v4-palettes';
  style.textContent =
    `@font-palette-values --hifz-v4-light{font-family:${families};base-palette:0;override-colors:0 #1f1b16,13 #1f1b16,14 #1f1b16}` +
    `@font-palette-values --hifz-v4-dark{font-family:${families};base-palette:1;override-colors:0 #ece8df,13 #ece8df,14 #ece8df}`;
  document.head.appendChild(style);
}

const pageFontPromises = new Map<string, Promise<void>>();

/** Loads a page font with the FontFace API (never CSS @font-face); cached per family. */
export function loadPageFont(page: number, mode: GlyphMode): Promise<void> {
  const family = pageFontFamily(page, mode);
  const cached = pageFontPromises.get(family);
  if (cached) return cached;
  if (typeof document === 'undefined' || typeof FontFace === 'undefined') {
    return Promise.reject(new Error('FontFace API unavailable'));
  }
  if (!Number.isInteger(page) || page < 1 || page > TOTAL_PAGES) {
    return Promise.reject(new RangeError(`Invalid page ${page}`));
  }
  if (mode === 'tajweed-colr') injectV4Palettes();
  setStatus(family, 'loading');
  const p = (async () => {
    const face = new FontFace(family, `url(${pageFontUrl(page, mode)}) format('woff2')`, { display: 'block' });
    await face.load();
    document.fonts.add(face);
  })().then(
    () => setStatus(family, 'ready'),
    (err: unknown) => {
      pageFontPromises.delete(family); // allow a retry
      setStatus(family, 'error');
      throw err instanceof Error ? err : new Error(String(err));
    },
  );
  pageFontPromises.set(family, p);
  return p;
}

const textFontPromises = new Map<string, Promise<void>>();

function loadTextFont(family: string, sample: string): Promise<void> {
  const cached = textFontPromises.get(family);
  if (cached) return cached;
  setStatus(family, 'loading');
  const p = document.fonts
    .load(`20px "${family}"`, sample)
    .then((faces) => {
      if (faces.length === 0) throw new Error(`No @font-face for ${family}`);
      setStatus(family, 'ready');
    })
    .catch((err: unknown) => {
      textFontPromises.delete(family);
      setStatus(family, 'error');
      throw err instanceof Error ? err : new Error(String(err));
    });
  textFontPromises.set(family, p);
  return p;
}

const ARABIC_SAMPLE = 'بِسْمِ ٱللَّهِ';

/** Families a page needs in a mode (the page font or text font, plus header/basmala fonts). */
function requiredFamilies(page: number, mode: RenderMode): string[] {
  const shared = [TEXT_FONTS.surahNames, TEXT_FONTS.uthmani];
  if (mode === 'qpc' || mode === 'tajweed-colr') return [pageFontFamily(page, mode), ...shared];
  if (mode === 'indopak') return [TEXT_FONTS.indopak, ...shared];
  return shared;
}

function startLoads(page: number, mode: RenderMode): void {
  const swallow = () => {};
  loadTextFont(TEXT_FONTS.surahNames, '001').catch(swallow);
  loadTextFont(TEXT_FONTS.uthmani, ARABIC_SAMPLE).catch(swallow);
  if (mode === 'indopak') loadTextFont(TEXT_FONTS.indopak, ARABIC_SAMPLE).catch(swallow);
  if (mode === 'qpc' || mode === 'tajweed-colr') {
    loadPageFont(page, mode)
      .then(() => {
        if (mode === 'tajweed-colr') verifyColrPixels(pageFontFamily(page, mode));
      })
      .catch(swallow);
    // preload neighbours
    if (page > 1) loadPageFont(page - 1, mode).catch(swallow);
    if (page < TOTAL_PAGES) loadPageFont(page + 1, mode).catch(swallow);
  }
}

function combinedStatus(page: number, mode: RenderMode): FontStatus {
  const all = requiredFamilies(page, mode).map((f) => statuses.get(f) ?? 'loading');
  if (all.includes('error')) return 'error';
  return all.every((s) => s === 'ready') ? 'ready' : 'loading';
}

/**
 * Glyph modes: loads the page font (+ preloads page±1). Text modes: awaits document.fonts.load for
 * 'UthmanicHafs' / 'IndoPak'. Every mode also waits for SurahNames and UthmanicHafs (headers,
 * basmala), so 'ready' means everything the page draws is loaded.
 */
export function usePageFont(page: number, mode: RenderMode): FontStatus {
  const snapshot = useCallback(() => combinedStatus(page, mode), [page, mode]);
  const status = useSyncExternalStore(subscribe, snapshot, () => 'loading' as FontStatus);
  useEffect(() => {
    startLoads(page, mode);
  }, [page, mode]);
  return status;
}

/** Clears failed font loads for a page/mode and starts them again (the reader's "Try again"). */
export function retryPageFont(page: number, mode: RenderMode): void {
  for (const f of requiredFamilies(page, mode)) if (statuses.get(f) === 'error') statuses.delete(f);
  listeners.forEach((cb) => cb());
  startLoads(page, mode);
}
