#!/bin/bash
# slot.sh <command...>: waits for one of the 3 browser places, then runs the command
H="$(cd "$(dirname "$0")" && pwd)"; while :; do for i in 1 2 3; do exec 9>"$H/slot$i"; flock -n 9 && break 2; done; sleep 1; done; exec timeout 150 "$@"
