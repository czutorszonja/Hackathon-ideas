# compose.py: the method sheet (all outfits x four angles, captioned) and the single JPEGs.
#   python3 compose.py renders/final ../
import sys, os
from PIL import Image, ImageDraw, ImageFont
src, dst = sys.argv[1], sys.argv[2]
ROWS = [('O1', 'Flight', 'Pearl crew top + long straight sleeves (sewn sim), Ink shorts + ankle legs (sewn sim, pressed crease)'),
        ('O2', 'Dinner', 'Camel waistcoat (Studio mesh), Camel mini + knee pencil length (sewn sim, back slit)'),
        ('O3a', 'Sleeves: elbow straight', 'Pearl crew top + elbow straight sleeves (sewn sim), Ink mini (sewn sim)'),
        ('O3b', 'Sleeves: three-quarter bell', 'Pearl crew top + 3/4 bell sleeves (wrist bell draft cut 32 cm below the underarm), Ink mini')]
VIEWS = [(0, 'front'), (35, 'three-quarter'), (90, 'side'), (180, 'back')]
def font(sz, bold=False):
    for f in (['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'] if bold else []) + ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()
cw, ch = 330, 495; pad = 18; head = 120; rowcap = 56
W = pad + 4 * (cw + pad); H = head + len(ROWS) * (rowcap + ch + pad) + 40
sheet = Image.new('RGB', (W, H), (244, 241, 236)); d = ImageDraw.Draw(sheet)
d.text((pad, 22), 'Method B: Blender cloth simulation from the real 2D patterns', fill=(30, 30, 34), font=font(30, True))
d.text((pad, 66), 'Panels from the Studio drafts, sewn and draped on the proof mannequin (Blender 5.3 cloth, Cycles). Matte wool crepe, warm grey stage, same camera for every look.', fill=(80, 78, 74), font=font(15))
y = head
for key, name, cap in ROWS:
    d.text((pad, y + 6), f'{key}  {name}', fill=(30, 30, 34), font=font(20, True))
    d.text((pad, y + 32), cap, fill=(90, 88, 84), font=font(14))
    y += rowcap
    for k, (yaw, vn) in enumerate(VIEWS):
        p = os.path.join(src, key, f'view-{yaw:03d}.png')
        im = Image.open(p).convert('RGB')
        single = os.path.join(dst, f'B-{key}-{vn}.jpg'); im.save(single, quality=70, optimize=True)
        x = pad + k * (cw + pad)
        sheet.paste(im.resize((cw, ch), Image.LANCZOS), (x, y))
        d.text((x + 8, y + ch - 24), vn, fill=(70, 68, 64), font=font(14))
    y += ch + pad
d.text((pad, H - 32), 'Tops: the Studio\'s own crew top / waistcoat meshes (not re-simulated). Lowers and sleeves: sewn from the pattern pieces and simulated.', fill=(110, 108, 104), font=font(13))
out = os.path.join(dst, 'B-blender.jpg'); sheet.save(out, quality=72, optimize=True)
print(out, sheet.size, os.path.getsize(out))
for f in sorted(os.listdir(dst)):
    if f.startswith('B-') and f.endswith('.jpg'): print(f, os.path.getsize(os.path.join(dst, f)))
