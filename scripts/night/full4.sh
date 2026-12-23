#!/bin/bash
# all tests, three files at a time: AGENTIFY_SKILL_DIR=<kit>/skills/agentify-website LOG=<file> bash scripts/night/full4.sh <repo folder>
: "${AGENTIFY_SKILL_DIR:?set it to the starter kit skills/agentify-website folder}"; LOG=${LOG:-/tmp/full.log}; cd "${1:?repo folder}"
node --test --test-concurrency=3 studio/tests/*.test.mjs fabric-shop/tests/*.test.mjs scripts/tests/*.test.mjs > "$LOG" 2>&1
grep -E "^# (tests|pass|fail|cancelled|skipped|duration)" "$LOG" | tr '\n' ' '; echo; grep -E "^not ok" "$LOG"; true
