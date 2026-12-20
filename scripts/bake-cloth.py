#!/usr/bin/env python3
"""Bake The Remnant Room's cloth pictures from Poly Haven fabric scans (CC0).

    python3 scripts/bake-cloth.py [--cache DIR]

For each fabric in fabric-shop/js/catalog.js, its `texture` names a Poly Haven scan
(https://polyhaven.com, CC0: free to use, no credit needed; credited anyway in
fabric-shop/media/cloth/CREDITS.md). The script downloads the scan's 2k colour, normal (GL) and
AO maps from dl.polyhaven.org, crops the middle 512 px, lights it like a photo and writes one
320 px WebP per stocked colour to fabric-shop/media/cloth/<fabric>--<colour>.webp. Needs node,
numpy and Pillow. The scans are cached in --cache (default: a temp folder), never committed.
"""
import json, os, subprocess, sys, tempfile, urllib.request
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "fabric-shop", "media", "cloth")
def shading(src, ident, crop=512):
    def load(kind):
        im = Image.open(f"{src}/{ident}_{kind}_2k.jpg"); w, h = im.size
        return np.asarray(im.crop((w//2-crop//2, h//2-crop//2, w//2+crop//2, h//2+crop//2)), dtype=np.float32) / 255
    diff, nor, ao = load("diff"), load("nor_gl"), load("ao")
    lum = diff[..., :3] @ np.array([.2126, .7152, .0722], np.float32)
    n = nor[..., :3] * 2 - 1; n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-6
    L = np.array([-.55, .55, .63], np.float32); L /= np.linalg.norm(L)
    sh = np.clip(n @ L, 0, 1) / L[2]
    a = ao if ao.ndim == 2 else ao[..., 0]
    g = (lum / lum.mean()) * (0.35 + 0.65 * sh) * (0.5 + 0.5 * a)
    g = (g - g.mean()) / (g.std() + 1e-6)
    # a soft light fall-off across the swatch, as if it lay on a table under a window
    yy, xx = np.mgrid[0:crop, 0:crop] / crop
    fall = 0.06 * (0.5 - (0.6 * xx + 0.4 * yy))
    return g, fall
def tint(g, fall, hexc, size=320):
    c = np.array([int(hexc[i:i+2], 16) for i in (1, 3, 5)], np.float32) / 255
    lc = float(c @ np.array([.2126, .7152, .0722]))
    s = 1 + g * 0.10 + fall
    lift = np.clip(g, 0, None) * (0.05 + 0.10 * (1 - lc)) + fall * (1 - lc) * 0.5
    out = c[None, None, :] * s[..., None] + lift[..., None]
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS)
def fetch(cache, scan):
    for kind in ("diff", "nor_gl", "ao"):
        path = os.path.join(cache, f"{scan}_{kind}_2k.jpg")
        if not os.path.exists(path):
            urllib.request.urlretrieve(f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{scan}/{scan}_{kind}_2k.jpg", path)

def main():
    cache = sys.argv[sys.argv.index("--cache") + 1] if "--cache" in sys.argv else tempfile.mkdtemp(prefix="cloth-")
    os.makedirs(cache, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    rows = json.loads(subprocess.check_output(["node", "-e",
        'import("./fabric-shop/js/catalog.js").then(({FABRICS})=>console.log(JSON.stringify('
        'FABRICS.flatMap((f)=>f.texture?f.colours.map((c)=>[f.id,f.texture,c.id,c.hex]):[]))))'], cwd=ROOT))
    done = {}
    for fid, tex, cid, hexc in rows:
        scan = tex.replace("-", "_")
        if scan not in done:
            fetch(cache, scan); done[scan] = shading(cache, scan)
        tint(*done[scan], hexc).save(os.path.join(OUT, f"{fid}--{cid}.webp"), quality=60, method=6)
    print(f"{len(rows)} pictures from {len(done)} scans in {os.path.relpath(OUT, ROOT)}")

if __name__ == "__main__":
    main()
