# Integration (T12) — contract issues and lead decisions

Integration gate on the single tree: typecheck, lint, test, build → pass;
`smoke.cjs --matrix --seed` on the production preview → 60/60 pass.

## Contract issues reported by Phase 2

- [P1] T8: `Word.u` / `SurahVerse.w` (text_uthmani) draw dotted circles in UthmanicHafs for
  U+06DF (e.g. 3:7:45). The tajweed text with tags stripped renders correctly. T10's mistake
  rows use `w` and are affected. **Fix:** every UthmanicHafs rendering of Uthmani text uses
  a clean source (tag-stripped tajweed text, or a normalised `u`/`w` at data-build time).
  Resolved (T16): `stripTajweed` in `src/lib/quran/tajweed.ts`; `SurahVerse.w` regenerated from the tag-stripped tajweed text (data:fetch and data:validate use it); WordPopover and verse-words use it too. 3:7:45 checked in the Mistakes screen with no dotted circle.
- [P1] T9: `ReaderScreen` calls `touchSession` on every page turn without an idle check
  (worked around locally in memorise). **Fix:** move the idle check into the shared path.
  Resolved (T16): `touchSession` in `src/lib/db/actions.ts` does nothing for an ended, missing or idle (> 30 min) session; Vitest case added.
- [P2] T10: `juzCounts` groups by page, but the Mistakes juz filter uses the exact verse.
  **Fix:** both by verse.
  Resolved (T16): `juzCounts` uses `juzOfVerse` (from the JUZS start verses); Vitest case for a mid-page juz boundary (3:92 / 3:93).
- [P2] T10: features cannot import each other, so the mistake row is duplicated in sessions/.
  Acceptable; optionally lift to `src/components/quran`.
  Deferred: accepted duplication; lifting it touches three features for no user-visible gain.
- [P2] T11: frozen layout metadata lacks `apple-touch-icon`; PwaRegister injects the link.
  **Fix:** put it in layout metadata.
  Resolved (T16): `icons.apple` in `src/app/layout.tsx` metadata; PwaRegister no longer injects it.

## Lead decisions for T16

- **Repeated marking in a session (behaviour change, P1).** The owner wants to record the same
  mistake several times. In a session, a tap on a word adds a mark every time (so a word can
  reach ×2, ×3 in one run), with toast "Marked ×N · Undo". Accidental marks are removed with
  Undo, and individual marks can also be removed from the live session's mistake list (session
  bar → expand) without leaving the session. Tap-again-to-unmark is removed.
  Resolved (T16): `addSessionMistake` (count returned) and `removeLatestSessionMistake` in actions.ts with Vitest cases; toast "Marked ×N · Undo"; `LiveMarks` list behind the session bar toggle with a − per word and Undo; `toggleSessionMistake` removed; memorise.cjs updated and passing. Follow-up decision: a range in a session also adds one mark per word every time ("Marked N words · Undo", Undo removes that batch); Vitest and memorise.cjs cover it.
- **Font hosting switch (P2).** `out/` is ~163 MB because page fonts are self-hosted. Add an
  optional `NEXT_PUBLIC_FONT_BASE` (default: self-hosted `/fonts`) so the deploy can point at
  `https://verses.quran.foundation/fonts/quran/hafs/...`-equivalent paths if the host rejects
  the size. Document it in README.
  Resolved (T16): `pageFontUrl` in `src/lib/fonts/page-fonts.ts` reads `NEXT_PUBLIC_FONT_BASE`; postbuild `scripts/prune-page-fonts.cjs` drops the self-hosted page fonts when it is set; the service worker caches CDN fonts; documented in README.
