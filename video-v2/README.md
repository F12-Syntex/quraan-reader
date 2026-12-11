# Hifz Reader film v2

A 64 s promo (1920x1080) and a 32 s vertical cut (1080x1920) made only from frame-stepped captures of the real app, driven by real mouse, touch, keyboard and wheel input. The plan is `DESIGN.md`; §17 there records what was built and how it differs from the plan.

The capture clips are not in git (about 1 GB at 4K). Regenerate them as below.

## Regenerate the clips

From the repo root:

```sh
# 1. Build the app (the film was captured at the SHA in DESIGN.md §17).
npm run build && cp -r out /tmp/hifz-out
# 2. Serve it on :4190 (the take scripts expect this port).
npx serve@14.2.8 /tmp/hifz-out -l 4190 &
# 3. Capture. Uses the preinstalled Playwright Chromium and demo data only (window.__hifz.seedDemo()).
cd video-v2
node capture/takes.mts C          # C0..C4 (1280x720 @3)   ~1 h
node capture/takes.mts S          # S1     (1100x620 @3)
node capture/takes.mts W          # W1     (1440x810 @2)
node capture/takes.mts P          # P0..P4 (390x844 @3, touch)
#   --proxy           DPR 1 proxies for blocking (fast)
#   --only C3,C4      re-shoot some takes of a rig (the rig still replays the takes before them)
#   --retrack         replay without screenshots and refresh only the protected boxes in tracks/*.json
# Frames go to $HIFZ_V2_ROOT or the scratchpad path at the top of capture/takes.mts; each take is
# encoded to clips/<take>.mp4 (x264 crf 12, -g 15 -bf 0, bt709) as soon as it ends and its PNGs deleted.
# 4. Copy clips into public/clips and tracks into src/takes/.
node scripts/link-clips.mjs       # add --proxy to use the proxies
# 5. Measure what each clip really shows, frame by frame (feeds the hold check).
python3 scripts/take-diff.py      # -> src/takeDiff.json (committed; re-run after any re-shoot)
```

Each take script asserts the states it expects (exit code 2 if one fails) and records `track.json`: pointer, every input event, and the protected boxes of the UI per frame.

## Check and render

```sh
npm ci
npm run check        # camera limits, presses on plan and in frame, captions vs. live UI boxes, ring, SFX timing,
                     # and key-state holds >= 30 f measured on the clips (src/takeDiff.json), not on the plan
npm run typecheck
npm run studio       # preview
npm run render       # out/hifz-reader-v2{,-silent}.mp4 and out/hifz-reader-v2-vertical{,-silent}.mp4
node scripts/stills.mjs HifzV2 out/qa 60,500,900 1   # stills for review
# QA on the rendered files (run npm run check first: it writes .cache/holds.json and .cache/film-*.json)
python3 scripts/measure-holds.py out/hifz-reader-v2.mp4 m            # every key state >= 30 f in the mp4
python3 scripts/measure-holds.py out/hifz-reader-v2-vertical.mp4 v
python3 scripts/scan-blank.py out/hifz-reader-v2.mp4                 # one- or two-frame blank flashes
python3 scripts/scan-blank.py out/hifz-reader-v2-vertical.mp4 108 192
```

The versions with sound get one fixed gain after the render (`scripts/loudness.sh`, about -21 LUFS, true peak at most -1.5 dBTP).

`src/timeline.ts` is the single source of truth (shots, presses, camera keys, captions). `src/workbench.ts` is the video-shotcraft workbench manifest.

Sound: real-object foley from the skill's library (`public/audio/ATTRIBUTION.md`), one sound per recorded input event. No music.
