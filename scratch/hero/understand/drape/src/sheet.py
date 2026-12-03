# python3 sheet.py out.jpg scale img1 img2 ...  -> one row contact sheet (Pillow)
import sys
from PIL import Image
out, scale, files = sys.argv[1], float(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert('RGB') for f in files]
ims = [im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS) for im in ims]
W = sum(i.width for i in ims) + 6 * (len(ims) - 1); H = max(i.height for i in ims)
sheet = Image.new('RGB', (W, H), (235, 230, 222)); x = 0
for im in ims:
    sheet.paste(im, (x, 0)); x += im.width + 6
sheet.save(out, quality=88)
print(out, sheet.size)
