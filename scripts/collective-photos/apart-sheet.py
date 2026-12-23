# Step 2 for studio/media/collective/apart.webp: one fixed 5x4 grid of the unzipped photographs, in catalogue order.
import json, os, sys
from PIL import Image
RAW = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../studio/media/collective"); TILE = 480

def box(length):
    if length in ("knee", "cropped"): return (180, 880, 1260, 1960)
    if length == "midi": return (100, 880, 1340, 2120)
    return (5, 900, 1435, 2330)

designs = json.load(open(f"{RAW}/list.json"))
sheet = Image.new("RGB", (5 * TILE, 4 * TILE), (185, 178, 167))
for i, d in enumerate(designs):
    tile = Image.open(f"{RAW}/{d['id']}.png").convert("RGB").crop(box(d["length"])).resize((TILE, TILE), Image.LANCZOS)
    sheet.paste(tile, (i % 5 * TILE, i // 5 * TILE))
sheet.save(f"{OUT}/apart.webp", quality=80, method=6); print(len(designs), "unzipped tiles")
