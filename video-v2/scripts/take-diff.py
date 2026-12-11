#!/usr/bin/env python3
"""Per-frame visible change of each recorded take (the real picture, not the plan).
For every clip in public/clips, decode at 1/8 of the capture size (gray) and count the pixels whose value
moved by more than 10 from the previous frame. The pointer is not in the clips (the ring is drawn later),
so a non-zero count is a change of the app itself: a state change, an animation step or a hover.
Writes src/takeDiff.json = { take: [count per frame] } for scripts/check.ts (the hold check).
usage: python3 scripts/take-diff.py [C1 P1 ...]"""
import json, os, subprocess, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLIPS = os.path.join(ROOT, 'public', 'clips')
OUT = os.path.join(ROOT, 'src', 'takeDiff.json')
def probe(p):
    o = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', p], capture_output=True, text=True, check=True).stdout.strip()
    return [int(v) for v in o.split(',')]
def diff(take):
    p = os.path.join(CLIPS, take + '.mp4')
    w, h = probe(p)
    W, H = w // 8 // 2 * 2, h // 8 // 2 * 2
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-threads', '4', '-i', p, '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.int16)
    d = [0] + [int((np.abs(fr[i] - fr[i - 1]) > 10).sum()) for i in range(1, len(fr))]
    return d
takes = sys.argv[1:] or sorted(f[:-4] for f in os.listdir(CLIPS) if f.endswith('.mp4'))
data = json.load(open(OUT)) if os.path.exists(OUT) else {}
for t in takes:
    data[t] = diff(t)
    print(t, len(data[t]), 'frames,', sum(1 for v in data[t] if v > 0), 'changed')
json.dump(data, open(OUT, 'w'), separators=(',', ':'))
