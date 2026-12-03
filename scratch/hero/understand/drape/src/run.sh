#!/bin/bash
# run.sh name [views]  : simulate cfg/<name>.json, render 5 views, make a sheet
set -e
D=/home/user/hackathon-ideas/scratch/hero/understand/drape
N=$1
/home/user/hackathon-ideas/scratch/bpy-venv/bin/python $D/src/drape_wrap.py $D/cfg/$N.json > $D/logs/$N.log 2>&1 || { tail -20 $D/logs/$N.log; exit 1; }
grep -E "zip line|panel:|cloth:|simulated|decimated|wrote" $D/logs/$N.log | sed 's/^/  /'
python3 -c "import json;d=json.load(open('$D/logs/$N.json'));print('  QA', json.dumps({k:d['qaRaw'][k] for k in ('body','base','edgeStretch','yMin')}))"
cat > $D/specs/$N.json <<J
{"wraps":["$N"],"bodice":true,"body":"$(python3 -c "import json;print(json.load(open('$D/cfg/$N.json'))['body'])")","outDir":"renders/iter","shots":[
{"view":"front","label":"$N front","file":"$N-front.png"},
{"view":"three","label":"$N 3/4","file":"$N-three.png"},
{"view":"side","label":"$N side","file":"$N-side.png"},
{"view":"sideR","label":"$N side other","file":"$N-sideR.png"},
{"view":"back","label":"$N back","file":"$N-back.png"},
{"view":"$( [ "$(python3 -c "import json;print(json.load(open('$D/cfg/$N.json'))['gather'])")" = right ] && echo hipR || echo hip)","label":"$N hip","file":"$N-hip.png"}]}
J
cd /home/user/hackathon-ideas && NODE_PATH=$(npm root -g) node $D/src/render.cjs $D/specs/$N.json > $D/logs/$N.render.log 2>&1 || tail $D/logs/$N.render.log
cd $D/renders/iter && python3 $D/src/sheet.py $N-sheet.jpg 0.42 $N-front.png $N-three.png $N-side.png $N-sideR.png $N-back.png $N-hip.png
