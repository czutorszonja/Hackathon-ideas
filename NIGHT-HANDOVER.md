# Night handover (23 December, 04:30)

For the session that starts at 4:55. The session before you stops at 4:45. If a commit that is not yours arrives on one of these branches while you work, stop and leave the rest to that session.

## In one line
The night's work is done. What is left is small (list below), then the morning report. Do not start new features.

## Rules
- The decoration must not go on the live site (`main`) until the user has seen the pictures and said yes. No answer is not a yes.
- `main`: fast-forward only, never force-push, and only after all tests pass on that exact commit.
- Do not ask questions during the night.
- The reference pictures the user sent are other people's: never commit them.
- The mannequin stays a smooth display figure.

## Branches
| Branch | What it is | State |
|---|---|---|
| `main` = 206df10 | live | Mannequin, fit, smooth joins, homepage, Pieces apart for marketplace outfits. 964 tests, 0 failures. Contains everything from `feat/one-studio`. |
| `feat/one-studio` = 206df10 | live + three small fixes, no decoration | Better first suggestion in the chat; the Pieces apart tag uses the same name as the list; a skirt's edge under a long top is smooth when the pieces come apart. Published at 04:44 after all tests passed. |
| `wip/decor` | the decoration, with the night tools | Do not publish this one. |
| `ready/decoration` | the decoration, ready to publish: no night tools, no AI pictures | Publish this one if the user says yes: `git push origin ready/decoration:main` (a fast-forward). Test result: see the end of this file. |

## What was done and checked
1. All 59 marketplace designs have their finish: prints, embroidery, lace, braid, velvet, satin, denim. The marketplace photographs are of these garments.
2. Checked by eye: every design front and back beside its AI picture; 30 mixed outfits front and back; recoloured; turned over; Pieces apart; phone page; the chat without a key from suggestion to partner shop.
3. Comparison boards: `scripts/night/morning/` (compare-16, compare-all-1, compare-all-2). The user has been sent an earlier set, before the satin shine.

## Still only fair
Heirloom and Chapel lace is flatter than in the AI pictures. The slit of the Opera maxi has a plain front edge. Not checked: a slow computer, and how long a decorated piece takes to appear on a quiet machine.

## Left to do
Nothing until the user answers. The morning report went out on 23 December at about 05:00 with the three boards and the question. Checked just before: the boards match the current photographs exactly, the live site is `main` = 206df10 (only the shop addresses differ, as they should), and `main` can fast-forward to `ready/decoration` = dc8cf3f. The tests were not run again: no code has changed since they passed.

## The morning report
Short: the boards, what is done, what is only fair, and one question: put the decorated garments on the website? After a yes: publish `ready/decoration`, check the live site, then take the form pictures from the live site with `node scripts/night/form.cjs <folder> https://szugar-studio.pages.dev 2` (they must show the real address of The Remnant Room, not a local one).

## Tools
- All tests: `bash scripts/night/full4.sh <repo folder>`. They need the starter kit: clone `cognizant-ai-labs/agentic-web` from GitHub into a folder outside this repository and set `AGENTIFY_SKILL_DIR` to its `skills/agentify-website` folder. About 12 minutes.
- Pictures: serve `studio/` with `python3 scripts/night/cors.py studio 8084`. Marketplace photographs: `STUDIO=http://localhost:8084/ node scripts/collective-photos/shoot.cjs <out> 0 1 [ids]`, `python3 scripts/collective-photos/sheets.py <out>`, `node scripts/build-collection.mjs`, `node scripts/evidence/images-index.mjs`. Boards: `python3 -I scripts/night/board.py . scripts/night/morning/names.json scripts/night/morning`.
- The other scripts here hold paths of the old session: change them. Use at most two browser pages at once.

## Test result for `ready/decoration`
- 9a643d4: 969 tests, 968 pass, 0 fail, 1 skipped (04:26).
- dc8cf3f (the same plus the smooth edge, the version to publish): 969 tests, 968 pass, 0 fail, 1 skipped (04:36). Judges' check passes on it.
