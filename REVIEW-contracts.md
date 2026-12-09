# Integration (T12) — contract issues and lead decisions

Integration gate on the single tree: typecheck, lint, test, build → pass;
`smoke.cjs --matrix --seed` on the production preview → 60/60 pass.

## Contract issues reported by Phase 2

- [P1] T8: `Word.u` / `SurahVerse.w` (text_uthmani) draw dotted circles in UthmanicHafs for
  U+06DF (e.g. 3:7:45). The tajweed text with tags stripped renders correctly. T10's mistake
  rows use `w` and are affected. **Fix:** every UthmanicHafs rendering of Uthmani text uses
  a clean source (tag-stripped tajweed text, or a normalised `u`/`w` at data-build time).
- [P1] T9: `ReaderScreen` calls `touchSession` on every page turn without an idle check
  (worked around locally in memorise). **Fix:** move the idle check into the shared path.
- [P2] T10: `juzCounts` groups by page, but the Mistakes juz filter uses the exact verse.
  **Fix:** both by verse.
- [P2] T10: features cannot import each other, so the mistake row is duplicated in sessions/.
  Acceptable; optionally lift to `src/components/quran`.
- [P2] T11: frozen layout metadata lacks `apple-touch-icon`; PwaRegister injects the link.
  **Fix:** put it in layout metadata.

## Lead decisions for T16

- **Repeated marking in a session (behaviour change, P1).** The owner wants to record the same
  mistake several times. In a session, a tap on a word adds a mark every time (so a word can
  reach ×2, ×3 in one run), with toast "Marked ×N · Undo". Accidental marks are removed with
  Undo, and individual marks can also be removed from the live session's mistake list (session
  bar → expand) without leaving the session. Tap-again-to-unmark is removed.
- **Font hosting switch (P2).** `out/` is ~163 MB because page fonts are self-hosted. Add an
  optional `NEXT_PUBLIC_FONT_BASE` (default: self-hosted `/fonts`) so the deploy can point at
  `https://verses.quran.foundation/fonts/quran/hafs/...`-equivalent paths if the host rejects
  the size. Document it in README.
