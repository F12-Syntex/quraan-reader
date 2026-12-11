#!/usr/bin/env python3
"""Time every key-state hold on a RENDERED film (REVIEW P1: measure the mp4, not the plan).
Reads .cache/holds.json and .cache/film-<m|v>.json (written by scripts/check.ts). Decodes the render at
1/8 size (gray) and counts, per frame, the pixels that moved by more than 10 from the frame before,
outside the pointer ring and the captions. On camera-still frames a count >= T is a change of the app.
For each key state: from its first frame (holds.json F0) to the first change after the state's own
entrance animation (E1) has ended (and >= 24 frames settled); frames where the camera moves cannot show a change and are counted as held.
usage: python3 scripts/measure-holds.py out/hifz-reader-v2.mp4 m   (or out/...-vertical.mp4 v)"""
import json, subprocess, sys
import numpy as np
mp4, film = sys.argv[1], sys.argv[2]
T = int(sys.argv[3]) if len(sys.argv) > 3 else 30
W, H = (240, 135) if film == 'm' else (135, 240)
S = 1920 / W if film == 'm' else 1080 / W
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.int16)
fm = json.load(open(f'.cache/film-{film}.json'))
holds = [h for h in json.load(open('.cache/holds.json')) if h['film'] == film]
n = len(fr)
cnt = np.zeros(n, int)
for F in range(1, n):
    if F >= len(fm['still']) or not fm['still'][F]:
        cnt[F] = -1
        continue
    m = np.abs(fr[F] - fr[F - 1]) > 10
    for b in fm['masks'][F] + fm['masks'][F - 1]:
        x0, y0 = max(0, int(b[0] / S)), max(0, int(b[1] / S))
        x1, y1 = min(W, int((b[0] + b[2]) / S) + 1), min(H, int((b[1] + b[3]) / S) + 1)
        if x1 > x0 and y1 > y0: m[y0:y1, x0:x1] = False
    cnt[F] = int(m.sum())
bad = 0
print(f'{mp4}: {n} frames; change threshold {T} px at {W}x{H}')
for h in holds:
    F0, F1 = h['F0'], h['F1']
    f = F0
    # skip the state's own entrance: its animation as measured on the take (E1, from check.ts), then any
    # change less than 4 frames after it
    f = max(f, h.get('E1', F0))
    while True:
        nx = next((g for g in range(f + 1, min(f + 4, n)) if cnt[g] >= T), None)
        if nx is None: break
        f = nx
    nxt = next((g for g in range(f + 1, min(n, F1 + 60)) if cnt[g] >= T), None)
    end = min(nxt if nxt is not None else F1, F1)
    moving = int(sum(1 for g in range(F0, end) if cnt[g] < 0))
    held = end - F0
    flag = 'OK ' if held >= 30 else 'SHORT'
    if held < 30: bad += 1
    note = f' (camera moving {moving} f)' if moving else ''
    early = f'  first change at {film}{nxt}, before the planned end {film}{F1}' if nxt is not None and nxt < F1 else ''
    settled = end - f - 1
    if settled < 24: bad += 1; flag = 'SHORT'
    print(f'{flag} {held:3d} f (settled {settled:3d})  {film}{F0}-{film}{end}  {h["name"]}{note}{early}')
print('PASS' if not bad else f'FAIL ({bad} short)')
sys.exit(1 if bad else 0)
