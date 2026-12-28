"""Step 2 of 2 for studio/media/seamstresses/: puts the cut-outs from shoot.cjs into their rooms (see plan.mjs).

  python3 compose.py <folder of the cut-outs> <folder of the rooms> <output folder> [ada vex ...]

The rooms are the free round photographs (CC0) of polyhaven.com, 4096 pixels wide, as <name>.jpg. Backdrops, the catwalk and the
stage are painted here. Gives <name>.webp (the wide picture) and <name>-work.webp (three by two)."""
import json, math, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
CUTS, ROOMS, OUT, ONLY = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
CELL, COVER = (400, 500), (1200, 560)
CAMERA = 138.0  # how high the camera stands (cm)
# how light a mood's room is on average, its colour (red, green, blue), and how much colour it keeps
MOODS = dict(pale=(176, (1.02, 1.0, .97), .86), clean=(166, (1.0, 1.0, 1.01), .95), warm=(144, (1.05, 1.0, .91), 1.0), film=(148, (1.05, 1.01, .93), .8), cool=(156, (.98, 1.0, 1.04), .95), rich=(110, (1.05, 1.0, .95), .92), deep=(82, (1.02, 1.0, .96), 1.0), mono=(158, (1, 1, 1), 0))

def blur(a, r):
    return a if r <= 0 else np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32)

def blur1(m, r):
    return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255

def lum(a): return a @ np.array([.299, .587, .114], np.float32)

_rooms = {}
def room(name):
    if name not in _rooms: _rooms.clear(); _rooms[name] = np.asarray(Image.open(f"{ROOMS}/{name}.jpg").convert("RGB"), np.float32)
    return _rooms[name]

def look(name, at, w, h, cx, horizon, f):
    """The room seen flat, as a camera sees it: at = which way (0..1), horizon = its height in the picture, f = the lens in pixels."""
    P = room(name); H, W = P.shape[:2]
    x, y = np.meshgrid(np.arange(w, dtype=np.float32) + .5 - cx, np.arange(h, dtype=np.float32) + .5 - horizon)
    u = (at + np.arctan2(x, f) / (2 * math.pi)) % 1 * W - .5; v = (.5 + np.arctan2(y, np.hypot(x, f)) / math.pi) * H - .5
    u0, v0 = np.floor(u).astype(int), np.floor(v).astype(int); a, b = (u - u0)[..., None], (v - v0)[..., None]; g = lambda i, j: P[np.clip(j, 0, H - 1), i % W]
    return (g(u0, v0) * (1 - a) + g(u0 + 1, v0) * a) * (1 - b) + (g(u0, v0 + 1) * (1 - a) + g(u0 + 1, v0 + 1) * a) * b

def tone(a, mood, want=None):
    """The mood's light: windows stay bright, and the rest is brought to the mood's brightness."""
    target, tint, keep = MOODS[mood]; target = (want or target) / 255
    l = lum(a); hi = max(float(np.percentile(l, 99.3)), 255 / 1.7); x = np.clip(a / hi, 0, 1.25); x = np.where(x > .82, .82 + .18 * (1 - np.exp(-(x - .82) / .18)), x)
    lo, up = .4, 2.6
    for _ in range(16):
        g = (lo + up) / 2
        if float(np.power(lum(x), g).mean()) > target: lo = g
        else: up = g
    y = np.power(x, g) * 255; l = lum(y)[..., None]; y = l + (y - l) * keep
    return np.clip(y * np.array(tint, np.float32), 0, 255)

def vignette(w, h, k):
    x, y = np.meshgrid(np.linspace(-1, 1, w), np.linspace(-1, 1, h)); return (1 - k * np.clip((x * x + y * y) / 2, 0, 1) ** 1.4)[..., None].astype(np.float32)

def rgb(hexa): return np.array([int(hexa[i:i + 2], 16) for i in (1, 3, 5)], np.float32)

def paper(hexa, w, h, floor):
    """A roll of coloured paper, lit from the left."""
    c = rgb(hexa); x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
    l = 1.1 - .24 * x - .1 * np.abs(y - .38); l = l * np.where(y > floor - .1, 1 + .07 * np.clip((y - floor + .1) / .15, 0, 1), 1)
    return np.clip(c * l[..., None], 0, 255).astype(np.float32)

def stage(hexa, w, h, floor, seed):
    c = rgb(hexa); r = np.random.default_rng(seed); x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h))
    fold = np.zeros_like(x)
    for k, f in ((.55, 17), (.3, 31), (.15, 53)): fold += k * np.sin(2 * math.pi * (f * x + .12 * np.sin(6 * x + f)) + r.uniform(0, 6))
    fold = .5 + .5 * fold; pool = np.exp(-(((x - .5) / .34) ** 2 + ((y - .42) / .5) ** 2))
    cloth = c * ((.16 + .84 * fold ** 1.6) * (.16 + 1.05 * pool))[..., None]
    wood = np.array([150, 92, 50], np.float32) * ((.1 + 1.0 * np.exp(-(((x - .5) / .36) ** 2 + ((y - floor - .01) / .07) ** 2))) * (.82 + .18 * np.sin(x * 160)))[..., None]
    for k in range(7): # the footlights
        wood += np.array([255, 176, 96], np.float32) * (.5 * np.exp(-(((x - (k + .5) / 7) / .032) ** 2 + ((y - 1.0) / .045) ** 2)))[..., None]
    m = np.clip((y - (floor - .06)) / .012, 0, 1)[..., None]; return np.clip(cloth * (1 - m) + wood * m, 0, 255).astype(np.float32)

def catwalk(w, h, floor, seed):
    r = np.random.default_rng(seed); x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h)); a = np.zeros((h, w, 3), np.float32) + np.array([15, 15, 20], np.float32)
    a += np.array([92, 94, 112], np.float32) * np.exp(-(((x - .5) / .3) ** 2 + ((y - .2) / .42) ** 2))[..., None]
    top = floor - .33; crowd = np.zeros_like(a)
    for _ in range(420): # the people in the dark, far out of focus: only heads and shoulders of light
        cy = r.uniform(top - .03, 1.0); cx = r.uniform(0, 1); s = .012 + .02 * (cy - top + .03); col = np.array([[96, 44, 50], [48, 54, 92], [92, 82, 74], [40, 42, 52], [116, 100, 92]][r.integers(5)], np.float32) * r.uniform(.35, .95)
        crowd = np.maximum(crowd, col * np.exp(-(((x - cx) / s) ** 2 + ((y - cy) / (s * 1.15)) ** 2))[..., None])
    crowd = blur(crowd, 3.2); a = np.maximum(a, crowd * np.clip((y - top + .05) / .06, 0, 1)[..., None])
    t = np.clip((y - top) / (1.04 - top), 0, 1); half = .035 + .4 * t; way = np.clip((half - np.abs(x - .5)) / .012, 0, 1) * (y > top)
    light = np.array([214, 214, 222], np.float32) * (.52 + .5 * np.exp(-(((x - .5) / .3) ** 2 + ((y - floor) / .13) ** 2)))[..., None]
    a = a * (1 - way[..., None]) + light * way[..., None]
    for cx, cy in ((.13, .17), (.29, .13), (.71, .13), (.87, .17)): a += np.array([255, 250, 238], np.float32) * (np.exp(-(((x - cx) / .012) ** 2 + ((y - cy) / .0096) ** 2)) + .16 * np.exp(-(((x - cx) / .06) ** 2 + ((y - cy) / .048) ** 2)))[..., None]
    return np.clip(a, 0, 255)

def take(s, W, H, seed):
    """One photograph, W by H."""
    im = Image.open(f"{CUTS}/{s['key']}.png").convert("RGBA"); per = im.height / (s["top"] - s["bottom"]) # pixels a centimetre
    crop, place, stand = s["crop"], s["place"], s["stand"]; tall = 156 if stand else 183
    seen = {"c": 98, "h": 112 if stand else 138, "b": 76 if stand else 104, "f": tall / .8}[crop]; px = H / seen
    head = {"c": .1, "h": .13, "b": .1, "f": .105}[crop] * H; feet = head + tall * px # (where the ground is, also when it is below the picture)
    cx = W * ({"l": .24, "r": .76}[s["side"]] if crop == "c" else .5)
    fig = im.convert("RGBa").resize((round(im.width * px / per), round(im.height * px / per)), Image.LANCZOS).convert("RGBA")
    F = np.zeros((H, W, 4), np.uint8); L = Image.fromarray(F); L.paste(fig, (round(cx - fig.width / 2), round(feet - s["top"] * px))); F = np.asarray(L, np.float32); A = F[..., 3] / 255; C = F[..., :3].copy()
    kind, _, arg = place.partition(":"); floor = feet / H; mood = s["mood"]
    y = np.arange(H, dtype=np.float32)[:, None]
    if kind in ("paper", "stage", "catwalk"):
        bg = paper(arg, W, H, floor) if kind == "paper" else stage(arg, W, H, floor, seed) if kind == "stage" else catwalk(W, H, floor, seed)
        if kind == "paper": # one hard lamp from the left: the shadow stands on the paper behind
            sh = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).transform((W, H), Image.AFFINE, (1, 0, -W * .165, 0, 1, H * .02), Image.BILINEAR), np.float32) / 255; bg = bg * (1 - .34 * blur1(sh, 4) * np.clip((floor + .02 - y / H) / .06, 0, 1))[..., None]
    else:
        name, at = place.split("@"); far = {"c": 235, "f": 390, "h": 270, "b": 215}[crop]; f = px * far; horizon = feet - CAMERA * px
        # a little is lost at the edges of a blur: drawn larger, then cut
        m = 24; raw = look(name, float(at) - (math.atan2(cx - W / 2, f) / (2 * math.pi) if crop == "c" else 0) * -1, W + 2 * m, H + 2 * m, cx + m, horizon + m, f)
        lit = tone(raw, mood, 78 if mood == "deep" and crop == "c" else None); depth = {"c": 5.2, "f": 2.4, "h": 4.2, "b": 6.0}[crop]
        soft, sharp = blur(lit, depth), blur(lit, .5); yy = np.arange(H + 2 * m, dtype=np.float32)[:, None, None] - m
        near = np.clip((yy - horizon) / max(1, feet - horizon), 0, 1.25); near = np.clip(1.15 - 1.5 * np.abs(near - 1), 0, 1) if crop == "f" else near * 0
        bg = (soft * (1 - near) + sharp * near)[m:-m, m:-m]
    # what the light of the place does to the clothes
    around = bg[: int(min(H, feet))].reshape(-1, 3).mean(0); l = float(lum(around)); cast = around / max(l, 1)
    gain = {"paper": 1.02, "stage": .98, "catwalk": 1.1}.get(kind, float(np.clip(.8 + .24 * l / 150, .84, 1.08)))
    k = .1 if kind in ("paper", "stage", "catwalk") else .3
    C = C * (1 - k + k * cast) * gain
    if mood == "mono" and stand: C = np.repeat(lum(C)[..., None], 3, 2)
    if crop == "f": # it stands on the ground: a dark line under the feet, a soft pool, and the shadow of the clothes
        x = np.arange(W, dtype=np.float32)[None, :]; row = A[int(feet - 9 * px):int(min(H, feet + 3 * px))].max(0); on = np.nonzero(row > .5)[0]; mid = on.mean() if len(on) else cx; wide = max(14 * px, (on.max() - on.min()) / 2 if len(on) else 0)
        pool = .5 * np.exp(-(((x - mid) / (wide * 1.35)) ** 2 + ((y - feet + .4 * px) / (4.2 * px)) ** 2)) + .24 * np.exp(-(((x - mid) / (wide * 2.4)) ** 2 + ((y - feet - .5 * px) / (9 * px)) ** 2))
        if kind not in ("paper", "stage", "catwalk"):
            body = Image.fromarray((A * 255).astype(np.uint8)); d = .16; way = -.9 if s["yaw"] >= 0 else .9 # laid down on the floor behind
            lay = np.asarray(body.transform((W, H), Image.AFFINE, (1, way / d * .55, -way / d * .55 * feet, 0, 1 / d, feet - feet / d), Image.BILINEAR), np.float32) / 255
            pool = np.maximum(pool, .26 * blur1(lay, 5) * (y < feet + 1))
        bg = bg * (1 - np.clip(pool, 0, .75))[..., None]
    a = A[..., None]; out = bg * (1 - a) + C * a
    if kind not in ("paper",): # some light of the room comes round the edge of the clothes
        rim = (A * (1 - blur1(A, 5)))[..., None]; out = out + (255 - out) * np.clip(blur(bg, 12) / 255, 0, 1) * rim * .22
    if mood == "film" and stand: out = 14 + out * .93
    out = out * vignette(W, H, .3 if mood == "deep" or kind in ("stage", "catwalk") else .16)
    out += np.random.default_rng(seed).normal(0, 2.4 if mood in ("film", "mono") else 1.1, (H, W, 1)); return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))

def person(who, shots):
    if not all(os.path.exists(f"{CUTS}/{s['key']}.png") for s in shots): return f"{who}: not all photographed"
    seed = sum(map(ord, who)); take(shots[0], *COVER, seed).save(f"{OUT}/{who}.webp", quality=78, method=6)
    W, H = CELL; sheet = Image.new("RGB", (3 * W, 2 * H))
    for i, s in enumerate(shots[1:]): sheet.paste(take(s, W, H, seed + i), ((i % 3) * W, (i // 3) * H))
    sheet.save(f"{OUT}/{who}-work.webp", quality=76, method=6); return f"{who}: {os.path.getsize(f'{OUT}/{who}.webp') // 1000} + {os.path.getsize(f'{OUT}/{who}-work.webp') // 1000} KB"

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); all_ = json.loads(subprocess.run(["node", f"{HERE}/plan.mjs", "--json"], capture_output=True, text=True, check=True).stdout); by = {}
    for s in all_: by.setdefault(s["who"], []).append(s)
    todo = [w for w in by if not ONLY or w in ONLY]
    with ProcessPoolExecutor(2) as pool:
        for line in pool.map(person, todo, [by[w] for w in todo]): print(line, flush=True)
