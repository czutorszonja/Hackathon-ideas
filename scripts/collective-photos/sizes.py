# Lays the photographs from sizes.cjs out as shoot.cjs's are (one sheet per edition, the same grid and order) for each UK size,
# and writes where the numbers of a two-piece design go in them (studio/js/size-marks.js). With --some, the photographs of a few
# designs go into the sheets there are, and the numbers stay.
import json, os, re, sys
from PIL import Image
STUDIO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../studio"); RAW = sys.argv[1]; SOME = "--some" in sys.argv; TILE = 480; WALL = (246, 236, 220)
marks = {}; whole = lambda x: [round(v, 3) for v in x] if isinstance(x, list) else round(x, 3)
for uk in sorted(int(d[2:]) for d in os.listdir(RAW) if re.fullmatch(r"uk\d+", d)):
    listed = json.load(open(f"{RAW}/uk{uk}/list.json")); out = f"{STUDIO}/media/collective/uk{uk}"; os.makedirs(out, exist_ok=True); sheets = {}; marks[uk] = {}; size = 0
    missing = [d["id"] for d in listed if not os.path.exists(f"{RAW}/uk{uk}/{d['id']}.png")]
    if SOME: listed = [d for d in listed if d["id"] not in missing]
    elif missing: sys.exit(f"UK {uk} is not finished: {', '.join(missing)}")
    for d in listed: sheets.setdefault(d["sheet"], []).append(d)
    for name, designs in sheets.items():
        n = designs[0]["grid"]; sheet = Image.open(f"{out}/{name}.webp").convert("RGB") if SOME else Image.new("RGB", (n * TILE, n * TILE), WALL)
        for d in designs:
            sheet.paste(Image.open(f"{RAW}/uk{uk}/{d['id']}.png").convert("RGB").resize((TILE, TILE), Image.LANCZOS), (d["image"] % n * TILE, d["image"] // n * TILE))
            m = json.load(open(f"{RAW}/uk{uk}/{d['id']}.json"))
            if len(m["marks"]) > 1: marks[uk][d["id"]] = {"marks": [whole(x) for x in m["marks"]], "cut": whole(m["cut"])}
        sheet.save(f"{out}/{name}.webp", quality=78, method=6); size += os.path.getsize(f"{out}/{name}.webp")
    print(f"UK {uk}", len(listed), "designs", size // 1024, "KB")
if SOME: sys.exit()
with open(f"{STUDIO}/js/size-marks.js", "w") as f:
    f.write("// Written by scripts/collective-photos/sizes.py; do not edit. Where the numbers of a two-piece design go in its picture on each\n// UK size, and the line between its pieces (0 to 1).\nexport const SIZE_MARKS = {\n")
    for uk, rows in marks.items(): f.write(f'  {uk}: {json.dumps(rows, separators=(",", ":"))},\n')
    f.write("};\n")
