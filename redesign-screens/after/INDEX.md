# After screenshots (redesigned app)

Captured by `scripts/capture-after.cjs` from the production build (`npm run build`, preview on :4173) with `window.__hifz.seedDemo()` data. Playwright Chromium, deviceScaleFactor 1, JPEG quality 82. Phone 390x844 touch, tablet 768x1024, desktop 1440x900. Naming `<screen>-<state>-<width>-<theme>.jpg`; baseline files are PNG with the same base names. Baseline = `redesign-screens/baseline`, wireframes = `redesign-screens/wireframes` (390 and 1440 only).

213 shots, 0 missing.

| baseline file | wireframe file | after file | note |
|---|---|---|---|
| `reader-mushaf-p1-390-light.png` | `reader-390.png` | `reader-mushaf-p1-390-light.jpg` |  |
| `reader-mushaf-p50-390-light.png` | `reader-390.png` | `reader-mushaf-p50-390-light.jpg` |  |
| `reader-mushaf-p604-390-light.png` | `reader-390.png` | `reader-mushaf-p604-390-light.jpg` |  |
| `reader-script-tajweed-p50-390-light.png` | `reader-390.png` | `reader-script-tajweed-p50-390-light.jpg` |  |
| `reader-script-indopak-p50-390-light.png` | `reader-390.png` | `reader-script-indopak-p50-390-light.jpg` |  |
| `reader-verses-p50-390-light.png` | `reader-verses-390.png` | `reader-verses-p50-390-light.jpg` |  |
| `reader-verses-wbw-p50-390-light.png` | `reader-verses-390.png` | `reader-verses-wbw-p50-390-light.jpg` |  |
| `reader-mushaf-overlay-subtle-p50-390-light.png` | `reader-390.png` | `reader-mushaf-overlay-subtle-p50-390-light.jpg` |  |
| `reader-mushaf-overlay-off-p50-390-light.png` | `reader-390.png` | `reader-mushaf-overlay-off-p50-390-light.jpg` |  |
| `reader-deeplink-focus-390-light.png` | `reader-390.png` | `reader-deeplink-focus-390-light.jpg` | captured while the focus pulse is on |
| `reader-idle-bar-p50-390-light.png` | `reader-390.png` | `reader-idle-bar-p50-390-light.jpg` | same state as reader-mushaf-p50 (idle pill) |
| `word-popover-390-light.png` | `word-popover-390.png` | `word-popover-390-light.jpg` |  |
| `ayah-sheet-mushaf-390-light.png` | `ayah-sheet-390.png` | `ayah-sheet-mushaf-390-light.jpg` |  |
| `ayah-sheet-verses-390-light.png` | `ayah-sheet-390.png` | `ayah-sheet-verses-390-light.jpg` |  |
| `start-session-dialog-390-light.png` | `start-session-390.png` | `start-session-dialog-390-light.jpg` |  |
| `settings-sheet-top-390-light.png` | `settings-390.png` | `settings-sheet-top-390-light.jpg` |  |
| `settings-backup-section-390-light.png` | `settings-data-390.png` | `settings-backup-section-390-light.jpg` | sheet scrolled to the Data group |
| (new) | `settings-data-390.png` | `settings-import-confirm-390-light.jpg` | Settings > Data > import a valid backup file: the confirm dialog (counts) is open |
| `jump-palette-empty-390-light.png` | `jump-palette-390.png` | `jump-palette-empty-390-light.jpg` |  |
| `jump-palette-query-390-light.png` | `jump-palette-query-390.png` | `jump-palette-query-390-light.jpg` |  |
| `progress-390-light.png` | `progress-390.png` | `progress-390-light.jpg` |  |
| `progress-bottom-390-light.png` | `progress-scrolled-390.png` | `progress-bottom-390-light.jpg` | heatmap and By surah moved to Mistakes > Map; bottom is now Recent sessions |
| `mistakes-390-light.png` | `mistakes-390.png` | `mistakes-390-light.jpg` |  |
| (new) | `mistakes-390.png` | `mistakes-words-390-light.jpg` | new: Words view (same screen as baseline mistakes) |
| (new) | `mistakes-map-390.png` | `mistakes-map-page-390-light.jpg` | new: Mistakes > Map, unit pages |
| (new) | `mistakes-map-390.png` | `mistakes-map-juz-390-light.jpg` | new: Mistakes > Map, unit juz |
| (new) | `mistakes-map-390.png` | `mistakes-map-surah-390-light.jpg` | new: Mistakes > Map, unit surahs |
| `sessions-390-light.png` | `sessions-390.png` | `sessions-390-light.jpg` |  |
| `session-detail-390-light.png` | `session-detail-390.png` | `session-detail-390-light.jpg` | first row of the list |
| `reader-error-p77-390-light.png` | `reader-error-390.png` | `reader-error-p77-390-light.jpg` |  |
| `reader-loading-p88-390-light.png` | `reader-loading-390.png` | `reader-loading-p88-390-light.jpg` | page data delayed 6 s |
| `session-active-marks-toast-390-light.png` | `reader-session-undo-390.png` | `session-active-marks-toast-390-light.jpg` | 5 marks (one x2); status line "Marked ×2 · Undo" under the page |
| `session-range-in-progress-390-light.png` | `reader-session-range-390.png` | `session-range-in-progress-390-light.jpg` | anchor armed via ui store (same state as shift-click / long-press) |
| `session-live-marks-panel-390-light.png` | `reader-live-marks-390.png` | `session-live-marks-panel-390-light.jpg` |  |
| `progress-with-live-session-390-light.png` | `progress-live-390.png` | `progress-with-live-session-390-light.jpg` |  |
| `session-summary-dialog-390-light.png` | `session-summary-390.png` | `session-summary-dialog-390-light.jpg` |  |
| (new) | `reader-idle-undo-390.png` | `reader-idle-mark-undo-390-light.jpg` | new: status line after Mark mistake from the popover, idle |
| (new) | `confirm-clear-marks-390.png` | `reader-clear-marks-confirm-390-light.jpg` | new: Clear marks confirmation |
| (new) | `reader-clear-undo-390.png` | `reader-clear-marks-undo-390-light.jpg` | new: "Cleared 2 marks · Undo" (8 s) in the status line |
| `progress-empty-390-light.png` | `progress-empty-390.png` | `progress-empty-390-light.jpg` |  |
| `mistakes-empty-390-light.png` | `mistakes-empty-390.png` | `mistakes-empty-390-light.jpg` |  |
| `sessions-empty-390-light.png` | `sessions-empty-390.png` | `sessions-empty-390-light.jpg` |  |
| `reader-mushaf-p1-390-dark.png` | `reader-390.png` | `reader-mushaf-p1-390-dark.jpg` |  |
| `reader-mushaf-p50-390-dark.png` | `reader-390.png` | `reader-mushaf-p50-390-dark.jpg` |  |
| `reader-mushaf-p604-390-dark.png` | `reader-390.png` | `reader-mushaf-p604-390-dark.jpg` |  |
| `reader-script-tajweed-p50-390-dark.png` | `reader-390.png` | `reader-script-tajweed-p50-390-dark.jpg` |  |
| `reader-script-indopak-p50-390-dark.png` | `reader-390.png` | `reader-script-indopak-p50-390-dark.jpg` |  |
| `reader-verses-p50-390-dark.png` | `reader-verses-390.png` | `reader-verses-p50-390-dark.jpg` |  |
| `reader-verses-wbw-p50-390-dark.png` | `reader-verses-390.png` | `reader-verses-wbw-p50-390-dark.jpg` |  |
| `reader-mushaf-overlay-subtle-p50-390-dark.png` | `reader-390.png` | `reader-mushaf-overlay-subtle-p50-390-dark.jpg` |  |
| `reader-mushaf-overlay-off-p50-390-dark.png` | `reader-390.png` | `reader-mushaf-overlay-off-p50-390-dark.jpg` |  |
| `reader-deeplink-focus-390-dark.png` | `reader-390.png` | `reader-deeplink-focus-390-dark.jpg` | captured while the focus pulse is on |
| `reader-idle-bar-p50-390-dark.png` | `reader-390.png` | `reader-idle-bar-p50-390-dark.jpg` | same state as reader-mushaf-p50 (idle pill) |
| `word-popover-390-dark.png` | `word-popover-390.png` | `word-popover-390-dark.jpg` |  |
| `ayah-sheet-mushaf-390-dark.png` | `ayah-sheet-390.png` | `ayah-sheet-mushaf-390-dark.jpg` |  |
| `ayah-sheet-verses-390-dark.png` | `ayah-sheet-390.png` | `ayah-sheet-verses-390-dark.jpg` |  |
| `start-session-dialog-390-dark.png` | `start-session-390.png` | `start-session-dialog-390-dark.jpg` |  |
| `settings-sheet-top-390-dark.png` | `settings-390.png` | `settings-sheet-top-390-dark.jpg` |  |
| `settings-backup-section-390-dark.png` | `settings-data-390.png` | `settings-backup-section-390-dark.jpg` | sheet scrolled to the Data group |
| (new) | `settings-data-390.png` | `settings-import-confirm-390-dark.jpg` | Settings > Data > import a valid backup file: the confirm dialog (counts) is open |
| `jump-palette-empty-390-dark.png` | `jump-palette-390.png` | `jump-palette-empty-390-dark.jpg` |  |
| `jump-palette-query-390-dark.png` | `jump-palette-query-390.png` | `jump-palette-query-390-dark.jpg` |  |
| `progress-390-dark.png` | `progress-390.png` | `progress-390-dark.jpg` |  |
| `progress-bottom-390-dark.png` | `progress-scrolled-390.png` | `progress-bottom-390-dark.jpg` | heatmap and By surah moved to Mistakes > Map; bottom is now Recent sessions |
| `mistakes-390-dark.png` | `mistakes-390.png` | `mistakes-390-dark.jpg` |  |
| (new) | `mistakes-390.png` | `mistakes-words-390-dark.jpg` | new: Words view (same screen as baseline mistakes) |
| (new) | `mistakes-map-390.png` | `mistakes-map-page-390-dark.jpg` | new: Mistakes > Map, unit pages |
| (new) | `mistakes-map-390.png` | `mistakes-map-juz-390-dark.jpg` | new: Mistakes > Map, unit juz |
| (new) | `mistakes-map-390.png` | `mistakes-map-surah-390-dark.jpg` | new: Mistakes > Map, unit surahs |
| `sessions-390-dark.png` | `sessions-390.png` | `sessions-390-dark.jpg` |  |
| `session-detail-390-dark.png` | `session-detail-390.png` | `session-detail-390-dark.jpg` | first row of the list |
| `reader-error-p77-390-dark.png` | `reader-error-390.png` | `reader-error-p77-390-dark.jpg` |  |
| `reader-loading-p88-390-dark.png` | `reader-loading-390.png` | `reader-loading-p88-390-dark.jpg` | page data delayed 6 s |
| `session-active-marks-toast-390-dark.png` | `reader-session-undo-390.png` | `session-active-marks-toast-390-dark.jpg` | 5 marks (one x2); status line "Marked ×2 · Undo" under the page |
| `session-range-in-progress-390-dark.png` | `reader-session-range-390.png` | `session-range-in-progress-390-dark.jpg` | anchor armed via ui store (same state as shift-click / long-press) |
| `session-live-marks-panel-390-dark.png` | `reader-live-marks-390.png` | `session-live-marks-panel-390-dark.jpg` |  |
| `progress-with-live-session-390-dark.png` | `progress-live-390.png` | `progress-with-live-session-390-dark.jpg` |  |
| `session-summary-dialog-390-dark.png` | `session-summary-390.png` | `session-summary-dialog-390-dark.jpg` |  |
| (new) | `reader-idle-undo-390.png` | `reader-idle-mark-undo-390-dark.jpg` | new: status line after Mark mistake from the popover, idle |
| (new) | `confirm-clear-marks-390.png` | `reader-clear-marks-confirm-390-dark.jpg` | new: Clear marks confirmation |
| (new) | `reader-clear-undo-390.png` | `reader-clear-marks-undo-390-dark.jpg` | new: "Cleared 2 marks · Undo" (8 s) in the status line |
| `progress-empty-390-dark.png` | `progress-empty-390.png` | `progress-empty-390-dark.jpg` |  |
| `mistakes-empty-390-dark.png` | `mistakes-empty-390.png` | `mistakes-empty-390-dark.jpg` |  |
| `sessions-empty-390-dark.png` | `sessions-empty-390.png` | `sessions-empty-390-dark.jpg` |  |
| `reader-mushaf-p1-1440-light.png` | `reader-1440.png` | `reader-mushaf-p1-1440-light.jpg` |  |
| `reader-mushaf-p50-1440-light.png` | `reader-1440.png` | `reader-mushaf-p50-1440-light.jpg` |  |
| `reader-mushaf-p604-1440-light.png` | `reader-1440.png` | `reader-mushaf-p604-1440-light.jpg` |  |
| `reader-script-tajweed-p50-1440-light.png` | `reader-1440.png` | `reader-script-tajweed-p50-1440-light.jpg` |  |
| `reader-script-indopak-p50-1440-light.png` | `reader-1440.png` | `reader-script-indopak-p50-1440-light.jpg` |  |
| `reader-verses-p50-1440-light.png` | `reader-verses-1440.png` | `reader-verses-p50-1440-light.jpg` |  |
| `reader-verses-wbw-p50-1440-light.png` | `reader-verses-1440.png` | `reader-verses-wbw-p50-1440-light.jpg` |  |
| `reader-mushaf-overlay-subtle-p50-1440-light.png` | `reader-1440.png` | `reader-mushaf-overlay-subtle-p50-1440-light.jpg` |  |
| `reader-mushaf-overlay-off-p50-1440-light.png` | `reader-1440.png` | `reader-mushaf-overlay-off-p50-1440-light.jpg` |  |
| `reader-deeplink-focus-1440-light.png` | `reader-1440.png` | `reader-deeplink-focus-1440-light.jpg` | captured while the focus pulse is on |
| `reader-idle-bar-p50-1440-light.png` | `reader-1440.png` | `reader-idle-bar-p50-1440-light.jpg` | same state as reader-mushaf-p50 (idle pill) |
| `word-popover-1440-light.png` | `word-popover-1440.png` | `word-popover-1440-light.jpg` |  |
| `ayah-sheet-mushaf-1440-light.png` | `ayah-sheet-1440.png` | `ayah-sheet-mushaf-1440-light.jpg` |  |
| `ayah-sheet-verses-1440-light.png` | `ayah-sheet-1440.png` | `ayah-sheet-verses-1440-light.jpg` |  |
| `start-session-dialog-1440-light.png` | `start-session-1440.png` | `start-session-dialog-1440-light.jpg` |  |
| `settings-sheet-top-1440-light.png` | `settings-1440.png` | `settings-sheet-top-1440-light.jpg` |  |
| `settings-backup-section-1440-light.png` | `settings-data-1440.png` | `settings-backup-section-1440-light.jpg` | sheet scrolled to the Data group |
| (new) | `settings-data-1440.png` | `settings-import-confirm-1440-light.jpg` | Settings > Data > import a valid backup file: the confirm dialog (counts) is open |
| `jump-palette-empty-1440-light.png` | `jump-palette-1440.png` | `jump-palette-empty-1440-light.jpg` |  |
| `jump-palette-query-1440-light.png` | `jump-palette-query-1440.png` | `jump-palette-query-1440-light.jpg` |  |
| `progress-1440-light.png` | `progress-1440.png` | `progress-1440-light.jpg` |  |
| `progress-bottom-1440-light.png` | `progress-scrolled-1440.png` | `progress-bottom-1440-light.jpg` | heatmap and By surah moved to Mistakes > Map; bottom is now Recent sessions |
| `mistakes-1440-light.png` | `mistakes-1440.png` | `mistakes-1440-light.jpg` |  |
| (new) | `mistakes-1440.png` | `mistakes-words-1440-light.jpg` | new: Words view (same screen as baseline mistakes) |
| (new) | `mistakes-map-1440.png` | `mistakes-map-page-1440-light.jpg` | new: Mistakes > Map, unit pages |
| (new) | `mistakes-map-1440.png` | `mistakes-map-juz-1440-light.jpg` | new: Mistakes > Map, unit juz |
| (new) | `mistakes-map-1440.png` | `mistakes-map-surah-1440-light.jpg` | new: Mistakes > Map, unit surahs |
| `sessions-1440-light.png` | `sessions-1440.png` | `sessions-1440-light.jpg` |  |
| `session-detail-1440-light.png` | `session-detail-1440.png` | `session-detail-1440-light.jpg` | first row of the list |
| `reader-error-p77-1440-light.png` | `reader-error-1440.png` | `reader-error-p77-1440-light.jpg` |  |
| `reader-loading-p88-1440-light.png` | `reader-loading-1440.png` | `reader-loading-p88-1440-light.jpg` | page data delayed 6 s |
| `session-active-marks-toast-1440-light.png` | `reader-session-undo-1440.png` | `session-active-marks-toast-1440-light.jpg` | 5 marks (one x2); status line "Marked ×2 · Undo" under the page |
| `session-range-in-progress-1440-light.png` | `reader-session-range-1440.png` | `session-range-in-progress-1440-light.jpg` | anchor armed via ui store (same state as shift-click / long-press) |
| `session-live-marks-panel-1440-light.png` | `reader-live-marks-1440.png` | `session-live-marks-panel-1440-light.jpg` |  |
| `progress-with-live-session-1440-light.png` | `progress-live-1440.png` | `progress-with-live-session-1440-light.jpg` |  |
| `session-summary-dialog-1440-light.png` | `session-summary-1440.png` | `session-summary-dialog-1440-light.jpg` |  |
| (new) | `reader-idle-undo-1440.png` | `reader-idle-mark-undo-1440-light.jpg` | new: status line after Mark mistake from the popover, idle |
| (new) | `confirm-clear-marks-1440.png` | `reader-clear-marks-confirm-1440-light.jpg` | new: Clear marks confirmation |
| (new) | `reader-clear-undo-1440.png` | `reader-clear-marks-undo-1440-light.jpg` | new: "Cleared 2 marks · Undo" (8 s) in the status line |
| `progress-empty-1440-light.png` | `progress-empty-1440.png` | `progress-empty-1440-light.jpg` |  |
| `mistakes-empty-1440-light.png` | `mistakes-empty-1440.png` | `mistakes-empty-1440-light.jpg` |  |
| `sessions-empty-1440-light.png` | `sessions-empty-1440.png` | `sessions-empty-1440-light.jpg` |  |
| `reader-mushaf-p1-1440-dark.png` | `reader-1440.png` | `reader-mushaf-p1-1440-dark.jpg` |  |
| `reader-mushaf-p50-1440-dark.png` | `reader-1440.png` | `reader-mushaf-p50-1440-dark.jpg` |  |
| `reader-mushaf-p604-1440-dark.png` | `reader-1440.png` | `reader-mushaf-p604-1440-dark.jpg` |  |
| `reader-script-tajweed-p50-1440-dark.png` | `reader-1440.png` | `reader-script-tajweed-p50-1440-dark.jpg` |  |
| `reader-script-indopak-p50-1440-dark.png` | `reader-1440.png` | `reader-script-indopak-p50-1440-dark.jpg` |  |
| `reader-verses-p50-1440-dark.png` | `reader-verses-1440.png` | `reader-verses-p50-1440-dark.jpg` |  |
| `reader-verses-wbw-p50-1440-dark.png` | `reader-verses-1440.png` | `reader-verses-wbw-p50-1440-dark.jpg` |  |
| `reader-mushaf-overlay-subtle-p50-1440-dark.png` | `reader-1440.png` | `reader-mushaf-overlay-subtle-p50-1440-dark.jpg` |  |
| `reader-mushaf-overlay-off-p50-1440-dark.png` | `reader-1440.png` | `reader-mushaf-overlay-off-p50-1440-dark.jpg` |  |
| `reader-deeplink-focus-1440-dark.png` | `reader-1440.png` | `reader-deeplink-focus-1440-dark.jpg` | captured while the focus pulse is on |
| `reader-idle-bar-p50-1440-dark.png` | `reader-1440.png` | `reader-idle-bar-p50-1440-dark.jpg` | same state as reader-mushaf-p50 (idle pill) |
| `word-popover-1440-dark.png` | `word-popover-1440.png` | `word-popover-1440-dark.jpg` |  |
| `ayah-sheet-mushaf-1440-dark.png` | `ayah-sheet-1440.png` | `ayah-sheet-mushaf-1440-dark.jpg` |  |
| `ayah-sheet-verses-1440-dark.png` | `ayah-sheet-1440.png` | `ayah-sheet-verses-1440-dark.jpg` |  |
| `start-session-dialog-1440-dark.png` | `start-session-1440.png` | `start-session-dialog-1440-dark.jpg` |  |
| `settings-sheet-top-1440-dark.png` | `settings-1440.png` | `settings-sheet-top-1440-dark.jpg` |  |
| `settings-backup-section-1440-dark.png` | `settings-data-1440.png` | `settings-backup-section-1440-dark.jpg` | sheet scrolled to the Data group |
| (new) | `settings-data-1440.png` | `settings-import-confirm-1440-dark.jpg` | Settings > Data > import a valid backup file: the confirm dialog (counts) is open |
| `jump-palette-empty-1440-dark.png` | `jump-palette-1440.png` | `jump-palette-empty-1440-dark.jpg` |  |
| `jump-palette-query-1440-dark.png` | `jump-palette-query-1440.png` | `jump-palette-query-1440-dark.jpg` |  |
| `progress-1440-dark.png` | `progress-1440.png` | `progress-1440-dark.jpg` |  |
| `progress-bottom-1440-dark.png` | `progress-scrolled-1440.png` | `progress-bottom-1440-dark.jpg` | heatmap and By surah moved to Mistakes > Map; bottom is now Recent sessions |
| `mistakes-1440-dark.png` | `mistakes-1440.png` | `mistakes-1440-dark.jpg` |  |
| (new) | `mistakes-1440.png` | `mistakes-words-1440-dark.jpg` | new: Words view (same screen as baseline mistakes) |
| (new) | `mistakes-map-1440.png` | `mistakes-map-page-1440-dark.jpg` | new: Mistakes > Map, unit pages |
| (new) | `mistakes-map-1440.png` | `mistakes-map-juz-1440-dark.jpg` | new: Mistakes > Map, unit juz |
| (new) | `mistakes-map-1440.png` | `mistakes-map-surah-1440-dark.jpg` | new: Mistakes > Map, unit surahs |
| `sessions-1440-dark.png` | `sessions-1440.png` | `sessions-1440-dark.jpg` |  |
| `session-detail-1440-dark.png` | `session-detail-1440.png` | `session-detail-1440-dark.jpg` | first row of the list |
| `reader-error-p77-1440-dark.png` | `reader-error-1440.png` | `reader-error-p77-1440-dark.jpg` |  |
| `reader-loading-p88-1440-dark.png` | `reader-loading-1440.png` | `reader-loading-p88-1440-dark.jpg` | page data delayed 6 s |
| `session-active-marks-toast-1440-dark.png` | `reader-session-undo-1440.png` | `session-active-marks-toast-1440-dark.jpg` | 5 marks (one x2); status line "Marked ×2 · Undo" under the page |
| `session-range-in-progress-1440-dark.png` | `reader-session-range-1440.png` | `session-range-in-progress-1440-dark.jpg` | anchor armed via ui store (same state as shift-click / long-press) |
| `session-live-marks-panel-1440-dark.png` | `reader-live-marks-1440.png` | `session-live-marks-panel-1440-dark.jpg` |  |
| `progress-with-live-session-1440-dark.png` | `progress-live-1440.png` | `progress-with-live-session-1440-dark.jpg` |  |
| `session-summary-dialog-1440-dark.png` | `session-summary-1440.png` | `session-summary-dialog-1440-dark.jpg` |  |
| (new) | `reader-idle-undo-1440.png` | `reader-idle-mark-undo-1440-dark.jpg` | new: status line after Mark mistake from the popover, idle |
| (new) | `confirm-clear-marks-1440.png` | `reader-clear-marks-confirm-1440-dark.jpg` | new: Clear marks confirmation |
| (new) | `reader-clear-undo-1440.png` | `reader-clear-marks-undo-1440-dark.jpg` | new: "Cleared 2 marks · Undo" (8 s) in the status line |
| `progress-empty-1440-dark.png` | `progress-empty-1440.png` | `progress-empty-1440-dark.jpg` |  |
| `mistakes-empty-1440-dark.png` | `mistakes-empty-1440.png` | `mistakes-empty-1440-dark.jpg` |  |
| `sessions-empty-1440-dark.png` | `sessions-empty-1440.png` | `sessions-empty-1440-dark.jpg` |  |
| (new) |  | `reader-mushaf-p50-768-light.jpg` |  |
| (new) |  | `reader-verses-p50-768-light.jpg` |  |
| (new) |  | `progress-768-light.jpg` |  |
| (new) |  | `mistakes-words-768-light.jpg` |  |
| (new) |  | `mistakes-map-page-768-light.jpg` |  |
| (new) |  | `sessions-detail-768-light.jpg` |  |
| (new) |  | `settings-sheet-768-light.jpg` |  |
| (new) |  | `reader-mushaf-p50-reduced-motion-1440-light.jpg` | media emulation reduced-motion: {"rt":false,"rm":true} |
| (new) |  | `progress-reduced-motion-1440-light.jpg` | media emulation reduced-motion: {"rt":false,"rm":true} |
| (new) |  | `reader-mushaf-p50-reduced-transparency-1440-light.jpg` | media emulation reduced-transparency: {"rt":true,"rm":false} |
| (new) |  | `progress-reduced-transparency-1440-light.jpg` | media emulation reduced-transparency: {"rt":true,"rm":false} |
| (new) |  | `settings-sheet-over-scrolled-verses-reduced-motion-390-light.jpg` | settings sheet over a scrolled verse view, reduced-motion: {"rt":false,"rm":true} |
| (new) |  | `settings-sheet-over-scrolled-verses-reduced-transparency-390-light.jpg` | settings sheet over a scrolled verse view, reduced-transparency: {"rt":true,"rm":false} |
| (new) |  | `settings-sheet-over-scrolled-verses-reduced-motion-1440-light.jpg` | settings sheet over a scrolled verse view, reduced-motion: {"rt":false,"rm":true} |
| (new) |  | `settings-sheet-over-scrolled-verses-reduced-transparency-1440-light.jpg` | settings sheet over a scrolled verse view, reduced-transparency: {"rt":true,"rm":false} |
| (new) |  | `reader-uthmani-mushaf-p50-1024x768-light.jpg` | glyph mushaf must show the whole page or a closed card with the cue |
| (new) |  | `reader-tajweed-mushaf-p50-1024x768-light.jpg` |  |
| (new) |  | `reader-indopak-mushaf-p50-1024x768-light.jpg` |  |
| (new) |  | `reader-settings-open-p50-1024x768-light.jpg` | settings inspector (from 1024) or bottom sheet over the reader |
| (new) |  | `progress-1024x768-light.jpg` |  |
| (new) |  | `mistakes-1024x768-light.jpg` |  |
| (new) |  | `reader-uthmani-mushaf-p50-1366x650-light.jpg` | glyph mushaf must show the whole page or a closed card with the cue |
| (new) |  | `reader-tajweed-mushaf-p50-1366x650-light.jpg` |  |
| (new) |  | `reader-indopak-mushaf-p50-1366x650-light.jpg` |  |
| (new) |  | `reader-settings-open-p50-1366x650-light.jpg` | settings inspector (from 1024) or bottom sheet over the reader |
| (new) |  | `progress-1366x650-light.jpg` |  |
| (new) |  | `mistakes-1366x650-light.jpg` |  |
| (new) |  | `reader-uthmani-mushaf-p50-375x667-light.jpg` | glyph mushaf must show the whole page or a closed card with the cue |
| (new) |  | `reader-tajweed-mushaf-p50-375x667-light.jpg` |  |
| (new) |  | `reader-indopak-mushaf-p50-375x667-light.jpg` |  |
| (new) |  | `reader-settings-open-p50-375x667-light.jpg` | settings inspector (from 1024) or bottom sheet over the reader |
| (new) |  | `progress-375x667-light.jpg` |  |
| (new) |  | `mistakes-375x667-light.jpg` |  |
| (new) |  | `reader-uthmani-mushaf-p50-320x568-light.jpg` |  |
| (new) |  | `mistakes-320x568-light.jpg` |  |
| (new) |  | `sessions-320x568-light.jpg` |  |
| (new) |  | `progress-320x568-light.jpg` |  |
| (new) |  | `progress-with-live-session-320x568-light.jpg` | live (In progress) row at 320x568 |
| (new) |  | `reader-indopak-f1.6-p50-1024x768-light.jpg` | IndoPak mushaf at fontScale 1.6: margin arrows on screen, no sideways scroll |
| (new) |  | `reader-indopak-f1.6-p50-1100x800-light.jpg` | IndoPak mushaf at fontScale 1.6: margin arrows on screen, no sideways scroll |
| (new) |  | `reader-indopak-f1.6-p50-1180x820-light.jpg` | IndoPak mushaf at fontScale 1.6: margin arrows on screen, no sideways scroll |
| (new) |  | `reader-indopak-f1.6-rest-touch-p50-1024x768-light.jpg` | touch tablet, at rest |
| (new) |  | `reader-indopak-f1.6-after-swipe-touch-p50-1024x768-light.jpg` | after a horizontal swipe: {"x":0,"vv":0,"doc":1024,"vw":1024} |
| (new) |  | `reader-indopak-inspector-open-p50-1024x768-light.jpg` | settings inspector open over IndoPak mushaf |
| (new) |  | `reader-verses-inspector-open-p50-1024x768-light.jpg` | settings inspector open over the verse view |
