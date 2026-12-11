#!/usr/bin/env python3
"""Where does each SFX land in a rendered mp4, relative to its event frame?
usage: ../node_modules/.bin/tsx scripts/dump-cues.ts > .cache/cues.json
       python3 scripts/measure-av-offset.py out/hifz-reader-v2.mp4 .cache/cues.json main
For every cue: decode the output audio (mono 48 kHz), look in a window around the cue's sequence start,
and find the audible peak (onset for the pencil, which is placed by its onset). Reports measured
peak frame - event frame; the film passes when every |delta| <= 3. Also prints the implied output
offset (measured peak - (from + file lag)), whose median is OUTPUT_AUDIO_OFFSET_F."""
import json, subprocess, sys
import numpy as np

mp4, cues_path, which = sys.argv[1], sys.argv[2], sys.argv[3]
SR, FPS = 48000, 30
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
a = np.abs(np.frombuffer(raw, dtype=np.float32))
cues = json.load(open(cues_path))[which]
spf = SR / FPS
deltas, offs = [], []
for i, c in enumerate(cues):
    lo = int(c['from'] * spf)
    nxt = min([q['from'] for q in cues if q['from'] > c['from']] + [c['from'] + c['dur']])
    hi = int(min(c['from'] + c['dur'], nxt) * spf)
    w = a[lo:hi]
    if len(w) == 0 or w.max() < 1e-4:
        print(f"{c['note']:<34} silent"); deltas.append(99); continue
    if 'pencil' in c['src']:
        idx = int(np.argmax(w > 0.1 * w.max()))
    else:
        idx = int(np.argmax(w))
    pf = (lo + idx) / spf
    d = pf - c['at']
    deltas.append(d); offs.append(pf - (c['from'] + c['lag']))
    print(f"{c['note']:<34} event {c['at']:5d}  peak {pf:8.2f}  delta {d:+5.2f}  level {20*np.log10(w.max()):6.1f} dBFS")
print(f"cues {len(cues)}  max |delta| {max(abs(x) for x in deltas):.2f} f  median implied offset {np.median(offs):.2f} f")
sys.exit(0 if all(abs(x) <= 3 for x in deltas) else 1)
