# Step 2 of 2: lays the photographs from shoot.cjs out in one fixed grid and order per edition.
import json, os, sys
from PIL import Image
RAW = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../studio/media/collective"); TILE = 600; WALL = (243, 236, 224)
sheets = {}
for d in json.load(open(f"{RAW}/list.json")): sheets.setdefault(d["sheet"], []).append(d)
for name, designs in sheets.items():
    n = designs[0]["grid"]; sheet = Image.new("RGB", (n * TILE, n * TILE), WALL)
    for d in designs:
        tile = Image.open(f"{RAW}/{d['id']}.png").convert("RGB").resize((TILE, TILE), Image.LANCZOS)
        sheet.paste(tile, (d["image"] % n * TILE, d["image"] // n * TILE))
    sheet.save(f"{OUT}/{name}-fitted.webp", quality=82, method=6); print(name, len(designs), "of", n * n, os.path.getsize(f"{OUT}/{name}-fitted.webp") // 1024, "KB")
