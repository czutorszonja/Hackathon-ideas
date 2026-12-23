#!/usr/bin/env python3
"""Bakes the cloth surfaces of the decorated marketplace garments from Poly Haven fabric scans (CC0).

    python3 scripts/bake-surfaces.py [--cache DIR]

One WebP per surface in studio/media/cloth/: three grey squares side by side, 384 px each, covering
the whole scan (about 27 cm of cloth): the relief's slope across, its slope along, and the cloth's own
light and dark (colour is the visitor's). studio/js/decor-cloth.js unpacks them. The scans are cached
in --cache (default: a temp folder), never committed. Needs numpy and Pillow.
"""
import os, sys, tempfile, urllib.request
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "studio", "media", "cloth")
S = 384
# surface: (scan, relief gain, light-and-dark gain)
SURFACES = {
    "denim": ("denim_fabric_04", 1.0, 1.0), "velvet": ("velour_velvet", 1.0, 1.0), "brocade": ("floral_jacquard", 1.0, 1.0),
    "linen": ("rough_linen", 1.0, 1.0), "wool": ("poly_wool_herringbone", 1.0, 1.0), "jersey": ("cotton_jersey", 1.0, 1.0),
}

def fetch(cache, scan, kind):
    f = os.path.join(cache, f"{scan}_{kind}.jpg")
    if not os.path.exists(f):
        urllib.request.urlretrieve(f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{scan}/{scan}_{kind}_1k.jpg", f)
    return np.asarray(Image.open(f).convert("RGB").resize((S, S), Image.BOX), dtype=np.float32) / 255

def main():
    cache = sys.argv[sys.argv.index("--cache") + 1] if "--cache" in sys.argv else tempfile.mkdtemp()
    os.makedirs(OUT, exist_ok=True)
    for name, (scan, kn, kl) in SURFACES.items():
        n = fetch(cache, scan, "nor_gl") * 2 - 1
        sx, sy = n[..., 0] / np.maximum(n[..., 2], 0.2), n[..., 1] / np.maximum(n[..., 2], 0.2)
        r = max(np.percentile(np.abs(sx), 99.5), np.percentile(np.abs(sy), 99.5), 1e-3)
        lum = fetch(cache, scan, "diff") @ np.array([.2126, .7152, .0722], np.float32); lum = lum / lum.mean() - 1
        l = max(np.percentile(np.abs(lum), 99.5), 1e-3)
        strip = np.concatenate([0.5 + 0.5 * np.clip(a, -1, 1) for a in (sx / r * kn, sy / r * kn, lum / l * kl)], axis=1)
        f = os.path.join(OUT, f"{name}.webp"); Image.fromarray((strip * 255 + 0.5).astype(np.uint8)).save(f, quality=42, method=6)
        print(f"{name:8s} slope {r:.3f}  light {l:.3f}  {os.path.getsize(f) // 1024} KB")

if __name__ == "__main__":
    main()
