#!/usr/bin/env python3
"""Compose the capsule proof sheets (C2C rewrites these into the check sheet; data keys follow capsule.js K1) from scripts/render-capsule-proofs.cjs output.

    python3 -I scripts/capsule-contact-sheet.py <raw dir> <out dir> [<studio dir>]

Writes, on warm ivory, JPEG quality about 70, at most 2400 px wide:
  contact-sheet.jpg      the proof outfits side by side (full length), each with a plain caption; the P6
                         garment grid (each cell with its piece icons); the reversal pairs (both faces
                         from the front)
  p6-garment-grid.jpg    the 27 garments: lowers across the top (waist down), tops down the side (waist
                         up), the nine flat pieces in the corner, each inner cell's pieces as icons
  <outfit>.jpg           each proof outfit front, three-quarter and back, with its chips (< 250 KB)
  details.jpg            the detail crops (P1 shoulder, P2 back slit and seam, P3 zip, P5 waist lap)
  pieces.jpg             the nine pieces alone, both faces from the front (self-lined, no cord)
  figure-check.jpg       the build (display vs fuller medium)
The capsule data (names, faces, worn pieces) is read from studio/js/capsule.js with node.
"""
import json
import os
import re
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
# (round 3) full-length looks are framed down to just below the feet: the ankle hem can be judged
# and no foot pokes into the bottom edge (the frame keeps a strip of floor under the pumps)
KEEP_H = 1.0
# the grid's header cells are cropped to the worn half: a top worn alone from the head to just below
# its hem, a lower worn alone from just above its waistband to the floor (fractions of the render)
TOP_HALF = (0.03, 0.455)
LOW_HALF = (0.40, 1.0)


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
          "console.log(JSON.stringify({outfits: C.CHECK_OUTFITS.map((o) => ({...o, proof: o.id})), pieces: C.CAPSULE_PIECES,"
          " tops: C.GRID_TOPS, lowers: C.GRID_LOWERS, one: Object.fromEntries(C.GRID_TOPS.map((t, ti) => [t.name, C.GRID_LOWERS.map((_, li) => C.gridName(ti, li))])),"
          " fuller: C.CAPSULE_FULLER, figure: C.CAPSULE_FIGURE}));")
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], text=True))


CAP = capsule()
PIECE = {p['uid']: p for p in CAP['pieces']}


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
    bg = raw('piece-stage-0')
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


def chips_row(wear, width, h=64, label_px=19):
    """A row of piece chips with each piece's short name and the face shown."""
    gap = 10
    n = len(wear)
    cw = min(h + 30, (width - gap * (n - 1)) // n)
    if cw < 72:
        label_px = 17
    f = font(label_px, 'medium')
    row = Image.new('RGB', (width, h + label_px * 2 + 14), IVORY)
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
            d.text((x + (cw - tw) / 2, card.height + 4 + i * (label_px + 3)), t, font=f, fill=TEXT2 if i else INK)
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
    text_block(d, (pad, y + 44), o['note'] + '.  Pieces: ' + pieces_line(o) + '.', font(21), 880, TEXT2)
    ch = outfit_chips(o, 600, 70)
    sheet.paste(ch, (W - pad - ch.width, y + 6))
    save_jpeg(sheet, os.path.join(OUT, f"{o['id']}.jpg"), 70, 250_000)

# ---- P6 garment grid ----
def half(im, frac):
    """The worn half of a header cell, cut to the cell's own aspect (centred), so it fills the cell."""
    y0, y1 = round(im.height * frac[0]), round(im.height * frac[1])
    h = y1 - y0
    w = round(h * im.width / im.height)
    x0 = (im.width - w) // 2
    return im.crop((x0, y0, x0 + w, y1))


def icon(uid, face, h):
    """A tiny piece icon (its flat cut-out), h px high."""
    base = 'n-waistcoat' if uid in ('n-tank', 'n-waistcoat-satin') else uid
    a = cutout(base, face)
    if uid == 'n-sleeves':
        a = a.crop((a.width // 2, 0, a.width, a.height))
        a = a.crop(a.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
    k = h / a.height
    return a.resize((max(1, round(a.width * k)), h), Image.LANCZOS)


def formula(d, sheet, wear, cx, y, h=40, gap=6):
    """The cell's pieces as icons with + between, centred on cx."""
    ics = [icon(w['uid'], w['face'], h) for w in wear]
    f = font(20, 'medium')
    pw = d.textlength('+', font=f)
    total = sum(i.width for i in ics) + (len(ics) - 1) * (pw + 2 * gap)
    x = cx - total / 2
    for k, ic in enumerate(ics):
        sheet.paste(ic, (round(x), y + h - ic.height), ic)
        x += ic.width
        if k < len(ics) - 1:
            d.text((x + gap, y + h / 2 - 13), '+', font=f, fill=TEXT2)
            x += pw + 2 * gap


def nine_strip(cw, ch):
    """The corner cell: the nine pieces themselves, flat, in their three systems."""
    cell = Image.new('RGB', (cw, ch), (236, 229, 217))
    d = ImageDraw.Draw(cell)
    f1, f2 = font(30, 'semibold'), font(19, 'medium')
    d.text((14, 12), '9 pieces', font=f1, fill=INK)
    rows = [['n-tee', 'n-sleeves', 'n-waistcoat'], ['n-mini', 'n-knee', 'n-midi'], ['n-shorts', 'n-bermuda', 'n-trouser']]
    faces = {'n-tee': 'side2', 'n-sleeves': 'side2', 'n-waistcoat': 'side1'}
    top = 56
    rh = (ch - top - 46) // 3
    for r, uids in enumerate(rows):
        ics = [icon(u, faces.get(u, 'side1'), rh - 10) for u in uids]
        k = min(1, (cw - 28 - 2 * 10) / sum(i.width for i in ics))
        if k < 1:
            ics = [i.resize((max(1, round(i.width * k)), max(1, round(i.height * k))), Image.LANCZOS) for i in ics]
        total = sum(i.width for i in ics) + 2 * 10
        x = (cw - total) / 2
        for ic in ics:
            cell.paste(ic, (round(x), top + r * rh + (rh - ic.height) // 2), ic)
            x += ic.width + 10
    t = 'make 27 garments'
    tw = d.textlength(t, font=f2)
    d.text(((cw - tw) / 2, ch - 34), t, font=f2, fill=INK)
    return cell


def cell_wear(t, l):
    """The pieces and faces a grid cell shows (capsule.js gridWear, as rendered)."""
    tops, lowers = CAP['tops'], CAP['lowers']
    out = []
    if t is not None:
        for uid in tops[t]['pieces']:
            out.append({'uid': uid, 'face': tops[t]['oneFace'] if l is not None else tops[t]['face']})
    if l is not None:
        for uid in lowers[l]['pieces']:
            out.append({'uid': uid, 'face': tops[t]['lowerFace'] if t is not None else lowers[l]['face']})
    return out


def grid_sheet(width=2400, title=True, cap_px=22):
    tops, lowers = CAP['tops'], CAP['lowers']
    cols, rows = len(lowers) + 1, len(tops) + 1
    pad = 28 if title else 0
    head = 120 if title else 0
    cw = (width - pad * 2 - 10 * (cols - 1)) // cols
    probe = figure_crop(raw('grid-x-0'))
    ch = round(probe.height * cw / probe.width)
    icon_h = max(30, round(cw * 0.17))
    lab_h = cap_px * 2 + 14 + icon_h + 12
    H = pad + head + rows * (ch + lab_h) + (rows - 1) * 12 + pad
    sheet = Image.new('RGB', (width, H), IVORY)
    d = ImageDraw.Draw(sheet)
    if title:
        d.text((pad, pad), 'P6  The garment grid: 9 pieces, 27 garments', font=font(40, 'semibold'), fill=INK)
        d.text((pad, pad + 54), 'Lowers worn alone across the top, tops worn alone down the side. Each inner cell is that top and that lower zipped and snapped into one garment, in one colour; the pieces it uses are under it.', font=font(22), fill=TEXT2)
    y0 = pad + head
    for r in range(rows):
        for c in range(cols):
            x = pad + c * (cw + 10)
            y = y0 + r * (ch + lab_h + 12)
            if r == 0 and c == 0:
                sheet.paste(nine_strip(cw, ch), (x, y))
                continue
            t = r - 1 if r else None
            l = c - 1 if c else None
            name = f"grid-{'x' if t is None else t}-{'x' if l is None else l}"
            im = figure_crop(raw(name))
            if t is None:
                im = half(im, LOW_HALF)
            elif l is None:
                im = half(im, TOP_HALF)
            im = im.resize((cw, ch), Image.LANCZOS)
            sheet.paste(im, (x, y))
            if r == 0 or c == 0:
                d.rectangle((x, y, x + cw - 1, y + ch - 1), outline=(190, 180, 166), width=2)
            if t is None:
                label = lowers[l]['name']
            elif l is None:
                label = tops[t]['name']
            else:
                label = CAP['one'][tops[t]['name']][l]
            f = font(cap_px, 'semibold' if (r == 0 or c == 0) else 'medium')
            lines = wrap(d, label, f, cw - 4)[:2]
            for i, ln in enumerate(lines):
                tw = d.textlength(ln, font=f)
                d.text((x + (cw - tw) / 2, y + ch + 6 + i * (cap_px + 4)), ln, font=f, fill=INK)
            formula(d, sheet, cell_wear(t, l), x + cw / 2, y + ch + 10 + 2 * (cap_px + 4), icon_h)
    return sheet


grid = grid_sheet()
save_jpeg(grid, os.path.join(OUT, 'p6-garment-grid.jpg'), 70)

# ---- details ----
DETAILS = [('detail-p1-shoulder', 'P1 shoulder (open issue)', 'The crew top\'s cap sits close to the shoulder, but the display form\'s arm root still lifts its crown into a slight squared corner. Not yet flush: the fix is in the form, not the cloth.'),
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
         'n-sleeves': 'a pair (one shown); zips onto the crew top\'s cap', 'n-mini': 'gives the skirt-length zip at its hem',
         'n-knee': 'zips onto the mini\'s hem', 'n-midi': 'zips onto the mini\'s hem', 'n-shorts': 'gives the leg zips (6 cm below the crotch; drawn alone with a 10 cm inseam so the legs read)',
         'n-bermuda': 'zip onto the shorts\' leg openings', 'n-trouser': 'zip onto the shorts\' leg openings'}
# one scale for every piece: px per render px
SCALE = 1.35
cell_w, cell_h = 700, 520
pad = 30
W = pad * 2 + 200 + cell_w * 3
H = pad + 130 + len(GROUPS) * (cell_h + 20) + 20
sheet = Image.new('RGB', (W, H), IVORY)
d = ImageDraw.Draw(sheet)
d.text((pad, pad), 'The nine pieces', font=font(42, 'semibold'), fill=INK)
d.text((pad, pad + 58), 'Each piece on its own, at one scale, from the front: side 1, then the same piece turned inside out to side 2. Self-lined: no other face shows at a hem.', font=font(22), fill=TEXT2)
for gi, (gname, uids) in enumerate(GROUPS):
    y = pad + 130 + gi * (cell_h + 20)
    d.line((pad, y - 8, W - pad, y - 8), fill=RULE, width=2)
    d.text((pad, y + cell_h / 2 - 40), gname, font=font(26, 'semibold'), fill=INK)
    for ci, uid in enumerate(uids):
        x = pad + 200 + ci * cell_w
        a, b = cutout(uid, 'side1'), cutout(uid, 'side2')
        if uid == 'n-sleeves':
            # one sleeve of the pair (the pair spans the whole figure): the wearer's left from the front, the same sleeve from the back
            a, b = a.crop((a.width // 2, 0, a.width, a.height)), b.crop((b.width // 2, 0, b.width, b.height))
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
        d.text((x, base + 50), f'Side 1 {s1}  /  turned: side 2 {s2}', font=font(20, 'medium'), fill=TEXT2)
        d.text((x, base + 78), JOINS[uid], font=font(19), fill=TEXT2)
save_jpeg(sheet, os.path.join(OUT, 'pieces.jpg'), 70, 600_000)

# ---- figure check ----
pairs = [('build-display', f"Display figure: 175 cm, 87 / 65 / 93, upper arm {CAP['figure']['upperArm']}"),
         ('build-fuller', f"Fuller medium build: {CAP['fuller']['bust']} / {CAP['fuller']['waist']} / {CAP['fuller']['hip']}, upper arm {CAP['fuller']['upperArm']}")]
fw = 560
ims = [fit_w(figure_crop(raw(n)), fw) for n, _ in pairs]
pad = 28
W = pad * 2 + fw * 2 + 24
H = pad + 120 + ims[0].height + 110
sheet = Image.new('RGB', (W, H), IVORY)
d = ImageDraw.Draw(sheet)
d.text((pad, pad), 'Figure check: build', font=font(36, 'semibold'), fill=INK)
text_block(d, (pad, pad + 50), 'Mannequin tone: warm mid clay #7E6A5E (decided). The build is the founder\'s call: the two are close (the fuller build is about 2 cm wider round the hip).', font(20), W - pad * 2, TEXT2)
for i, ((n, t), im) in enumerate(zip(pairs, ims)):
    x = pad + i * (fw + 24)
    sheet.paste(im, (x, pad + 120))
    text_block(d, (x, pad + 120 + im.height + 12), t, font(20, 'medium'), fw, TEXT2)
save_jpeg(sheet, os.path.join(OUT, 'figure-check.jpg'), 70, 400_000)

# ---- contact sheet ----
W = 2400
pad = 32
n = len(OUTFITS)
gap = 16
cw = (W - pad * 2 - gap * (n - 1)) // n
fronts = [fit_w(figure_crop(raw(f"{o['id']}-front")), cw) for o in OUTFITS]
fh = fronts[0].height
capt_h = 160
GRID_W = 1660
grid_small = grid_sheet(GRID_W, title=False, cap_px=21)
rev_w = W - pad * 2 - GRID_W - 44
H = pad + 150 + fh + capt_h + 40 + 84 + grid_small.height + 110
sheet = Image.new('RGB', (W, H), IVORY)
d = ImageDraw.Draw(sheet)
d.text((pad, pad), 'SZUGAR Nine   9 pieces. 27 garments.', font=font(52, 'semibold'), fill=INK)
d.text((pad, pad + 72), 'Nine reversible everyday pieces in fine wool crepe that zip and snap together. Ink, Pearl and Camel; Oxblood only inside the waistcoat. Proof revision 3: front views, made to measure, studio stage.', font=font(24), fill=TEXT2)
y = pad + 150
for i, (o, im) in enumerate(zip(OUTFITS, fronts)):
    x = pad + i * (cw + gap)
    sheet.paste(im, (x, y))
    yy = y + fh + 12
    yy = text_block(d, (x, yy), f"{o['proof']}  {o['name']}", font(24, 'semibold'), cw - 4, INK, gap=3)
    text_block(d, (x, yy + 6), re.sub(r' \([^)]*\)$', '', o['note']) + '.', font(20), cw - 4, TEXT2, gap=3)
y2 = y + fh + capt_h + 40
d.line((pad, y2 - 14, W - pad, y2 - 14), fill=RULE, width=2)
d.text((pad, y2), 'P6  The garment grid: few pieces, many garments', font=font(32, 'semibold'), fill=INK)
d.text((pad, y2 + 42), 'Lowers alone across the top, tops alone down the side; each inner cell is one top + one lower in one colour, its pieces under it.', font=font(21), fill=TEXT2)
sheet.paste(grid_small, (pad, y2 + 84))
# reversal pairs: the same piece on both faces, both from the front
rx = pad + GRID_W + 44
d.text((rx, y2), 'Turn it inside out', font=font(32, 'semibold'), fill=INK)
d.text((rx, y2 + 42), 'The same piece, both faces, from the front.', font=font(21), fill=TEXT2)
ry = y2 + 100
pair_h = 270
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
    d.text((round(cx + rev_w / 4 - 22), ry + pair_h / 2 - 20), '<>', font=font(28, 'medium'), fill=TEXT2)
    d.text((rx, ry + pair_h + 10), f"{p['name']}: side 1 {s1} / side 2 {s2}", font=font(22, 'medium'), fill=INK)
    ry += pair_h + 60
fy = H - 84
d.line((pad, fy - 16, W - pad, fy - 16), fill=RULE, width=2)
text_block(d, (pad, fy), 'Mannequin: warm mid clay #7E6A5E. Figure 175 cm, 87 / 65 / 93, upper arm 30; a fuller build is on figure-check.jpg. Renders are self-lined: the other face shows only when a piece is turned. Back and three-quarter views: the singles; close crops: details.jpg; every piece: pieces.jpg.', font(21), W - pad * 2, TEXT2)
save_jpeg(sheet, os.path.join(OUT, 'contact-sheet.jpg'), 70)
print('wrote', sorted(os.listdir(OUT)))
