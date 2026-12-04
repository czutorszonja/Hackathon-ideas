#!/bin/bash
# run.sh — the whole Lode drape bake (BUILD §7 3A), from the repo root:
#   bash scripts/drape/run.sh            export, simulate 8 variants, clasp, quantize, manifest, QA renders
#   bash scripts/drape/run.sh --check    re-export from the current studio code and check the
#                                        body/bodice/base hashes and every shipped file's sha256
#                                        against studio/media/hero/drapes.json (no simulation)
# Env: PY (bpy 5.3 python), WORK (default scratch/drape-work), TOOLS (default scratch/drape-tools),
#      JOBS (parallel simulations, default 2). Simulations take about 2-3 min each on 4 cores.
set -euo pipefail
cd "$(dirname "$0")/../.."
PY=${PY:-/home/user/hackathon-ideas/scratch/bpy-venv/bin/python}
WORK=${WORK:-scratch/drape-work}
TOOLS=${TOOLS:-scratch/drape-tools}
JOBS=${JOBS:-2}
if [ "${1:-}" = "--check" ]; then
  node scripts/drape/check.mjs studio/media/hero/drapes.json
  exit $?
fi
mkdir -p "$TOOLS" && cp scripts/drape/package.json scripts/drape/package-lock.json "$TOOLS"/
[ -d "$TOOLS/node_modules/@gltf-transform/core" ] || npm ci --prefix "$TOOLS"
for b in A B; do node scripts/drape/export-body.mjs --band $b --out "$WORK/$b"; done
pids=()
for b in A B; do for v in left-shallow left-deep right-shallow right-deep; do
  mkdir -p "$WORK/$b/out"
  ( "$PY" scripts/drape/drape_wrap.py --cfg scripts/drape/cfg/$v.json --work "$WORK/$b" --out "$WORK/$b/out" > "$WORK/$b/out/$v.log" 2>&1 \
      && echo "$b $v: $(grep -E 'gates OK|GATES' "$WORK/$b/out/$v.log" | sed 's/.*bytes;//')" \
      || echo "$b $v: $(grep -E 'GATES|Error' "$WORK/$b/out/$v.log" | tail -1 | sed 's/.*bytes;//')" ) &
  pids+=($!)
  if [ ${#pids[@]} -ge "$JOBS" ]; then wait "${pids[0]}" || true; pids=("${pids[@]:1}"); fi
done; done
for p in "${pids[@]}"; do wait "$p" || true; done
"$PY" scripts/drape/make_clasp.py --out "$WORK/clasp.glb"
NODE_PATH="$TOOLS/node_modules" node scripts/drape/quantize.mjs "$WORK" studio/media/hero
node scripts/drape/manifest.mjs "$WORK" studio/media/hero/drapes.json
bash scripts/drape/render-qa.sh "$WORK" docs/hero/drape
# the project-owned references (bpy renders, labelled project-owned)
"$PY" scripts/drape/make_refs.py --work "$WORK" --out "$WORK/refs" > "$WORK/refs.log" 2>&1
python3 scripts/drape/sheet.py docs/hero/refs/branch-object.png "Project-owned reference (bpy): a branching metal object" \
  "polished silver, grown procedurally; the Vein clasp's language"="$WORK/refs/branch-object-raw.png" --h 520
python3 scripts/drape/sheet.py docs/hero/refs/hip-drape-study.png "Project-owned reference (bpy): hip-gathered drape" \
  "baked A-left-shallow wrap on an abstract plaster form"="$WORK/refs/hip-drape-study-raw.png" --h 560
