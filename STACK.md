# STACK — Hifz Reader

Read with `PLAN.md` and `docs/superpowers/specs/2026-12-09-hifz-reader-design.md`.
Versions were checked against the npm registry on 2026-12-09. Pin exactly (no `^`) for the
packages in the first table.

## Runtime and libraries

| Package | Version | Notes |
|---|---|---|
| node / npm | 22.x / 10.x | already installed |
| next | 16.5.1 | App Router, Turbopack, `output: 'export'` |
| react, react-dom | 19.3.1 | |
| typescript | 5.9.3 | NOT 6.1+/7: `eslint-config-next@16.5.1` and `typescript-eslint@8` require `<6.1.0` |
| tailwindcss + `@tailwindcss/turbopack` | 4.3.3 | exactly what `create-next-app@16.5.1` generates; keep its integration, do not swap in `@tailwindcss/postcss` unless the generated one fails |
| eslint | 10.x (as generated) | flat config `eslint.config.mjs`; lint script is `eslint` (`next lint` no longer exists). If ESLint 10 breaks a plugin, fall back to `eslint@9.39.5` |
| eslint-config-next | 16.5.1 | |
| shadcn (CLI) | 4.24.1 | `npx shadcn@4.24.1 init` / `add`; the only component library |
| radix-ui | 1.8.4 | pulled in by shadcn |
| cmdk | 1.1.1 | via shadcn `command` |
| vaul | 1.1.2 | via shadcn `drawer` (bottom sheets on phones) |
| sonner | 2.0.8 | via shadcn `sonner` (undo toasts) |
| class-variance-authority / clsx / tailwind-merge / tw-animate-css | 0.7.1 / 2.1.1 / 3.7.3 / 1.4.0 | via shadcn init |
| dexie | 4.4.7 | IndexedDB |
| dexie-react-hooks | 4.4.0 | `useLiveQuery` |
| zustand | 5.1.0 | UI + settings state (`persist` middleware) |
| date-fns | 4.4.0 | day keys, calendar grid |
| lucide-react | 1.89.0 | icons |
| next-themes | 0.4.6 | `attribute="class"`, themes `light` / `dark` / `system` |
| vitest | 5.1.2 | dev; unit tests for `src/lib/**` only |
| fake-indexeddb | 6.2.9 | dev; Dexie tests |
| tsx | 4.23.15 | dev; runs `scripts/*.ts` |
| playwright | 1.63.0 **preinstalled globally** | DO NOT add to `package.json`, DO NOT run `playwright install`. Registry latest (1.65.2) wants a different Chromium |

Scaffold command (run in an empty temp dir, then move files into the repo root, keeping `docs/`,
`PLAN.md`, `STACK.md`):

```bash
npx create-next-app@16.5.1 app --ts --tailwind --eslint --app --src-dir --use-npm --import-alias "@/*" --disable-git --yes
```

Then in `next.config.ts`: remove the generated `cacheComponents` and `partialPrefetching` keys
(nothing here is server-rendered data), keep the `turbopack.rules` block, and add:

```ts
output: 'export',
images: { unoptimized: true },
distDir: process.env.NEXT_DIST_DIR ?? '.next',   // for parallel `next dev` only; never set it for `next build`
```

shadcn components to add in Phase 1 (nobody adds more later):
`button sheet dialog alert-dialog drawer command popover tooltip tabs toggle-group slider switch
dropdown-menu select scroll-area separator sonner badge label skeleton checkbox input`.

## Architecture decisions

- **Static export.** Every route is a static shell; all data is client-side (static JSON over
  `fetch`, IndexedDB). No route handlers, no server actions, no dynamic segments.
  Vercel serves `out/`. Routes: `/`, `/progress`, `/mistakes`, `/sessions`. Everything
  parameterised goes in the query string (`/?p=50`, `/?v=2:255&w=3`, `/sessions?id=…`).
- **`useSearchParams` needs a `<Suspense>` boundary** in a static export; Phase 1 puts one in each
  `app/**/page.tsx`. Feature components never add their own route files.
- **The reading unit is the Madani page (1–604) in both layouts.** Mushaf view shows page N;
  verse view shows the verses that begin on page N. Switching layout/script keeps the position.
- **Mistake identity is `surah:ayah:word`**, independent of page/line/glyph.
- **Quran metadata** (`src/lib/quran/meta.json`, ~40 KB) is imported into the bundle (synchronous
  lookups). Page and surah JSON live in `public/data/**` and are fetched lazily.

## Folder layout

```
scripts/                 fetch-data.ts, fetch-fonts.ts, validate-data.ts, smoke.cjs
public/data/page/{1..604}.json    public/data/surah/{1..114}.json
public/fonts/qpc-v2/p{N}.woff2    public/fonts/tajweed-v4/p{N}.woff2
public/fonts/uthmanic-hafs/  public/fonts/indopak/  public/fonts/surah-names/
public/manifest.webmanifest  public/icons/  public/sw.js
src/app/                 layout.tsx, globals.css, page.tsx, progress/ mistakes/ sessions/   (Phase 1)
src/components/ui/       shadcn output (Phase 1, frozen)
src/components/shell/    AppHeader, ReaderScreen, ClientOnly, Providers                     (Phase 1)
src/components/quran/    WordToken, SurahName, TajweedText, PageSkeleton                    (Phase 1)
src/lib/quran/           types.ts, meta.json, meta.ts, data.ts, tajweed.ts
src/lib/fonts/           page-fonts.ts
src/lib/db/              schema.ts, actions.ts, derive.ts, hooks.ts, backup.ts, devtools.ts, *.test.ts
src/lib/store/           settings.ts, ui.ts
src/lib/nav.ts  src/lib/utils.ts
src/features/mushaf/  verses/  memorise/  progress/  mistakes/  sessions/  settings/  jump/  backup/  pwa/   (Phase 2)
```

## Conventions

- TypeScript strict. No `any`, no `@ts-ignore`. Named exports; one component per file,
  `PascalCase.tsx`; hooks `useThing.ts`; other modules `kebab-case.ts`.
- Every file under `src/features/**`, `src/components/shell/**`, `src/components/quran/**`
  starts with `'use client'`. `src/app/**/page.tsx` and `layout.tsx` are server components that only
  render client components inside `<Suspense>`.
- Import shared code through `@/lib/...` and `@/components/...`. Features never import from
  another feature's folder. Shared needs go through `src/lib/store/ui.ts` or the DB layer.
- Tailwind only (no CSS modules). Colours come from the CSS variables in `globals.css`
  (`bg-background`, `text-foreground`, `bg-paper`, `text-mistake` …); never hard-code hex in
  features. Spacing is generous: reader column `max-w-[34rem]` (mushaf) / `max-w-2xl` (verses),
  page padding `px-5 sm:px-8`.
- Design language: warm paper light theme, near-black dark theme, **one** accent colour
  (`--mistake`) used only for mistakes; everything else is ink/muted greys. Hairline borders, no
  shadows heavier than `shadow-sm`, no gradients, no emoji. Chrome fades into the background;
  the Arabic text is the UI. Motion: 150–200 ms opacity/transform only; respect
  `prefers-reduced-motion`.
- Arabic text containers: `dir="rtl" lang="ar" translate="no"`. UI chrome stays LTR.
- Commits: small, conventional (`feat:`, `fix:`, `chore:`), one per task step group.
- Tests: Vitest only for pure logic and the DB layer (`src/lib/**/*.test.ts`). UI is verified with
  the Playwright smoke script, not component tests.

## Pitfalls (read before coding)

1. **Glyph fonts and garbage text.** `code_v2` glyphs are private-use codepoints; in any other
   font they render as boxes/random Arabic. A page's glyph text must be `visibility: hidden`
   (not `display: none`; keep layout) until `usePageFont(page, script) === 'ready'`. Show
   `PageSkeleton` meanwhile. Font family names: `p{N}-v2`, `p{N}-v4`. Load with
   `new FontFace(name, "url(/fonts/qpc-v2/p{N}.woff2) format('woff2')", { display: 'block' })`,
   `await face.load()`, `document.fonts.add(face)`; cache the promise per name; preload N±1.
   Never put page fonts in CSS `@font-face` (1208 rules).
2. **Tajweed colour font.** V4 is COLRv1 and uses the same `code_v2` codepoints as V2. Detect
   support once (`CSS.supports('font-tech(color-COLRv1)')`, with a canvas-pixel fallback test).
   Safari/iOS has no COLRv1 → render `tj` rule-tagged text with Uthmanic Hafs and CSS colours
   (flowing lines). Dark mode needs palette handling for the base ink colour
   (`font-palette` / `@font-palette-values`; see quran.com-frontend-next).
3. **Tajweed markup** is `<rule class=ham_wasl>…</rule>` with *unquoted* attributes. Parse with
   `parseTajweed()` into segments and render spans; never `dangerouslySetInnerHTML`.
4. **Mushaf line justification.** One flex row per line, `direction: rtl`,
   `justify-content: space-between`, `white-space: nowrap`; centred lines use
   `justify-content: center`. Font size is fitted so the widest line equals the column width
   (measure after font ready, re-fit on `ResizeObserver`). Never let a line wrap. Word spans are
   `display: inline-block` so mistake tints get a clean box.
5. **Line slots.** Word data has no entries for surah-header and basmala lines (page 50 starts
   at line 3). The data script emits explicit `lines` slots; renderers must not infer them.
6. **Page membership.** The API's `by_page/{n}` request paginates by the V1 layout, while each
   word's `page_number`/`line_number` are the V2 layout the fonts need (25 requests differ).
   Page files are built from the word's own page, deduped by word `id`; never from the request number. Madani pages end on ayah boundaries, so no verse is expected to
   span pages, but the schema's `cont` / `more` flags must still be honoured if present.
7. **Hydration.** Settings (localStorage) and Dexie are unavailable during prerender. Render
   reader/feature content inside `<ClientOnly>` (mounted gate) — never branch on `window` during
   render. `useLiveQuery` returns `undefined` first: treat `undefined` as loading, `null`/empty
   as "no data". Zustand `persist` rehydrates synchronously on the client inside `ClientOnly`.
8. **Dexie.** Never edit a shipped `.version(n)`; add `.version(n+1).stores(...).upgrade(...)`.
   Wrap multi-row writes in `db.transaction('rw', …)`. Call `navigator.storage.persist()` after
   the first write. Dexie cannot index `null`; query "no session" by filtering.
9. **Day buckets** use the local calendar day (`format(date, 'yyyy-MM-dd')`), stored on the row
   at write time. Never bucket by UTC.
10. **Large static data.** ~45 MB under `public/` is committed. Never `import` page/surah JSON;
    `fetch('/data/page/50.json')` only. Keep an in-memory LRU (≈12 pages). Do not add
    `public/data` or `public/fonts` to ESLint/TS/Vitest globs.
11. **Touch.** `touch-action: manipulation` on the reader, `-webkit-tap-highlight-color:
    transparent`, `user-select: none` on glyph text. Long-press must not open the iOS callout
    (`-webkit-touch-callout: none`). Tap targets ≥ 40 px for chrome; words are as big as the glyph.
12. **Network from Node scripts.** Built-in `fetch` works in this sandbox as-is. If it ever fails
    with a proxy/TLS error, run the script with `NODE_USE_ENV_PROXY=1`; never disable TLS checks.
13. **Playwright resolution.** Only CommonJS `require('playwright')` resolves the preinstalled
    copy; ESM `import` does not. Smoke scripts are `.cjs`.
14. **Service worker** registers in production builds only, and never caches HTML with
    cache-first (stale app shell).
15. **Parallel dev servers** in one tree clash on `.next`. Each Phase 2 task uses its own
    `NEXT_DIST_DIR` and port (table in `PLAN.md`), or its own git worktree.

## Commands

```bash
npm run dev                 # next dev (port 3000)
NEXT_DIST_DIR=.next-ta npx next dev -p 3101     # isolated dev server for a parallel task
npm run build               # next build -> out/
npm run typecheck           # tsc --noEmit
npm run lint                # eslint
npm test                    # vitest run
npm run data:fetch          # tsx scripts/fetch-data.ts   (network; writes public/data + src/lib/quran/meta.json)
npm run data:validate       # tsx scripts/validate-data.ts (offline; exit 1 on any mismatch)
npm run fonts:fetch         # tsx scripts/fetch-fonts.ts  (network; writes public/fonts)
npm run preview             # npx serve@14.2.8 out -l 4173   (serve the static export)
npm run smoke               # node scripts/smoke.cjs      (needs a running server)
```

Smoke script (`scripts/smoke.cjs`, written in T6) — flags:

```
--base <url>      default http://localhost:3000
--out <dir>       default .screenshots   (git-ignored)
--route <path>    default /?p=50
--script uthmani|tajweed|indopak   --layout mushaf|verses   --theme light|dark
--width 390|1440  (height 844 / 900)
--seed            call window.__hifz.seedDemo() before the screenshot
--session         start a session (window.__hifz.actions.startSession) before the screenshot
--name <slug>     output file name
--matrix          run the full Phase 3 matrix (3 scripts x 2 layouts x 2 themes x 2 widths x in/out of session
                  on /?p=50, plus /progress, /mistakes, /sessions seeded, both themes, both widths)
```

It writes settings into `localStorage['hifz-settings']` and the next-themes key before load,
waits for `[data-reader-ready="true"]` (reader routes) or `[data-screen-ready="true"]` (other
routes) for up to 20 s, asserts `document.fonts.status === 'loaded'`, and exits 1 on timeout,
`pageerror`, or any `console.error`. Example:

```bash
node scripts/smoke.cjs --base http://localhost:3101 --route "/?p=50" --script tajweed --theme dark --width 390 --seed --name ta-tajweed-dark
```
