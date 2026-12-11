Compared `git show pre-redesign:src/app/globals.css` with HEAD and `git diff --stat pre-redesign HEAD -- src`.

- CSS variables: `--m-alpha` is the only pre-redesign variable removed (it was unused). All old classes (`tj-*`, `word-token`) are kept on purpose; they style the mushaf words. The `@layer base` `border-border outline-ring/50` rule (globals.css:468) uses mapped tokens (`--border`, `--ring: var(--focus)`).
- DOM scan on every route and state (`old-visuals-dom.json`, 22 labels at 390 and 1440): no shadcn `data-slot` and no old semantic classes rendered anywhere, apart from the mushaf `surah` and `basmala` slots.
- grep of `src/` for `text-muted-foreground`, `bg-muted`, `bg-card`, `bg-primary`, `data-slot`: no hits outside the mushaf slots.
- Deleted old components: ClearMarksDialog, RangeHint, QuranHeatmap, SurahBreakdown (progress), useCellTip, Segmented, useMediaQuery, and (since the first pass) the whole `src/components/ui/*` shadcn set plus `ReaderError.tsx` and `PageSkeleton.tsx`. `src/components/quran/` now holds only ActiveSessionWords, SurahName, TajweedText and WordToken.
- Untouched but still rendered: WordToken, SurahName, TajweedText, GlyphPage, FlowPage, SlotHeaders, ActiveSessionWords, `db/hooks.tsx`: word and data primitives, not chrome.
- `/showcase` ships by decision, with its overflow fixed.
- Verdict: no old component is rendered on any route and no dead shadcn code remains.
