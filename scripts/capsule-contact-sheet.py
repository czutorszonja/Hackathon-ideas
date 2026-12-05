#!/usr/bin/env python3
"""Compose the capsule check sheet (BUILD-CAPSULE.md, package C2C) from render-capsule-proofs.cjs output.

    python3 -I scripts/capsule-contact-sheet.py [<check dir>] [<studio dir>]

<check dir> (default scratch/hero/capsule/check, git-ignored) holds raw/*.png and raw/check.json from
scripts/render-capsule-proofs.cjs. Writes, JPEG quality 75 on warm ivory:
  index.html        the check sheet: the 12 flats, the six looks (front, three-quarter, side, back),
                    the 6 x 8 grid of the 47 garments, Pieces apart, the swap mid-move, the waist tabs
                    on buttons 1-3, the side lacing open and closed, method A's other test outfits,
                    and the figure check, each with a plain caption
  img/*.jpg         every picture the page shows
  grid.jpg          the 47 garments in one picture (lowers across, tops down, one-colour cells inside)
  flats.jpg         the twelve pieces, both faces, cut out on ivory
Names, faces and colours come from studio/js/capsule.js (read with node), so the sheet says what the
Studio says. No reference photo is read.
"""
import html
import json
import os
import subprocess
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
CHECK = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'scratch', 'hero', 'capsule', 'check'))
STUDIO = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'studio'))
RAW = os.path.join(CHECK, 'raw')
IMG = os.path.join(CHECK, 'img')
IVORY = (244, 239, 230)
INK = (30, 28, 26)
TEXT2 = (85, 82, 78)
RULE = (214, 206, 194)
Q = 75
COLOUR = {'pearl': 'Pearl', 'black': 'Ink', 'caramel': 'Camel', 'oxblood': 'Oxblood'}
HEX = {'pearl': '#E6E3DE', 'black': '#16181C', 'caramel': '#A47B52', 'oxblood': '#581213'}
# the grid's header cells: a top alone from the head to just below its hem, a lower alone from just
# above its waistband to the floor (fractions of the render height)
TOP_HALF = (0.03, 0.47)
LOW_HALF = (0.33, 1.0)


def font(size, weight='regular'):
    f = {'regular': 'Inter-Regular.otf', 'medium': 'Inter-Medium.otf', 'semibold': 'Inter-SemiBold.otf'}[weight]
    for d in ['/usr/share/fonts/opentype/inter']:
        p = os.path.join(d, f)
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    p = '/usr/share/fonts/truetype/dejavu/' + ('DejaVuSans-Bold.ttf' if weight != 'regular' else 'DejaVuSans.ttf')
    return ImageFont.truetype(p, size) if os.path.exists(p) else ImageFont.load_default()


def capsule():
    js = ("import * as C from " + json.dumps('file://' + os.path.join(STUDIO, 'js', 'capsule.js')) + ";"
          "const col = Object.fromEntries(C.CAPSULE_PIECES.map((p) => [p.uid, { side1: C.faceColour(p.uid, 'side1'), side2: C.faceColour(p.uid, 'side2') }]));"
          "console.log(JSON.stringify({ pieces: C.CAPSULE_PIECES.map((p) => ({ uid: p.uid, name: p.name, chip: p.chip, kind: p.kind })), col,"
          " tops: C.GRID_TOPS.map((t) => t.name), lowers: C.GRID_LOWERS.map((l) => l.name), headline: C.HEADLINE || '12 pieces. 47 garments.' }));")
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], text=True))


CAP = capsule()
PIECE = {p['uid']: p for p in CAP['pieces']}
REPORT = json.load(open(os.path.join(RAW, 'check.json')))
SHOT = set(REPORT.get('shots', []))


def has(name):
    return name in SHOT and os.path.exists(os.path.join(RAW, name + '.png'))


def raw(name):
    return Image.open(os.path.join(RAW, name + '.png')).convert('RGB')


def fit_w(im, w):
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def fit_h(im, h):
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def save(im, name, w=None):
    os.makedirs(IMG, exist_ok=True)
    if w and im.width > w:
        im = fit_w(im, w)
    p = os.path.join(IMG, name + '.jpg')
    im.save(p, 'JPEG', quality=Q, optimize=True, progressive=True)
    return 'img/' + name + '.jpg'


def wear_words(wear):
    return ' · '.join(f"{PIECE[w['uid']]['name']} ({COLOUR[CAP['col'][w['uid']][w['face']]]})" for w in wear)


# ---------- flats: each piece cut out of its render against the empty (teal) stage ----------
def cutout(uid, face):
    im = raw(f'flat-{uid}-{face}')
    bg = raw('flat-stage')
    d = ImageChops.difference(im, bg).convert('L')
    if PIECE[uid]['kind'] == 'sleeve':
        # one sleeve of the pair (the wearer's right, on the left of the picture): the flat is one piece
        d.paste(0, (im.width // 2, 0, im.width, im.height))
    mask = d.point(lambda v: 0 if v < 10 else min(255, (v - 10) * 10)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    box = mask.point(lambda v: 255 if v > 40 else 0).getbbox()
    rgba = im.convert('RGB')
    # (CFA) despill the soft edge (the teal stage's cyan excess over red, past 8, out of g and b)
    edge = mask.point(lambda t: 255 if t < 250 else 0).filter(ImageFilter.MaxFilter(7))
    r, g, b = rgba.split()
    R, G, B, E = list(r.getdata()), list(g.getdata()), list(b.getdata()), list(edge.getdata())
    for i, e in enumerate(E):
        if e:
            x = min(G[i], B[i]) - R[i] - 8
            if x > 0:
                G[i] -= x
                B[i] -= x
    g.putdata(G)
    b.putdata(B)
    rgba = Image.merge('RGB', (r, g, b))
    rgba.putalpha(mask)
    return rgba.crop(box) if box else rgba, box


def flats():
    if not has('flat-stage'):
        return None, []
    cells = []
    # one scale for every piece (render px), so the sleeves read smaller than the tops
    S = 0.9
    for p in CAP['pieces']:
        pair = []
        for face in ['side1', 'side2']:
            if not has(f'flat-{p["uid"]}-{face}'):
                continue
            im, _ = cutout(p['uid'], face)
            pair.append((face, im.resize((max(1, round(im.width * S)), max(1, round(im.height * S))), Image.LANCZOS)))
        cells.append((p, pair))
    cw, ch = 420, 300
    cols = 4
    rows = (len(cells) + cols - 1) // cols
    pad = 40
    sheet = Image.new('RGB', (pad * 2 + cw * cols, pad + 60 + rows * (ch + 70)), IVORY)
    d = ImageDraw.Draw(sheet)
    d.text((pad, pad - 8), 'The twelve pieces, each face (one scale)', font=font(30, 'semibold'), fill=INK)
    out = []
    for i, (p, pair) in enumerate(cells):
        x0 = pad + (i % cols) * cw
        y0 = pad + 60 + (i // cols) * (ch + 70)
        gap = 12
        tw = sum(im.width for _, im in pair) + gap * (len(pair) - 1)
        scale = min(1.0, (cw - 20) / max(1, tw), (ch - 10) / max(1, max(im.height for _, im in pair)))
        x = x0 + (cw - tw * scale) / 2
        for face, im in pair:
            im2 = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS) if scale < 1 else im
            sheet.paste(im2, (round(x), round(y0 + (ch - im2.height) / 2)), im2)
            x += im2.width + gap * scale
        cols_txt = ' / '.join(COLOUR[CAP['col'][p['uid']][f]] for f, _ in pair)
        d.text((x0 + 10, y0 + ch + 4), p['name'], font=font(22, 'semibold'), fill=INK)
        d.text((x0 + 10, y0 + ch + 34), f"{p['chip']} · {cols_txt}", font=font(18), fill=TEXT2)
        # each piece's own picture for the page
        card = Image.new('RGB', (cw * 2, ch * 2), IVORY)
        cx = 20
        for face, im in pair:
            big, _ = cutout(p['uid'], face)
            big = fit_h(big, min(ch * 2 - 40, round(big.height * 0.9)))
            if big.width > cw - 30:
                big = fit_w(big, cw - 30)
            card.paste(big, (cx + (cw - 20 - big.width) // 2, (ch * 2 - big.height) // 2), big)
            cx += cw - 10
        out.append({'src': save(card, f'flat-{p["uid"]}', 600), 'cap': f"{p['name']}: {cols_txt}", 'sub': p['chip']})
    return sheet, out


# ---------- the grid: 6 rows x 8 columns, the corner holds the headline ----------
def grid():
    cells = {(c['t'], c['l']): c for c in REPORT.get('grid', [])}
    if not cells:
        return None
    nt, nl = len(CAP['tops']), len(CAP['lowers'])
    cw, ch = 210, 330
    pad, capH = 36, 44
    W = pad * 2 + cw * (nl + 1)
    H = pad + 70 + (nt + 1) * (ch + capH) + 20
    sheet = Image.new('RGB', (W, H), IVORY)
    d = ImageDraw.Draw(sheet)
    d.text((pad, pad - 6), f"{CAP['headline']}  Lowers across, tops down; inside, each one-colour garment.", font=font(28, 'semibold'), fill=INK)
    f_cap = font(16)
    for r in range(nt + 1):
        for c in range(nl + 1):
            x = pad + c * cw
            y = pad + 70 + r * (ch + capH)
            if r == 0 and c == 0:
                d.rectangle([x + 8, y + 8, x + cw - 8, y + ch - 8], outline=RULE, width=2)
                d.text((x + 24, y + ch / 2 - 60), '12 pieces', font=font(26, 'semibold'), fill=INK)
                d.text((x + 24, y + ch / 2 - 22), f'{nt} tops', font=font(20), fill=TEXT2)
                d.text((x + 24, y + ch / 2 + 6), f'{nl} lowers', font=font(20), fill=TEXT2)
                d.text((x + 24, y + ch / 2 + 34), f'{nt} x {nl} together', font=font(20), fill=TEXT2)
                continue
            t = None if r == 0 else r - 1
            l = None if c == 0 else c - 1
            name = f"grid-{'x' if t is None else t}-{'x' if l is None else l}"
            if not has(name):
                continue
            im = raw(name)
            if l is None:      # a top alone: the upper half
                im = im.crop((0, round(im.height * TOP_HALF[0]), im.width, round(im.height * TOP_HALF[1])))
            elif t is None:    # a lower alone: the lower half
                im = im.crop((0, round(im.height * LOW_HALF[0]), im.width, round(im.height * LOW_HALF[1])))
            im = fit_h(im, ch - 8) if im.width / im.height < cw / ch else fit_w(im, cw - 8)
            sheet.paste(im, (x + (cw - im.width) // 2, y + (ch - im.height) // 2))
            label = cells.get((t, l), {}).get('label') or cells.get((t, l), {}).get('name') or ''
            ty = y + ch + 4
            for line in wrap(d, label, f_cap, cw - 10)[:2]:
                d.text((x + 6, ty), line, font=f_cap, fill=INK if (t is None or l is None) else TEXT2)
                ty += 19
    return sheet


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


def strip(names, h=900, gap=0):
    ims = [raw(n) for n in names if has(n)]
    if not ims:
        return None
    ims = [fit_h(im, h) for im in ims]
    W = sum(im.width for im in ims) + gap * (len(ims) - 1)
    out = Image.new('RGB', (W, h), IVORY)
    x = 0
    for im in ims:
        out.paste(im, (x, 0))
        x += im.width + gap
    return out


# ---------- the page ----------
def main():
    os.makedirs(IMG, exist_ok=True)
    sec = []

    def section(title, intro, figs, cls='row'):
        if not figs:
            return
        body = ''.join(
            f'<figure><img src="{html.escape(f["src"])}" alt="{html.escape(f["cap"])}" loading="lazy">'
            f'<figcaption><b>{html.escape(f["cap"])}</b>{("<br>" + html.escape(f["sub"])) if f.get("sub") else ""}</figcaption></figure>'
            for f in figs)
        sec.append(f'<section><h2>{html.escape(title)}</h2><p class="intro">{html.escape(intro)}</p><div class="{cls}">{body}</div></section>')

    # 1 flats
    sheet, flat_figs = flats()
    section('The twelve pieces', 'Each piece alone, both faces from the front, cut out of its own render (self-lined: the inside is drawn in the face that is out).', flat_figs, 'grid4')

    # 2 the six looks, four angles each
    looks = []
    for o in REPORT.get('looks', []):
        names = [f'look-{o["id"]}-{a}' for a in ['front', 'three', 'side', 'back']]
        s = strip(names, 900)
        if s:
            looks.append({'src': save(s, f'look-{o["id"]}', 2000), 'cap': o['name'], 'sub': wear_words(o['wear'])})
    section('The six collection looks', 'capsule.js CAPSULE_LOOKS, front, three-quarter, side and back (method A framing). Together they use all twelve pieces; the Oxblood face shows once, inside the evening look.', looks, 'wide')

    # 3 the grid
    g = grid()
    if g:
        g.save(os.path.join(CHECK, 'grid.jpg'), 'JPEG', quality=Q, optimize=True, progressive=True)
        section('47 garments', 'Five tops alone, seven lowers alone, and the 35 one-colour garments where they meet. Every cell is named by the Studio (copy.js lookName).', [{'src': save(g, 'grid', 2400), 'cap': 'The 6 x 8 grid', 'sub': f'{len(CAP["tops"])} tops + {len(CAP["lowers"])} lowers + {len(CAP["tops"]) * len(CAP["lowers"])} together = 47'}], 'wide')

    # 4 pieces apart
    apart = []
    for o in REPORT.get('looks', []):
        s = strip([f'apart-{o["id"]}-front', f'apart-{o["id"]}-three'], 900)
        if s:
            apart.append({'src': save(s, f'apart-{o["id"]}', 1000), 'cap': f'{o["name"]}, pieces apart', 'sub': f'{len(o["wear"])} pieces, each moved out along its join with its zip lit'})
    section('Pieces apart', 'renderShot {apart}: sleeves out along the arm, lengths and legs down, the top up off the waistband.', apart, 'grid3')

    # 5 the swap
    sw = REPORT.get('swap') or {}
    figs = []
    if has('swap-0-before'):
        figs.append({'src': save(raw('swap-0-before'), 'swap-0', 480), 'cap': 'Before', 'sub': 'Slim ankle legs on the shorts'})
    for f in sw.get('frames', []):
        if has(f['name']):
            figs.append({'src': save(raw(f['name']), f['name'], 640), 'cap': f'{f["at"] / 1000:.1f} s', 'sub': 'The live stage, mid-swap' if f['at'] < 1200 else 'The live stage, the move over (clock still held)'})
    if has('swap-9-after'):
        figs.append({'src': save(raw('swap-9-after'), 'swap-9', 480), 'cap': 'After', 'sub': 'Wide legs at the same zip'})
    section('The swap, mid-move', f'The shelf\'s Swap on the live stage: the slim ankle legs slide off, then the wide legs slide on (1.2 s). The moving piece glows while the stage clock is held (the zip highlight). The stage said: "{sw.get("msg", "")}" Label: {sw.get("label", "")}.', figs, 'grid4')

    # 6 waist tabs
    tabs = []
    for t in REPORT.get('tabs', []):
        if not has(t['name']):
            continue
        rep = next((f for f in t.get('fit', []) if f.get('setting') and f['setting'].get('adjuster') == 'waist-tabs'), None)
        btn = f"left tab on button {rep['setting']['leftButton']}, right on {rep['setting']['rightButton']}" if rep else 'no fit report'
        tabs.append({'src': save(raw(t['name']), t['name'], 520), 'cap': f"{wear_words(t['wear'])}: button {t['want']}", 'sub': f"Body change {t['bodyChangeCm']:+d} cm; fit report: {btn}"})
    section('Waist tabs, buttons 1 to 3', 'closeup "waist-left" (seen from 40 degrees so the arm clears the side seam). "Grows with you: each side takes in or lets out 5 cm."', tabs, 'grid3')

    # 7 lacing
    lac = []
    for t in REPORT.get('lacing', []):
        if has(t['name']):
            rep = next((f for f in t.get('fit', []) if f.get('setting') and f['setting'].get('adjuster') == 'side-lacing'), None)
            gap = f"gap {rep['setting'].get('gapWaistCm')} cm at the waist" if rep else ''
            state = 'open' if t['bodyChangeCm'] > 0 else 'closed'
            lac.append({'src': save(raw(t['name']), t['name'], 520), 'cap': f"{PIECE[t['wear'][0]['uid']]['name']}: lacing {state}", 'sub': f"Body change {t['bodyChangeCm']:+d} cm; {gap}"})
    for n in ['lacing-tee-concealed', 'lacing-waistcoat-concealed']:
        if has(n):
            lac.append({'src': save(raw(n), n, 520), 'cap': f"{PIECE['n-tee' if 'tee' in n else 'n-waistcoat']['name']}: concealed", 'sub': 'As in the full shots (luxe display)'})
    section('Side lacing, open and closed', 'renderShot {lacing: true, closeup: "side-lacing"} (seen from 60 degrees: from the side the arm hides it). Concealed in every full shot.', lac, 'grid3')

    # 8 method A's other test outfits
    more = []
    for o in REPORT.get('more', []):
        s = strip([f'more-{o["id"]}-{a}' for a in ['front', 'three', 'side', 'back']], 900)
        if s:
            more.append({'src': save(s, f'more-{o["id"]}', 2000), 'cap': o['name'], 'sub': wear_words(o['wear'])})
    section('Method A test outfits', 'The rest of capsule.js CHECK_OUTFITS, the same four angles (this replaces render-method-a.cjs).', more, 'wide')

    # 9 figure
    fig = [{'src': save(raw(n), n, 480), 'cap': c, 'sub': ''} for n, c in [('figure-display', 'Display figure'), ('figure-fuller', 'A fuller medium build')] if has(n)]
    section('Figure check', 'The opening look on the display figure and on a fuller medium build (made to measure).', fig, 'grid4')

    errs = REPORT.get('errors') or []
    err = f'<p class="bad">Page errors during the render: {html.escape("; ".join(errs))}</p>' if errs else '<p class="ok">No page errors during the render.</p>'
    page = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Capsule check sheet</title>
<style>
:root {{ --bg: #F4EFE6; --ink: #1E1C1A; --text2: #55524E; --rule: #D6CEC2; }}
@media (prefers-color-scheme: dark) {{ :root {{ --bg: #1B1A18; --ink: #EEE8DE; --text2: #B5ADA2; --rule: #3A3631; }} }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: var(--bg); color: var(--ink); font: 15px/1.5 Inter, system-ui, sans-serif; }}
header, section {{ max-width: 1500px; margin: 0 auto; padding: 24px 16px; }}
h1 {{ font-size: 1.8rem; margin: 0 0 4px; }} h2 {{ font-size: 1.25rem; margin: 0 0 4px; border-top: 1px solid var(--rule); padding-top: 18px; }}
.intro {{ color: var(--text2); margin: 0 0 14px; max-width: 70ch; }}
figure {{ margin: 0; }} img {{ width: 100%; height: auto; display: block; border-radius: 4px; background: #CFC9BF; }}
figcaption {{ font-size: .86rem; color: var(--text2); padding: 6px 2px 0; }} figcaption b {{ color: var(--ink); font-weight: 600; }}
.wide {{ display: grid; gap: 22px; }}
.grid3 {{ display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); }}
.grid4 {{ display: grid; gap: 16px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); }}
.ok {{ color: #2F6B3A; }} .bad {{ color: #8A1F1F; }}
</style></head><body>
<header><h1>SZUGAR capsule: check sheet</h1>
<p class="intro">{html.escape(CAP['headline'])} Rendered on the Studio stage from {html.escape(REPORT.get('base', ''))} (studio light, luxe display, Finished material, made to measure, deviceScaleFactor 2). Our own 3D only.</p>{err}</header>
{''.join(sec)}
</body></html>
'''
    with open(os.path.join(CHECK, 'index.html'), 'w') as fh:
        fh.write(page)
    if sheet:
        sheet.save(os.path.join(CHECK, 'flats.jpg'), 'JPEG', quality=Q, optimize=True, progressive=True)
    total = sum(os.path.getsize(os.path.join(IMG, f)) for f in os.listdir(IMG))
    print(f'{CHECK}/index.html: {len(os.listdir(IMG))} images, {total // 1024} KB')


if __name__ == '__main__':
    main()
