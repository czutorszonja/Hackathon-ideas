#!/bin/bash
# render-qa.sh <drape-work> <out dir> — the QA sheets of the prepared drapes (BUILD §7 3A step 5):
# matte sheets in 7 views per variant, contact/clearance maps per variant, shallow/deep and left/right
# at the same camera, and the finished look (silver lame face, graphite face, the mini alone).
# Renders with Blender Cycles (render_qa.py) from the shipped GLBs, composes with sheet.py (Pillow).
set -euo pipefail
cd "$(dirname "$0")/../.."
PY=${PY:-/home/user/hackathon-ideas/scratch/bpy-venv/bin/python}
WORK=$1; OUT=$2; R="$WORK/renders"; M=studio/media/hero/drapes.json
mkdir -p "$R" "$OUT"
SH="python3 scripts/drape/sheet.py"
# every baked variant (a simplified one renders from its raw bake in $WORK, for the record)
KEYS=$(node -e "const m=require('./$M');console.log(m.variants.filter(v=>v.qa).map(v=>v.key).join(' '))")
KC=$(echo $KEYS | tr ' ' ',')
"$PY" scripts/drape/render_qa.py --manifest $M --work "$WORK" --out "$R" --keys "$KC" --modes matte --views front,three,sideL,sideR,back,hip,clasp --samples 24 > "$R/matte.log" 2>&1
"$PY" scripts/drape/render_qa.py --manifest $M --work "$WORK" --out "$R" --keys "$KC" --modes contact --views front,three,back --samples 16 > "$R/contact.log" 2>&1
"$PY" scripts/drape/render_qa.py --manifest $M --work "$WORK" --out "$R" --keys A-left-shallow,A-left-deep --modes finished,reversed --views front,three,back,hip,clasp --samples 48 --scale 1.25 > "$R/finished.log" 2>&1
"$PY" scripts/drape/render_qa.py --manifest $M --work "$WORK" --out "$R" --keys A-left-shallow --modes finished,matte --views front,three,hip,clasp --wrap off --samples 48 --scale 1.25 > "$R/mini.log" 2>&1
for k in $KEYS; do
  rend=$(node -e "const m=require('./$M');const v=m.variants.find(v=>v.key==='$k');console.log(v.rendering+(v.qa.gateFailures.length?' ('+v.qa.gateFailures.join('; ')+')':''))")
  $SH "$OUT/sheet-$k.jpg" "Lode wrap $k · Blender cloth, matte, soft-side light · $rend" \
    front=$R/$k-matte-front.png "3/4"=$R/$k-matte-three.png "side L"=$R/$k-matte-sideL.png "side R"=$R/$k-matte-sideR.png back=$R/$k-matte-back.png hip=$R/$k-matte-hip.png clasp=$R/$k-matte-clasp.png --h 380 --q 72
  $SH "$OUT/contact-$k.jpg" "$k · where the wrap touches (red, <= 0.4 cm), bridges close (amber, 0.4-3 cm), hangs free (grey)" \
    front=$R/$k-contact-front.png "3/4"=$R/$k-contact-three.png back=$R/$k-contact-back.png --h 420 --q 72
done
for b in A B; do
  $SH "$OUT/shallow-deep-left-right-$b.jpg" "Band $b · shallow vs deep, left vs right · same camera, matte" \
    "left shallow"=$R/$b-left-shallow-matte-front.png "left deep"=$R/$b-left-deep-matte-front.png "right shallow"=$R/$b-right-shallow-matte-front.png "right deep"=$R/$b-right-deep-matte-front.png --h 460 --q 74
done
cp "$OUT/shallow-deep-left-right-A.jpg" "$OUT/shallow-deep-left-right.jpg"
for k in A-left-shallow A-left-deep; do
  $SH "$OUT/finished-$k.jpg" "Lode $k · silver lame face (side 1) · prepared drape, Cycles" \
    front=$R/$k-finished-front.png "3/4"=$R/$k-finished-three.png back=$R/$k-finished-back.png hip=$R/$k-finished-hip.png clasp=$R/$k-finished-clasp.png --h 520 --q 76
  $SH "$OUT/reversed-$k.jpg" "Lode $k · wrap reversed: graphite satin face out, bodice and base stay silver" \
    front=$R/$k-reversed-front.png "3/4"=$R/$k-reversed-three.png back=$R/$k-reversed-back.png hip=$R/$k-reversed-hip.png --h 520 --q 76
done
$SH "$OUT/mini-A.jpg" "Lode mini without the wrap · the Vein clasp plaque over the flap end" \
  front=$R/A-left-shallow-finished-front-mini.png "3/4"=$R/A-left-shallow-finished-three-mini.png hip=$R/A-left-shallow-finished-hip-mini.png clasp=$R/A-left-shallow-finished-clasp-mini.png matte=$R/A-left-shallow-matte-hip-mini.png --h 520 --q 76
cp "$R/contact-stats.json" "$OUT/contact-stats.json" 2>/dev/null || true
ls -la "$OUT"
