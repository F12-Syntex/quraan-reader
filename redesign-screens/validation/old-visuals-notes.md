Compared `git show pre-redesign:src/app/globals.css` with HEAD and `git diff --stat pre-redesign HEAD -- src`.

- CSS variables: `--m-alpha` is the only pre-redesign variable removed (it was unused). All old classes (`tj-*`, `word-token`) are kept on purpose; they style the mushaf words.
- DOM scan on every route and state (`old-visuals-dom.json`, 22 labels at 390 and 1440): no shadcn `data-slot` and no old semantic classes (`text-muted-foreground`, `bg-card`, `bg-muted`, `border-border`, `bg-primary`, `rounded-lg` shadcn pairs) are rendered anywhere, apart from the mushaf `surah` and `basmala` slots.
- Deleted old components: ClearMarksDialog, RangeHint, QuranHeatmap, SurahBreakdown (progress), useCellTip, Segmented, useMediaQuery.
- **Dead code (not rendered, P2)**: all 25 shadcn files in `src/components/ui/*` are unused except `button.tsx`, which only the dead `src/components/quran/ReaderError.tsx` imports. `ReaderError.tsx` (old `text-sm text-muted-foreground` styling) and `PageSkeleton.tsx` are imported nowhere. Safe to delete after a grep.
- Untouched but still rendered: WordToken, SurahName, TajweedText, GlyphPage, FlowPage, SlotHeaders, ActiveSessionWords, `db/hooks.tsx`. These are word and data primitives, not chrome. `text-foreground/90` and `/80` in SlotHeaders and FlowPage map to the new tokens.
- `/showcase` is a non-product specimen page that ships in the build (noindex, unlinked). See Questions.
- Verdict: no old component is rendered on any route.
