#!/bin/bash
# full suite, four files at a time from one queue, so no half waits for the other. The slowest files go first.
SP=/tmp/claude-0/-home-user-hackathon-ideas/1e72008d-ef22-58fa-9114-36199cf6f909/scratchpad; cd ${1:-/home/user/hackathon-ideas}
export AGENTIFY_SKILL_DIR=$SP/kit-new/skills/agentify-website
node --test --test-concurrency=4 studio/tests/*.test.mjs fabric-shop/tests/*.test.mjs scripts/tests/*.test.mjs > ${LOG:-$SP/full.log} 2>&1
grep -E "^# (tests|pass|fail|cancelled|skipped|duration)" ${LOG:-$SP/full.log} | tr '\n' ' '; echo; grep -E "^not ok" ${LOG:-$SP/full.log}; true
