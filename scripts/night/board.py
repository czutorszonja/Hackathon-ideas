# Comparison boards for the morning report: python3 -I board.py <repo> <names.json> <out folder>   (AI picture | our garment, from the two marketplace sheets)
import json, sys
from PIL import Image, ImageDraw, ImageFont
repo, names, out = sys.argv[1:4]; M = repo + "/studio/media/collective/"; L = {x["id"]: x for x in json.load(open(names))}; sh = {}
def tile(i, fit, s):
    x = L[i]; f = x["sheet"] + ("-fitted" if fit else "") + ".webp"
    if f not in sh: sh[f] = Image.open(M + f).convert("RGB")
    im = sh[f]; w = im.width / x["grid"]; c, r = x["image"] % x["grid"], x["image"] // x["grid"]
    return im.crop((int(c * w), int(r * w), int((c + 1) * w), int((r + 1) * w))).resize((s, s), Image.LANCZOS)
F = lambda n: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", n)
def board(ids, cols, s, name):
    rows = -(-len(ids) // cols); o = Image.new("RGB", (cols * (2 * s + 22) + 22, rows * (s + 40) + 60), "#fbf4e6"); d = ImageDraw.Draw(o); d.text((22, 16), "Left: the AI picture.   Right: the garment on our figure.", fill="#231816", font=F(20))
    for k, i in enumerate(ids):
        x = 22 + (k % cols) * (2 * s + 22); y = 56 + (k // cols) * (s + 40); o.paste(tile(i, 0, s), (x, y)); o.paste(tile(i, 1, s), (x + s, y)); d.text((x, y + s + 6), L[i]["name"], fill="#231816", font=F(15))
    o.save(f"{out}/{name}", quality=86)
board("overture clover vow meadow aisle gilt heirloom amarena sunspoke riot checkmate buoy boro jukebox hibiscus daisy".split(), 4, 240, "compare-16.jpg")
a = list(L); board(a[:30], 6, 150, "compare-all-1.jpg"); board(a[30:], 6, 150, "compare-all-2.jpg")
