# Step 2 of 2: crops the photographs from shoot.cjs and lays them out in one fixed grid and order per edition.
import json, os, sys
from PIL import Image
RAW = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../studio/media/collective"); TILE = 480

def box(d):
    if d["kind"] == "bodice": return (170, 205, 550, 585)
    if d["kind"] == "sleeve": return (30, 190, 690, 850)
    if not d["length"]: return (150, 440, 570, 860)
    return (110, 440, 610, 940) if d["length"] == "knee" else (20, 440, 700, 1120)

sheets = {}
for d in json.load(open(f"{RAW}/list.json")): sheets.setdefault(d["sheet"], []).append(d)
for name, designs in sheets.items():
    n = designs[0]["grid"]; sheet = Image.new("RGB", (n * TILE, n * TILE), (185, 178, 167))
    for d in designs:
        tile = Image.open(f"{RAW}/{d['id']}.png").convert("RGB").crop(tuple(2 * v for v in box(d))).resize((TILE, TILE), Image.LANCZOS)
        sheet.paste(tile, (d["image"] % n * TILE, d["image"] // n * TILE))
    sheet.save(f"{OUT}/{name}-fitted.webp", quality=80, method=6); print(name, len(designs), "of", n * n)
