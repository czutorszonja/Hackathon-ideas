#!/bin/bash
# render-qa.sh <uid> <work dir> [baked.glb] — QA sheets of one capsule piece (offline; README.md):
# exports the display figure and the piece from the Studio's own code (export-body.mjs), renders matte,
# contact and finished views with Blender Cycles (render_qa.py) and composes them with sheet.py (Pillow).
# With a baked GLB (capsule-sim/glb.py) the bake is rendered in place of the Studio's piece.
#   PY=<python with bpy> bash scripts/drape-library/render-qa.sh n-midi /tmp/qa/n-midi
set -euo pipefail
cd "$(dirname "$0")/../.."
PY=${PY:-python3}
UID_=$1; WORK=$2; DRAPE=${3:-}
D=scripts/drape-library
R="$WORK/renders"
mkdir -p "$WORK" "$R"
node $D/export-body.mjs --piece "$UID_" --out "$WORK"
EXTRA=(); [ -n "$DRAPE" ] && EXTRA=(--drape "$DRAPE")
"$PY" $D/render_qa.py --work "$WORK" --out "$R" --modes matte,finished --views front,three,side,back --samples 32 "${EXTRA[@]}" > "$R/render.log" 2>&1
"$PY" $D/render_qa.py --work "$WORK" --out "$R" --modes contact --views front,three,back --samples 16 "${EXTRA[@]}" > "$R/contact.log" 2>&1
NAME=$(node -e "console.log(JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8')).piece.name)" "$WORK/info.json")
python3 $D/sheet.py "$WORK/sheet-$UID_-matte.jpg" "$NAME · matte, soft-side light" \
  front=$R/$UID_-matte-front.png "3/4"=$R/$UID_-matte-three.png side=$R/$UID_-matte-side.png back=$R/$UID_-matte-back.png --h 420 --q 74
python3 $D/sheet.py "$WORK/sheet-$UID_-finished.jpg" "$NAME · matte wool crepe in its face colour, clay figure" \
  front=$R/$UID_-finished-front.png "3/4"=$R/$UID_-finished-three.png side=$R/$UID_-finished-side.png back=$R/$UID_-finished-back.png --h 420 --q 76
python3 $D/sheet.py "$WORK/sheet-$UID_-contact.jpg" "$NAME · touching the body (red, <= 0.4 cm), close (amber, 0.4-3 cm), free (grey)" \
  front=$R/$UID_-contact-front.png "3/4"=$R/$UID_-contact-three.png back=$R/$UID_-contact-back.png --h 420 --q 72
ls -la "$WORK"
