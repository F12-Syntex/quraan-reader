# Measures each caption line with the bundled Inter SemiBold (56 px, -0.012em tracking) -> src/captionMetrics.json.
# The caption check uses these ink widths (not the layout width). Run: python3 scripts/caption-metrics.py
import json, re, pathlib
from PIL import ImageFont
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'src' / 'timeline.ts').read_text()
texts = set(re.findall(r"text: '((?:[^'\\]|\\.)*)'", src))
out = {}
for size in (56, 52):
    f = ImageFont.truetype(str(root / 'public' / 'fonts' / 'Inter-SemiBold.otf'), size)
    for t in texts:
        lines = t.replace('\\n', '\n').split('\n')
        ws = []
        for l in lines:
            box = f.getbbox(l)  # ink box of the glyphs
            ws.append(round(box[2] - box[0] + (-0.012 * size) * (len(l) - 1), 1))
        out[f'{size}:{t}'] = ws
(root / 'src' / 'captionMetrics.json').write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n')
print(json.dumps(out, indent=1, ensure_ascii=False))
