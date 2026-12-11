#!/usr/bin/env python3
"""Find one- or two-frame 'chrome only' flashes in a render: frames whose picture detail (luma std over a
downscaled frame) collapses against both neighbours. usage: python3 scripts/scan-blank.py out/x.mp4 [W H]"""
import subprocess, sys
import numpy as np
src = sys.argv[1]
W, H = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (192, 108)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True, check=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
# detail = mean absolute gradient (text and page edges); a blank frame keeps only chrome and the bloom
det = np.array([np.abs(np.diff(f, axis=1)).mean() + np.abs(np.diff(f, axis=0)).mean() for f in fr])
hits = []
for i in range(1, len(det) - 2):
    for n in (1, 2):  # flash of n frames
        if i + n >= len(det): continue
        lo = min(det[i - 1], det[i + n])
        if any(det[j] < 0.2 for j in range(i, i + n)): continue  # a flat dip frame (by design)
        if all(det[j] < 0.6 * lo for j in range(i, i + n)) and lo > 1.0:
            hits.append((i, n, round(float(det[i]), 2), round(float(lo), 2)))
for h in hits: print(f'frame {h[0]} ({h[1]} f): detail {h[2]} vs neighbours {h[3]}')
print(f'{len(fr)} frames, {len(hits)} flash(es)')
sys.exit(1 if hits else 0)
