# sheet.py — compose transparent QA renders onto the Studio's stage field (#CFC9BF -> #B9B2A7) as
# one labelled JPEG row (python3 with Pillow).
#
#   python3 sheet.py out.jpg "title" label1=img1.png label2=img2.png ... [--h 520] [--q 78]
# An out path ending in .png writes a palette PNG. Offline tool (scripts/drape-library/README.md).
import sys
from PIL import Image, ImageDraw, ImageFont

args = sys.argv[1:]
H = int(args[args.index('--h') + 1]) if '--h' in args else 520
Q = int(args[args.index('--q') + 1]) if '--q' in args else 78
pos = [a for i, a in enumerate(args) if not a.startswith('--') and (i == 0 or args[i - 1] not in ('--h', '--q'))]
out, title, items = pos[0], pos[1], pos[2:]

def field(w, h):
    top, bot = (0xCF, 0xC9, 0xBF), (0xB9, 0xB2, 0xA7)
    im = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / max(1, h - 1)
        d.line([(0, y), (w, y)], fill=tuple(round(a + (c - a) * t) for a, c in zip(top, bot)))
    return im

tiles = []
for it in items:
    lab, path = it.split('=', 1) if '=' in it else ('', it)
    im = Image.open(path).convert('RGBA')
    im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    bg = field(im.width, H).convert('RGBA')
    bg.alpha_composite(im)
    tiles.append((lab, bg.convert('RGB')))
try:
    font = ImageFont.truetype('DejaVuSans.ttf', 13); tfont = ImageFont.truetype('DejaVuSans.ttf', 15)
except Exception:
    font = tfont = ImageFont.load_default()
pad = 6; head = 26 if title else 0
W = sum(t.width for _, t in tiles) + pad * (len(tiles) + 1)
sheet = Image.new('RGB', (W, H + 2 * pad + head + 18), (0xF6, 0xF2, 0xEA))
d = ImageDraw.Draw(sheet)
if title: d.text((pad, 6), title, fill=(40, 38, 35), font=tfont)
x = pad
for lab, t in tiles:
    sheet.paste(t, (x, head + pad))
    d.text((x + 2, head + pad + H + 3), lab, fill=(60, 57, 52), font=font)
    x += t.width + pad
if out.endswith('.png'): sheet.quantize(colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(out, optimize=True)
else: sheet.save(out, quality=Q, optimize=True, progressive=True)
print('wrote', out, sheet.size)
