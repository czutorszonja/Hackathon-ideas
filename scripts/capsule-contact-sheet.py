#!/usr/bin/env python3
"""Compose the SZUGAR Nine proof sheets from scripts/render-capsule-proofs.cjs output.

    python3 -I scripts/capsule-contact-sheet.py <raw dir> <out dir> [<studio dir>]

Writes, on warm ivory, JPEG quality about 70, at most 2400 px wide:
  contact-sheet.jpg      the proof outfits side by side, each with a plain caption and a row of piece
                         chips; the P6 garment grid; the reversal pairs; the figure decision
  p6-garment-grid.jpg    the 27 garments: lowers across the top, tops down the side, '9 pieces' corner
  <outfit>.jpg           each proof outfit front, three-quarter and back, with its chips (< 250 KB)
  details.jpg            the detail crops (P1 shoulder, P2 back slit and seam, P3 zip, P5 waist lap)
  pieces.jpg             the nine pieces alone: side 1 from the front, turned to side 2 from the back,
                         the zip join drawn on each
  figure-check.jpg       the build (display vs fuller medium) and the tone (clay, chosen, vs stone)
The capsule data (names, faces, worn pieces) is read from studio/js/capsule.js with node.
"""
import json
import os
import subprocess
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

RAW, OUT = sys.argv[1], sys.argv[2]
STUDIO = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'studio')
IVORY = (244, 239, 230)
INK = (30, 28, 26)
TEXT2 = (85, 85, 85)      # captions: about #555 (contrast on ivory well above 6:1)
RULE = (214, 206, 194)
FACE_HEX = {'pearl': '#E6E3DE', 'black': '#16181C', 'caramel': '#A47B52', 'oxblood': '#581213'}
FACE_NAME = {'pearl': 'Pearl', 'black': 'Ink', 'caramel': 'Camel', 'oxblood': 'Oxblood'}
# the full-figure renders are cropped just above the ankle-to-foot join of the display form, so
# every figure ends at the same place (the trouser hem shows, the pumps never do)
KEEP_H = 0.94


def font(size, weight='regular'):
    f = {'regular': 'Inter-Regular.otf', 'medium': 'Inter-Medium.otf', 'semibold': 'Inter-SemiBold.otf', 'bold': 'Inter-Bold.otf'}[weight]
    for d in ['/usr/share/fonts/opentype/inter', '/usr/share/fonts/truetype/dejavu']:
        p = os.path.join(d, f)
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    p = '/usr/share/fonts/truetype/dejavu/' + ('DejaVuSans-Bold.ttf' if weight in ('semibold', 'bold') else 'DejaVuSans.ttf')
    return ImageFont.truetype(p, size) if os.path.exists(p) else ImageFont.load_default()


def capsule():
    js = ("import * as C from " + json.dumps('file://' + os.path.abspath(os.path.join(STUDIO, 'js', 'capsule.js'))) + ";"
          "console.log(JSON.stringify({outfits: C.PROOF_OUTFITS, pieces: C.NINE_PIECES, tank: C.SQUARE_TANK, satin: C.WAISTCOAT_SATIN,"
          " tops: C.GRID_TOPS, lowers: C.GRID_LOWERS, fuller: C.CAPSULE_FULLER, figure: C.CAPSULE_FIGURE}));")
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], text=True))


CAP = capsule()
PIECE = {p['uid']: p for p in CAP['pieces'] + [CAP['tank'], CAP['satin']]}


def raw(name):
    return Image.open(os.path.join(RAW, name + '.png')).convert('RGB')


def figure_crop(im):
    return im.crop((0, 0, im.width, round(im.height * KEEP_H)))


def fit_w(im, w):
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def fit_h(im, h):
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def save_jpeg(im, path, q=70, limit=None):
    while True:
        im.save(path, 'JPEG', quality=q, optimize=True, progressive=True)
        if limit is None or os.path.getsize(path) <= limit or q <= 45:
            return q
        q -= 4


def wrap(draw, text, f, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=f) <= width:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def text_block(draw, xy, text, f, width, fill, gap=4):
    x, y = xy
    for line in wrap(draw, text, f, width):
        draw.text((x, y), line, font=f, fill=fill)
        y += f.size + gap
    return y


# ---- pieces cut out of their renders (diff against the empty stage) ----
_cut_cache = {}


def cutout(uid, face):
    """The piece's render cut out against the empty stage: (RGBA image cropped to the piece)."""
    k = (uid, face)
    if k in _cut_cache:
        return _cut_cache[k]
    im = raw(f'piece-{uid}-{face}')
    bg = raw('piece-stage-180' if face == 'side2' else 'piece-stage-0')
    d = ImageChops.difference(im, bg).convert('L')
    # eroded a pixel, never dilated: a dilated mask carried a rim of the pale stage round dark pieces
    mask = d.point(lambda v: 0 if v < 6 else min(255, (v - 6) * 12)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.6))
    box = mask.point(lambda v: 255 if v > 40 else 0).getbbox()
    rgba = im.copy()
    rgba.putalpha(mask)
    out = rgba.crop(box) if box else rgba
    _cut_cache[k] = out
    return out


def chip(uid, face, h=64):
    """A piece chip: the piece's thumbnail on a small ivory card with a fine rule."""
    p = PIECE[uid] if uid in PIECE else None
    # the square tank and the satin-faced waistcoat use the waistcoat's cutout as their thumbnail
    base = 'n-waistcoat' if uid in ('n-tank', 'n-waistcoat-satin') else uid
    img = cutout(base, face)
    card = Image.new('RGB', (h, h), (250, 247, 241))
    th = img.copy()
    th.thumbnail((h - 10, h - 10), Image.LANCZOS)
    card.paste(th, ((h - th.width) // 2, (h - th.height) // 2), th)
    ImageDraw.Draw(card).rectangle((0, 0, h - 1, h - 1), outline=RULE)
    return card, (p['name'] if p else uid)


def face_colour(uid, face):
    return PIECE[uid]['faces'][face]['colour']


def chips_row(wear, width, h=64, label_px=15):
    """A row of piece chips with each piece's short name and the face shown."""
    gap = 10
    n = len(wear)
    cw = min(h + 30, (width - gap * (n - 1)) // n)
    if cw < 72:
        label_px = 13
    f = font(label_px, 'medium')
    row = Image.new('RGB', (width, h + label_px * 2 + 12), IVORY)
    d = ImageDraw.Draw(row)
    x = 0
    for w in wear:
        uid, face = w['uid'], w['face']
        card, name = chip(uid, face, h=min(h, cw))
        row.paste(card, (x + (cw - card.width) // 2, 0))
        short = name.replace('Long sleeves', 'Sleeves').replace('Knee length', 'Knee len.').replace('Midi length', 'Midi len.').replace('Square tank', 'Sq. tank').replace('Waistcoat (satin reverse)', 'Waistcoat').replace('Ankle legs', 'Legs')
        cname = FACE_NAME[face_colour(uid, face)]
        for i, t in enumerate([short, cname]):
            tw = d.textlength(t, font=f)
            d.text((x + (cw - tw) / 2, card.height + 4 + i * (label_px + 2)), t, font=f, fill=TEXT2 if i else INK)
        x += cw + gap
    return row


def plus_signs(row, wear, width, h=64):
    return row  # chips are spaced; a plus sign is drawn by the caller in the gap


def outfit_chips(o, width, h=64):
    row = chips_row(o['wear'], width, h)
    d = ImageDraw.Draw(row)
    n = len(o['wear'])
    gap = 10
    cw = min(h + 30, (width - gap * (n - 1)) // n)
    f = font(18, 'medium')
    for i in range(1, n):
        x = i * (cw + gap) - gap / 2
        d.text((x - 5, h / 2 - 12), '+', font=f, fill=TEXT2)
    return row


def pieces_line(o):
    names = []
    for w in o['wear']:
        names.append(f"{PIECE[w['uid']]['name'].lower()} ({FACE_NAME[face_colour(w['uid'], w['face'])]})")
    return ' + '.join(names)


# ---------------------------------------------------------------------------------------------
os.makedirs(OUT, exist_ok=True)
OUTFITS = CAP['outfits']

# ---- singles: front, three-quarter, back, caption, chips ----
for o in OUTFITS:
    frames = [figure_crop(raw(f"{o['id']}-{v}")) for v in ('front', 'three', 'back')]
    fw = 520
    frames = [fit_w(f, fw) for f in frames]
    pad = 24
    W = pad * 2 + fw * 3 + 12 * 2
    capt_h = 190
    sheet = Image.new('RGB', (W, pad + frames[0].height + capt_h), IVORY)
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(frames):
        sheet.paste(f, (pad + i * (fw + 12), pad))
        lab = ['Front', 'Three-quarter', 'Back'][i]
        d.text((pad + i * (fw + 12) + 12, pad + 10), lab, font=font(17, 'medium'), fill=(70, 66, 62))
    y = pad + frames[0].height + 18
    d.text((pad, y), f"{o['proof']}  {o['name']}", font=font(30, 'semibold'), fill=INK)
    text_block(d, (pad, y + 42), o['note'] + '.  Pieces: ' + pieces_line(o) + '.', font(19), 900, TEXT2)
    ch = outfit_chips(o, 560, 64)
    sheet.paste(ch, (W - pad - ch.width, y + 6))
    save_jpeg(sheet, os.path.join(OUT, f"{o['id']}.jpg"), 70, 250_000)

# ---- P6 garment grid ----
def grid_sheet(width=2400, title=True):
    tops, lowers = CAP['tops'], CAP['lowers']
    cols, rows = len(lowers) + 1, len(tops) + 1
    pad = 28
    head = 120 if title else 0
    cw = (width - pad * 2 - 10 * (cols - 1)) // cols
    probe = figure_crop(raw('grid-x-0'))
    ch = round(probe.height * cw / probe.width)
    lab_h = 52
    H = pad + head + rows * (ch + lab_h) + (rows - 1) * 10 + pad
    sheet = Image.new('RGB', (width, H), IVORY)
    d = ImageDraw.Draw(sheet)
    if title:
        d.text((pad, pad), 'P6  The garment grid: 9 pieces, 27 garments', font=font(40, 'semibold'), fill=INK)
        d.text((pad, pad + 54), 'Lowers worn alone across the top, tops worn alone down the side. Each inner cell is that top and that lower zipped and snapped into one garment, in one colour.', font=font(21), fill=TEXT2)
    y0 = pad + head
    for r in range(rows):
        for c in range(cols):
            x = pad + c * (cw + 10)
            y = y0 + r * (ch + lab_h + 10)
            if r == 0 and c == 0:
                d.rectangle((x, y, x + cw, y + ch), fill=(236, 229, 217))
                f1, f2 = font(64, 'semibold'), font(26, 'medium')
                for i, (t, f, col) in enumerate([('9', f1, INK), ('pieces', f2, INK), ('27', f1, INK), ('garments', f2, INK)]):
                    tw = d.textlength(t, font=f)
                    yy = y + ch * 0.18 + [0, 74, 150, 224][i]
                    d.text((x + (cw - tw) / 2, yy), t, font=f, fill=col)
                continue
            t = r - 1 if r else None
            l = c - 1 if c else None
            name = f"grid-{'x' if t is None else t}-{'x' if l is None else l}"
            im = fit_w(figure_crop(raw(name)), cw)
            sheet.paste(im, (x, y))
            if r == 0 or c == 0:
                d.rectangle((x, y, x + cw - 1, y + ch - 1), outline=(190, 180, 166), width=2)
            label = (lowers[l]['name'] if t is None else tops[t]['name'] if l is None else None)
            if label is None:
                from_top = tops[t]['name']
                one = {'Tee': ['Tee mini dress', 'Tee pencil dress', 'Tee midi dress', 'Playsuit', 'Bermuda playsuit', 'Short-sleeve jumpsuit'],
                       'Long-sleeve top': ['Long-sleeve mini dress', 'Long-sleeve pencil dress', 'Long-sleeve midi dress', 'Long-sleeve playsuit', 'Long-sleeve bermuda playsuit', 'Long-sleeve jumpsuit'],
                       'Waistcoat': ['Waistcoat mini dress', 'Waistcoat pencil dress', 'Waistcoat midi dress', 'Sleeveless playsuit', 'Sleeveless bermuda playsuit', 'Sleeveless jumpsuit']}
                label = one[from_top][l]
            f = font(18, 'medium')
            lines = wrap(d, label, f, cw - 6)[:2]
            for i, ln in enumerate(lines):
                tw = d.textlength(ln, font=f)
                d.text((x + (cw - tw) / 2, y + ch + 6 + i * 21), ln, font=f, fill=TEXT2 if (r and c) else INK)
    return sheet


grid = grid_sheet()
save_jpeg(grid, os.path.join(OUT, 'p6-garment-grid.jpg'), 70)

# ---- details ----
DETAILS = [('detail-p1-shoulder', 'P1 shoulder', 'The crew top\'s cap lies flush with the shoulder line: no lift, no peak.'),
           ('detail-p2-back-slit', 'P2 back: slit and skirt seam', 'Midi length zipped onto the mini 36 cm below the waist (the seam line; 36 cm is a proposed Fit Standard change, today 30), 16 cm back slit, self-lined.'),
           ('detail-p3-front-zip', 'P3 waistcoat front', 'The 14 cm V stops above the bust; the centre-front zip is a fine line.'),
           ('detail-p5-back-lap', 'P5 back: waist lap', 'The waistcoat laps the shorts waistband from the back: one line, the CB zip of the shorts hidden.')]
tw_ = 560
ims = [fit_w(raw(n), tw_) for n, _, _ in DETAILS]
pad = 28
W = pad * 2 + tw_ * 4 + 16 * 3
H = pad + 70 + ims[0].height + 150
sheet = Image.new('RGB', (W, H), IVORY)
d = ImageDraw.Draw(sheet)
d.text((pad, pad), 'Detail crops', font=font(36, 'semibold'), fill=INK)
for i, ((n, t, s), im) in enumerate(zip(DETAILS, ims)):
    x = pad + i * (tw_ + 16)
    sheet.paste(im, (x, pad + 70))
    d.text((x, pad + 70 + im.height + 14), t, font=font(22, 'semibold'), fill=INK)
    text_block(d, (x, pad + 70 + im.height + 46), s, font(18), tw_, TEXT2)
save_jpeg(sheet, os.path.join(OUT, 'details.jpg'), 70, 400_000)

# ---- pieces ----
GROUPS = [('Tops', ['n-tee', 'n-waistcoat', 'n-sleeves']), ('Skirt system', ['n-mini', 'n-knee', 'n-midi']), ('Trouser system', ['n-shorts', 'n-bermuda', 'n-trouser'])]
JOINS = {'n-tee': 'gives the sleeve zip at the cap; laps any waistband', 'n-waistcoat': 'no sleeve zip (by design); laps any waistband',
         'n-sleeves': 'a pair (one shown); zip onto the crew top\'s cap', 'n-mini': 'gives the skirt-length zip at its hem',
         'n-knee': 'zips onto the mini\'s hem', 'n-midi': 'zips onto the mini\'s hem', 'n-shorts': 'gives the leg zips 6 cm below the crotch',
         'n-bermuda': 'zip onto the shorts', 'n-trouser': 'zip onto the shorts'}
# one scale for every piece: px per render px
SCALE = 1.35
cell_w, cell_h = 700, 520
pad = 30
W = pad * 2 + 200 + cell_w * 3
H = pad + 130 + len(GROUPS) * (cell_h + 20) + 20
sheet = Image.new('RGB', (W, H), IVORY)
d = ImageDraw.Draw(sheet)
d.text((pad, pad), 'The nine pieces', font=font(42, 'semibold'), fill=INK)
d.text((pad, pad + 58), 'Each piece on its own, at one scale: side 1 from the front, then turned inside out to side 2 and seen from the back. The fine cord marks where it zips on (the waistcoat zips onto nothing: it laps the waistband).', font=font(21), fill=TEXT2)
for gi, (gname, uids) in enumerate(GROUPS):
    y = pad + 130 + gi * (cell_h + 20)
    d.line((pad, y - 8, W - pad, y - 8), fill=RULE, width=2)
    d.text((pad, y + cell_h / 2 - 40), gname, font=font(26, 'semibold'), fill=INK)
    for ci, uid in enumerate(uids):
        x = pad + 200 + ci * cell_w
        a, b = cutout(uid, 'side1'), cutout(uid, 'side2')
        if uid == 'n-sleeves':
            # one sleeve of the pair (the pair spans the whole figure): the wearer's left from the front, the same sleeve from the back
            a, b = a.crop((a.width // 2, 0, a.width, a.height)), b.crop((0, 0, b.width // 2, b.height))
            a, b = a.crop(a.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()), b.crop(b.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
        a = a.resize((round(a.width * SCALE), round(a.height * SCALE)), Image.LANCZOS)
        b = b.resize((round(b.width * SCALE), round(b.height * SCALE)), Image.LANCZOS)
        img_h = cell_h - 130
        k = min(1, img_h / max(a.height, b.height), (cell_w - 60) / (a.width + b.width + 30))
        if k < 1:
            a = a.resize((round(a.width * k), round(a.height * k)), Image.LANCZOS)
            b = b.resize((round(b.width * k), round(b.height * k)), Image.LANCZOS)
        total = a.width + 30 + b.width
        x0 = x + (cell_w - 40 - total) // 2
        base = y + img_h
        sheet.paste(a, (x0, base - a.height), a)
        sheet.paste(b, (x0 + a.width + 30, base - b.height), b)
        p = PIECE[uid]
        s1, s2 = FACE_NAME[p['faces']['side1']['colour']], FACE_NAME[p['faces']['side2']['colour']]
        d.text((x, base + 16), p['name'], font=font(24, 'semibold'), fill=INK)
        d.text((x, base + 50), f'Side 1 {s1}  /  turned: side 2 {s2}', font=font(18, 'medium'), fill=TEXT2)
        d.text((x, base + 76), JOINS[uid], font=font(17), fill=TEXT2)
save_jpeg(sheet, os.path.join(OUT, 'pieces.jpg'), 70, 600_000)

# ---- figure check ----
pairs = [('build-display', f"Display figure: 175 cm, 87 / 65 / 93, upper arm {CAP['figure']['upperArm']}"),
         ('build-fuller', f"Fuller medium build: {CAP['fuller']['bust']} / {CAP['fuller']['waist']} / {CAP['fuller']['hip']}, upper arm {CAP['fuller']['upperArm']}"),
         ('tone-clay', 'Warm clay #7E6A5E: CHOSEN'), ('tone-stone', 'Grey stone #76706A: dropped (cold, grey)')]
fw = 440
ims = [fit_w(figure_crop(raw(n)), fw) for n, _ in pairs]
pad = 28
W = pad * 2 + fw * 4 + 16 * 3 + 30
H = pad + 120 + ims[0].height + 110
sheet = Image.new('RGB', (W, H), IVORY)
d = ImageDraw.Draw(sheet)
d.text((pad, pad), 'P6 figure check: build and tone', font=font(36, 'semibold'), fill=INK)
d.text((pad, pad + 50), 'Decision: the mannequin is warm mid clay #7E6A5E (L* 46), set in MANNEQUIN_COLOR, FORM_TONES.plaster and FIGURE_SURFACES and in CAPSULE.md. The build is the founder\'s call: left pair.', font=font(20), fill=TEXT2)
for i, ((n, t), im) in enumerate(zip(pairs, ims)):
    x = pad + i * (fw + 16) + (30 if i >= 2 else 0)
    sheet.paste(im, (x, pad + 120))
    text_block(d, (x, pad + 120 + im.height + 12), t, font(19, 'semibold' if 'CHOSEN' in t else 'medium'), fw, INK if 'CHOSEN' in t else TEXT2)
d.line((pad + 2 * (fw + 16) + 6, pad + 120, pad + 2 * (fw + 16) + 6, pad + 120 + ims[0].height), fill=RULE, width=2)
save_jpeg(sheet, os.path.join(OUT, 'figure-check.jpg'), 70, 400_000)

# ---- contact sheet ----
W = 2400
pad = 32
n = len(OUTFITS)
gap = 14
cw = (W - pad * 2 - gap * (n - 1)) // n
fronts = [fit_w(figure_crop(raw(f"{o['id']}-front")), cw) for o in OUTFITS]
fh = fronts[0].height
chip_h = 56
capt_h = 270
grid_small = fit_w(grid_sheet(2400, title=False), 1560)
rev_w = W - pad * 2 - 1560 - 40
H = pad + 150 + fh + capt_h + 40 + 70 + grid_small.height + 120
sheet = Image.new('RGB', (W, H), IVORY)
d = ImageDraw.Draw(sheet)
d.text((pad, pad), 'SZUGAR Nine   9 pieces. 27 garments.', font=font(52, 'semibold'), fill=INK)
d.text((pad, pad + 70), 'Nine reversible everyday pieces in fine wool crepe that zip and snap together. Ink, Pearl and Camel; Oxblood only inside the waistcoat. Proof revision 2: front views, made to measure, studio stage.', font=font(23), fill=TEXT2)
y = pad + 150
for i, (o, im) in enumerate(zip(OUTFITS, fronts)):
    x = pad + i * (cw + gap)
    sheet.paste(im, (x, y))
    yy = y + fh + 12
    yy = text_block(d, (x, yy), f"{o['proof']}  {o['name']}", font(21, 'semibold'), cw - 4, INK, gap=3)
    yy = text_block(d, (x, yy + 6), o['note'] + '.', font(17), cw - 4, TEXT2, gap=3)
    ch = outfit_chips(o, cw, chip_h)
    sheet.paste(ch, (x, y + fh + capt_h - ch.height + 10))
y2 = y + fh + capt_h + 40
d.line((pad, y2 - 14, W - pad, y2 - 14), fill=RULE, width=2)
d.text((pad, y2), 'P6  The garment grid: few pieces, many garments', font=font(30, 'semibold'), fill=INK)
d.text((pad, y2 + 40), 'Lowers alone across the top, tops alone down the side; each inner cell is one top + one lower in one colour.', font=font(19), fill=TEXT2)
sheet.paste(grid_small, (pad - 18, y2 + 70))
# reversal pairs: the same piece on both faces
rx = pad + 1560 + 20
d.text((rx, y2), 'Turn it inside out', font=font(30, 'semibold'), fill=INK)
d.text((rx, y2 + 40), 'The same piece on both faces.', font=font(19), fill=TEXT2)
ry = y2 + 90
pair_h = 250
for uid in ['n-tee', 'n-waistcoat', 'n-midi', 'n-trouser']:
    a, b = cutout(uid, 'side1'), cutout(uid, 'side2')
    k = min(pair_h / a.height, pair_h / b.height, (rev_w / 2 - 50) / max(a.width, b.width))
    a = a.resize((round(a.width * k), round(a.height * k)), Image.LANCZOS)
    b = b.resize((round(b.width * k), round(b.height * k)), Image.LANCZOS)
    cx = rx + rev_w / 4
    sheet.paste(a, (round(cx - a.width / 2), ry + pair_h - a.height), a)
    sheet.paste(b, (round(cx + rev_w / 2 - b.width / 2), ry + pair_h - b.height), b)
    p = PIECE[uid]
    s1, s2 = FACE_NAME[p['faces']['side1']['colour']], FACE_NAME[p['faces']['side2']['colour']]
    d.text((round(cx + rev_w / 4 - 16), ry + pair_h / 2 - 20), '<>', font=font(26, 'medium'), fill=TEXT2)
    lab = f"{p['name']}: {s1} / {s2}"
    d.text((rx, ry + pair_h + 8), lab, font=font(19, 'medium'), fill=INK)
    ry += pair_h + 50
fy = H - 90
d.line((pad, fy - 16, W - pad, fy - 16), fill=RULE, width=2)
text_block(d, (pad, fy), 'Mannequin: warm mid clay #7E6A5E (decided; CAPSULE.md updated). Figure 175 cm, 87 / 65 / 93, upper arm 30; a fuller build is on figure-check.jpg. Renders are self-lined: the other face shows only when a piece is turned. Back, three-quarter and detail views: the singles and details.jpg.', font(19), W - pad * 2, TEXT2)
save_jpeg(sheet, os.path.join(OUT, 'contact-sheet.jpg'), 70)
print('wrote', sorted(os.listdir(OUT)))
