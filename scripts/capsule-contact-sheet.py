#!/usr/bin/env python3
"""Compose the SZUGAR Nine proof sheets from scripts/render-capsule-proofs.cjs output.

    python3 -I scripts/capsule-contact-sheet.py <raw dir> <out dir>

Writes <out>/<outfit>.jpg singles (each under 250 KB), <out>/pieces.jpg (the nine pieces laid out),
<out>/tone-check.jpg and <out>/contact-sheet.jpg (all proof outfits side by side, a plain caption
under each, on warm ivory; JPEG quality 70, at most 2400 px wide).
"""
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

RAW, OUT = sys.argv[1], sys.argv[2]
IVORY = (244, 239, 230)
INK = (28, 26, 24)
MUTED = (110, 104, 98)
FONT_DIRS = ['/usr/share/fonts/truetype/dejavu', '/usr/share/fonts/dejavu', '/usr/share/fonts/truetype']


def font(size, bold=False):
    names = ['DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf']
    for d in FONT_DIRS:
        for n in names:
            p = os.path.join(d, n)
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def save_jpeg(im, path, q=70, limit=None):
    while True:
        im.save(path, 'JPEG', quality=q, optimize=True, progressive=True)
        if limit is None or os.path.getsize(path) <= limit or q <= 40:
            return q
        q -= 5


def wrap(draw, text, f, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=f) <= width:
            cur = t
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def tile(img, title, sub, w, title_px, sub_px, pad=14):
    """An image scaled to width w with a plain caption under it, on ivory."""
    im = img.convert('RGB')
    h = round(im.height * w / im.width)
    im = im.resize((w, h), Image.LANCZOS)
    ft, fs = font(title_px, True), font(sub_px)
    d = ImageDraw.Draw(im)
    lines = wrap(d, sub, fs, w - 2 * pad)
    cap_h = pad + title_px + 6 + len(lines) * (sub_px + 5) + pad
    out = Image.new('RGB', (w, h + cap_h), IVORY)
    out.paste(im, (0, 0))
    d = ImageDraw.Draw(out)
    y = h + pad
    d.text((pad, y), title, font=ft, fill=INK)
    y += title_px + 6
    for ln in lines:
        d.text((pad, y), ln, font=fs, fill=MUTED)
        y += sub_px + 5
    return out


def row(tiles, gap, margin, bg=IVORY):
    W = sum(t.width for t in tiles) + gap * (len(tiles) - 1) + 2 * margin
    H = max(t.height for t in tiles) + 2 * margin
    s = Image.new('RGB', (W, H), bg)
    x = margin
    for t in tiles:
        s.paste(t, (x, margin))
        x += t.width + gap
    return s


def header(width, title, sub, margin):
    ft, fs = font(34, True), font(19)
    h = margin + 34 + 12 + 19 + 18
    im = Image.new('RGB', (width, h), IVORY)
    d = ImageDraw.Draw(im)
    d.text((margin, margin), title, font=ft, fill=INK)
    d.text((margin, margin + 46), sub, font=fs, fill=MUTED)
    return im


def stack(parts):
    W = max(p.width for p in parts)
    H = sum(p.height for p in parts)
    s = Image.new('RGB', (W, H), IVORY)
    y = 0
    for p in parts:
        s.paste(p, (0, y))
        y += p.height
    return s


def crop_figure(im, top=0.035, bottom=0.985, side=0.14):
    """Trim the empty stage either side, keep crown to shoes."""
    w, h = im.size
    return im.crop((round(w * side), round(h * top), round(w * (1 - side)), round(h * bottom)))


def swatch_inset(im):
    """P1: Pearl (#E6E3DE) against the ivory option (#EEE7DB), top-left of the frame."""
    im = im.copy()
    d = ImageDraw.Draw(im)
    s = round(im.width * 0.11)
    x, y = round(im.width * 0.05), round(im.height * 0.04)
    f = font(max(14, round(s * 0.2)))
    for i, (hexv, name) in enumerate([('#E6E3DE', 'Pearl'), ('#EEE7DB', 'Ivory')]):
        xx = x + i * (s + 10)
        d.rectangle([xx, y, xx + s, y + s], fill=hexv, outline=(150, 144, 136))
        d.text((xx, y + s + 6), name, font=f, fill=INK)
    return im


def cloth_only(im, stage):
    """The piece cut out of a figure-less render against the empty stage in the same shot. A pixel
    is cloth where it differs from the stage, except where it is the stage evenly darkened (the
    contact shadow on the floor)."""
    from PIL import ImageFilter
    w, h = im.size
    px, sp = im.load(), stage.load()
    mask = Image.new('L', (w, h), 0)
    mp = mask.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            R, G, B = sp[x, y]
            if abs(r - R) + abs(g - G) + abs(b - B) <= 10:
                continue
            k = [r / max(R, 1), g / max(G, 1), b / max(B, 1)]
            if y > 0.88 * h and 0.45 < min(k) and max(k) < 0.98 and max(k) - min(k) < 0.05:
                continue  # an even darkening: shadow
            mp[x, y] = 255
    mask = mask.filter(ImageFilter.MedianFilter(5))
    # fill holes (pale cloth in light close to the stage's own value): whatever the outside cannot reach
    from PIL import ImageDraw as _D
    big = Image.new('L', (w + 2, h + 2), 0)
    big.paste(mask.filter(ImageFilter.MaxFilter(7)), (1, 1))  # sealed: thin gaps closed first
    _D.floodfill(big, (0, 0), 128)
    outside = big.point(lambda v: 255 if v == 128 else 0).filter(ImageFilter.MaxFilter(7))  # back to the true edge
    inside = outside.point(lambda v: 255 - v).crop((1, 1, w + 1, h + 1))
    from PIL import ImageChops
    mask = ImageChops.lighter(mask, inside).filter(ImageFilter.GaussianBlur(0.7))
    box = mask.getbbox() or (0, 0, w, h)
    bg = Image.new('RGB', (w, h), IVORY)
    return Image.composite(im, bg, mask).crop(box)


def main():
    os.makedirs(OUT, exist_ok=True)
    from json import load
    outfits = [
        ('p1-tee-mini', 'P1  Tee + mini', 'Crew top (Pearl) + mini (Ink). The opening look. Inset: Pearl vs ivory.'),
        ('p2-long-sleeve-midi-dress', 'P2  Long-sleeve midi dress', 'Crew top + long sleeves + mini + midi length, all Ink.'),
        ('p3-waistcoat-pencil-dress', "P3  Waistcoat pencil dress", "'Dinner'. Waistcoat + mini + knee length, all Camel."),
        ('p4-oxblood-evening', 'P4  Oxblood evening', 'Waistcoat turned to its Oxblood face + mini + midi length (Ink).'),
        ('p4b-square-tank-evening', 'P4 alt  Square tank', 'Square tank (instead of the waistcoat) in Oxblood + mini + midi (Ink).'),
        ('p5-sleeveless-jumpsuit', 'P5  Sleeveless jumpsuit', 'Waistcoat + shorts + ankle legs, all Camel. Waist lap over the shorts.'),
        ('p5b-long-sleeve-top-trousers', "P5  Long-sleeve top + trousers", "'Flight'. Crew top + sleeves (Pearl), shorts + ankle legs (Ink)."),
    ]
    have = [o for o in outfits if os.path.exists(os.path.join(RAW, o[0] + '.png'))]
    tiles = []
    for oid, title, sub in have:
        im = Image.open(os.path.join(RAW, oid + '.png')).convert('RGB')
        fig = crop_figure(im)
        if oid == 'p1-tee-mini':
            fig = swatch_inset(fig)
        single = tile(fig, title, sub, 800, 26, 18, pad=18)
        q = save_jpeg(single, os.path.join(OUT, oid + '.jpg'), 82, 250 * 1024)
        print(oid + '.jpg', os.path.getsize(os.path.join(OUT, oid + '.jpg')), 'q', q)
        tiles.append(tile(fig, title, sub, 318, 17, 13, pad=10))

    # contact sheet: one row of seven, header above
    margin, gap = 28, 14
    body = row(tiles, gap, margin)
    head = header(body.width, 'SZUGAR Nine: proof outfits',
                  '9 reversible pieces in fine wool crepe. Ink, Pearl, Camel; Oxblood only on the waistcoat reverse. Front view, Studio stage, made to measure.',
                  margin)
    sheet = stack([head, body])
    if sheet.width > 2400:
        sheet = sheet.resize((2400, round(sheet.height * 2400 / sheet.width)), Image.LANCZOS)
    save_jpeg(sheet, os.path.join(OUT, 'contact-sheet.jpg'), 70)
    print('contact-sheet.jpg', sheet.size, os.path.getsize(os.path.join(OUT, 'contact-sheet.jpg')))

    # pieces: the nine pieces alone, without the form, each trimmed to the cloth, all at one scale,
    # in three rows (tops, skirt system, trouser system)
    groups = [
        ('Tops', [('n-tee', 'Crew top', 'Pearl / Ink'), ('n-waistcoat', 'Waistcoat', 'Camel / Oxblood'), ('n-sleeves', 'Long sleeves', 'Pearl / Ink (zip onto the crew top)')]),
        ('Skirt system', [('n-mini', 'Mini', 'Ink / Camel (the base)'), ('n-knee', 'Knee length', 'Ink / Camel (zips onto the mini)'), ('n-midi', 'Midi length', 'Ink / Camel (zips onto the mini)')]),
        ('Trouser system', [('n-shorts', 'Shorts', 'Ink / Camel (the base)'), ('n-bermuda', 'Knee legs', 'Ink / Camel (zip onto the shorts)'), ('n-trouser', 'Ankle legs', 'Ink / Camel (zip onto the shorts)')]),
    ]
    cut = {}
    stage_p = os.path.join(RAW, 'piece-stage.png')
    stage = Image.open(stage_p).convert('RGB') if os.path.exists(stage_p) else None
    for _, items in groups:
        for uid, _, _ in items:
            p = os.path.join(RAW, 'piece-%s.png' % uid)
            if os.path.exists(p) and stage is not None:
                cut[uid] = cloth_only(Image.open(p).convert('RGB'), stage)
    if cut:
        k = 0.5  # one scale for every piece
        cell_w = 330
        rows_out = []
        for gname, items in groups:
            cells = []
            cell_h = round(max(cut[u].height for u, _, _ in items if u in cut) * k) + 40
            for uid, name, faces in items:
                if uid not in cut:
                    continue
                im = cut[uid]
                im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
                if im.width > cell_w - 30:
                    im = im.resize((cell_w - 30, round(im.height * (cell_w - 30) / im.width)), Image.LANCZOS)
                c = Image.new('RGB', (cell_w, cell_h), IVORY)
                c.paste(im, ((cell_w - im.width) // 2, cell_h - 20 - im.height))
                cells.append(tile(c, name, faces, cell_w, 17, 13, pad=10))
            body = row(cells, 18, 20)
            lab = Image.new('RGB', (210, body.height), IVORY)
            ImageDraw.Draw(lab).text((28, body.height // 2 - 30), gname, font=font(21, True), fill=INK)
            r = Image.new('RGB', (lab.width + body.width, body.height), IVORY)
            r.paste(lab, (0, 0)); r.paste(body, (lab.width, 0))
            rows_out.append(r)
        W = max(r.width for r in rows_out)
        head = header(W, 'The nine pieces', 'Shown on their own, at one scale. Each is reversible: side 1 / side 2. The other face shows inside.', margin)
        strip = stack([head] + rows_out)
        save_jpeg(strip, os.path.join(OUT, 'pieces.jpg'), 72, 400 * 1024)
        print('pieces.jpg', strip.size, os.path.getsize(os.path.join(OUT, 'pieces.jpg')))

    # tone check: clay (chosen) vs stone (CAPSULE #76706A)
    tt = []
    for tone, label in [('clay', 'Warm clay #7E6A5E (used)'), ('stone', 'Warm stone #76706A (CAPSULE)')]:
        for oid, nm in [('p1-tee-mini', 'Tee + mini'), ('p3-waistcoat-pencil-dress', 'Camel dress')]:
            p = os.path.join(RAW, 'tone-%s-%s.png' % (tone, oid))
            if os.path.exists(p):
                tt.append(tile(crop_figure(Image.open(p)), label, nm, 300, 15, 13, pad=9))
    if tt:
        body = row(tt, 12, margin)
        head = header(body.width, 'Figure tone check', 'Same figure (175 cm, 87/65/93), two mannequin tones.', margin)
        t = stack([head, body])
        save_jpeg(t, os.path.join(OUT, 'tone-check.jpg'), 72, 300 * 1024)
        print('tone-check.jpg', t.size, os.path.getsize(os.path.join(OUT, 'tone-check.jpg')))


main()
