# Baseline screenshots (Phase 0)

Captured from the production build (`npm run build`, served on :4173) with demo data from `window.__hifz.seedDemo()`. Playwright Chromium, deviceScaleFactor 1. Phone = 390x844 with touch; desktop = 1440x900. Naming: `<screen>-<state>-<width>-<theme>.png` (each entry below exists for widths 390 and 1440 and themes light and dark: 4 files each).

| Screen / state | Notes |
|---|---|
| `reader-mushaf-p1` | Mushaf p1, Uthmani (QPC V2), seeded marks overlay Full |
| `reader-mushaf-p50` | Mushaf p50 (surah header, basmala, 15 lines), idle session bar |
| `reader-mushaf-p604` | Mushaf p604 |
| `reader-script-tajweed-p50` | Tajweed colour font (COLRv1) on p50 |
| `reader-script-indopak-p50` | IndoPak Nastaleeq flowing page on p50 |
| `reader-verses-p50` | Verse-by-verse layout with translation |
| `reader-verses-wbw-p50` | Verse-by-verse with word-by-word glosses |
| `reader-mushaf-overlay-subtle-p50` | Past mistakes overlay Subtle |
| `reader-mushaf-overlay-off-p50` | Past mistakes overlay Off |
| `reader-deeplink-focus` | Deep link /?v=3:7&w=3 with focus pulse |
| `reader-idle-bar-p50` | Reader with idle "Start recitation" pill |
| `word-popover` | Word popover outside a session (tap on a word) |
| `ayah-sheet-mushaf` | Ayah sheet opened from an ayah marker in mushaf (drawer on 390, side sheet on 1440) |
| `ayah-sheet-verses` | Ayah sheet opened from a verse key button in verses layout |
| `session-active-marks-toast` | Active session, 5 marks (one x2), "Marked" Undo toast |
| `session-range-in-progress` | Range start set (dashed anchor + "Tap the last word" chip) |
| `session-live-marks-panel` | Active session with the live marks panel open |
| `session-summary-dialog` | "Session finished" dialog |
| `start-session-dialog` | Start recitation dialog (Surah tab) |
| `settings-sheet-top` | Settings drawer/sheet, top (390 drawer, 1440 side sheet) |
| `settings-backup-section` | Settings scrolled to Backup section (counts, export/import, persistence) |
| `jump-palette-empty` | Cmd/Ctrl+K palette, empty query |
| `jump-palette-query` | Palette with query "yas" |
| `progress` | Progress screen (totals, calendar, heatmap) |
| `progress-bottom` | Progress scrolled to the bottom (heatmap, by surah) |
| `progress-with-live-session` | Progress with an active session (header "Continue recitation" pill) |
| `progress-empty` | Progress empty state (no data) |
| `mistakes` | Mistakes screen with seeded data |
| `mistakes-empty` | Mistakes empty state |
| `sessions` | Sessions list |
| `sessions-empty` | Sessions empty state |
| `session-detail` | One session detail (first row of the list) |
| `reader-error-p77` | Reader error state (page data request blocked) with retry |
| `reader-loading-p88` | Reader loading skeleton (page data delayed 6 s) |
