#!/bin/bash
# bash shot.sh <port> <out folder> id [id ...] [--js "name=code"]  -> <out>/pair.jpg (AI picture | front | turned 28 degrees)
# At most 3 browsers run at the same time over all helpers: this waits for a free place.
H="$(cd "$(dirname "$0")" && pwd)"; PORT=$1; OUT=$2; shift 2; ids=(); for a in "$@"; do [[ $a == --* ]] && break; ids+=("$a"); done
exec 9>/dev/null; while :; do for i in 1 2 3; do exec 9>"$H/slot$i"; flock -n 9 && break 2; done; sleep 1; done
mkdir -p "$OUT"; timeout 110 node "$H/snap.cjs" "$OUT" "$@" --yaws 0,28 --scale 1.5 --url "http://localhost:$PORT"; python3 -I "$H/pair.py" "$OUT" "$OUT/pair.jpg" "${ids[@]}"
