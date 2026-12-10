"""Derives film textures from the 4x capture masters (run after capture.mjs).

- public/tex/<name>.png : full 1920x1300 viewport at 2x (3840x2600), Lanczos downscale of the master
- public/cut/<cut>.png  : 4x crop of the master at the cutout's whole-px CSS box (from layout.json)

Both come from the same master, so a cutout placed at its CSS box sits exactly on its texture.
"""
import json
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MASTERS = os.path.join(HERE, 'masters')
TEX = os.path.join(ROOT, 'public', 'tex')
CUT = os.path.join(ROOT, 'public', 'cut')
os.makedirs(TEX, exist_ok=True)
os.makedirs(CUT, exist_ok=True)

layout = json.load(open(os.path.join(ROOT, 'src', 'layout.json')))
S = layout['masterScale']
only = set(sys.argv[1:])

for name, t in layout['textures'].items():
    if only and name not in only:
        continue
    im = Image.open(os.path.join(MASTERS, t['master'])).convert('RGB')
    w, h = im.size
    assert (w, h) == (layout['viewport']['width'] * S, layout['viewport']['height'] * S), (name, im.size)
    im.resize((w // 2, h // 2), Image.LANCZOS).save(os.path.join(TEX, f'{name}.png'), optimize=True)
    for c in t['cutouts']:
        b = c['box']
        crop = im.crop((b['x'] * S, b['y'] * S, (b['x'] + b['w']) * S, (b['y'] + b['h']) * S))
        crop.save(os.path.join(CUT, f"{c['name']}.png"), optimize=True)
    print(name, 'tex', os.path.getsize(os.path.join(TEX, f'{name}.png')) // 1024, 'KB',
          [c['name'] for c in t['cutouts']])
