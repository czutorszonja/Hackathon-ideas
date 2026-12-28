# Step 2 of 2: lays the photographs from shoot.cjs out in one fixed grid and order per edition (one sheet on the mannequin,
# one on hangers), and writes where the numbers of a two-piece design go (studio/js/piece-marks.js). With photographs of some
# designs only (shoot.cjs ... 0 1 icebreak), those go into the sheets there are, and the numbers stay.
import json, os, sys
from PIL import Image
STUDIO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../studio"); RAW = sys.argv[1]; OUT = f"{STUDIO}/media/collective"; TILE = 600; WALL = (246, 236, 220)
sheets = {}; listed = json.load(open(f"{RAW}/list.json"))
taken = [d for d in listed if os.path.exists(f"{RAW}/{d['id']}-fitted.png")]; some = len(taken) < len(listed); listed = taken
for d in listed: sheets.setdefault(d["sheet"], []).append(d)
for name, designs in sheets.items():
    n = designs[0]["grid"]
    for kind in ("fitted", "hung"):
        sheet = Image.open(f"{OUT}/{name}-{kind}.webp").convert("RGB") if some else Image.new("RGB", (n * TILE, n * TILE), WALL)
        for d in designs:
            tile = Image.open(f"{RAW}/{d['id']}-{kind}.png").convert("RGB").resize((TILE, TILE), Image.LANCZOS)
            sheet.paste(tile, (d["image"] % n * TILE, d["image"] // n * TILE))
        sheet.save(f"{OUT}/{name}-{kind}.webp", quality=82, method=6); print(name, kind, len(designs), "of", n * n, os.path.getsize(f"{OUT}/{name}-{kind}.webp") // 1024, "KB")
if some: sys.exit()
rows = [(d["id"], json.load(open(f"{RAW}/{d['id']}.json"))) for d in listed]
with open(f"{STUDIO}/js/piece-marks.js", "w") as f:
    f.write("// Written by scripts/collective-photos/sheets.py; do not edit. Where the numbers of a two-piece design go in its two\n// photographs, and the line between its pieces (0 to 1; a height on the mannequin, a width on hangers).\nexport const MARKS = {\n")
    for i, m in rows:
        if len(m["worn"]["marks"]) > 1: f.write(f'  "{i}": {json.dumps(m, separators=(",", ":"))},\n')
    f.write("};\n")
