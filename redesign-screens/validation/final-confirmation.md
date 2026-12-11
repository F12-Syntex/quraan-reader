## Final confirmation run at a7e656f

Fresh build under `flock /tmp/hifz-build.lock`, served with `npx serve@14.2.8 out -l 4173`, the whole chain run once on final HEAD a7e656f (after the Sheet.tsx change e8e298f: Tab leaves the non-modal inspector, Esc returns focus to the opener from anywhere). No re-shoot. No file under `src/` edited. **No failures.**

| Check | Tally |
|---|---|
| typecheck | clean |
| lint | 0 problems |
| npm test | 78 passed, 3 files |
| build | OK, 8 static pages |
| smoke --matrix --seed | 60/60 |
| mushaf.cjs | 95 ok, 0 FAIL |
| verses.cjs | 63 ok, 0 FAIL |
| insights.cjs | 178 ok, 0 FAIL |
| settings.cjs | 73 ok, 0 FAIL |
| memorise.cjs mushaf / verses | 4/4 and 4/4 |
| validate-parity (full) | 122 keys, 0 FAIL: 161 inventory IDs = 113 PASS, 44 COVERED-BY-CHECK, 4 PASS (static); 9 extra keys all PASS, including `A11Y-inspector-tab-reach-1024/1440` (were FAIL in round 4) and `A11Y-inspector-nonmodal-1024/1440`, both focus-return tests, both skip-link tests, LP2-deeplinks |
| a11y (axe wcag2a+wcag2aa) | 104 runs, 0 violations; 136 incomplete, all judged false positives; 3 measured-contrast flags, the same 3 artifacts as before (scrolled-out palette row, two words under the open filter menu) |
| keyboard | 40/40 PASS |
| media: responsive | 114/114 |
| media: motion | 18/18 |
| media: transparency | 72/72 |
| validate-vfit | 24/24 |
| validate-segments | 28/28 |
| validate-hfit | 687/687 |
| old visuals DOM scan | 22 labels, 0 old |
