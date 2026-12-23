# Night handover (23 December)

For the session that starts at 4:55. The newest commits on `wip/decor`, `feat/one-studio` and `main` show how far the work has got. The session before you stops at 4:45, so start at once. If a commit that is not yours arrives on one of these branches while you work, stop and leave the rest to that session.

## Rules
- The decoration must not go on the live site (`main`) until the user has seen the pictures and said yes.
- `main`: fast-forward only, never force-push, and only after the tests pass. The new mannequin and homepage (`feat/one-studio`) may go live once verified; the decoration may not.
- Do not ask questions during the night. Aim to finish by about 9:45.
- The reference pictures the user sent are other people's: never commit them.
- The mannequin stays a smooth display figure.

## Where things stand (02:05)
1. **Mannequin, fit and smooth joins** (`feat/one-studio`): done, all photographs taken again. Full test run on it is under way. Left: judges' check, fast-forward `main`, check the deploy and the live site. If `main` equals `feat/one-studio`, this is finished.
2. **Homepage** (`feat/one-studio`): done and looked at; goes live together with 1.
3. **Decoration** (`wip/decor`): the cloth engine is good (velvet, satin, denim, embroidery, lace, braid). Five helpers each write one recipe file until 03:15, on branches `wip-tops-a` (`studio/js/decor/tops.js`), `wip-tops-b` (`tops2.js`), `wip-sleeves`, `wip-skirts`, `wip-trousers`. If those files are already on `wip/decor`, they are merged. Left after that: look at every design at card size and close up beside its AI picture, a second pass on the weak ones, keep a list of those that stay plain.

## Checks for the decoration
Turning a piece over, choosing another colour, Pieces apart, the chat without a key, a phone-size page, a slow computer (the sway comes to rest: `tired` in `preview3d.js`), `node --test studio/tests/decor.test.mjs`, then all tests.

## The morning report
Short: photos beside the AI pictures, what is done, what is not, and one question: put it on the website? If the user says yes: the marketplace shows the real photographs instead of the AI pictures, and the text about AI pictures changes with it (`studio/js/market.js`, `#mk-key` in `studio/index.html`, `docs/brand.md`, `scripts/evidence/images-index.mjs`, `studio/tests/collective.test.mjs`, credits for the CC0 Poly Haven scans in the README, `DEVPOST-FORM.md`).

## Tools
- All tests: `bash scripts/night/full4.sh <repo folder>`. They need the starter kit: clone `cognizant-ai-labs/agentic-web` from GitHub into a folder outside this repository and set `AGENTIFY_SKILL_DIR` to its `skills/agentify-website` folder. After changing `site-actions.js` or the `.hocon` file: `node scripts/set-origins.mjs local`.
- Pictures: serve `studio/` with `python3 scripts/night/cors.py studio 8084`, then `node scripts/night/snap.cjs <out folder> id,... ` options in the file (`--yaws 0,35,145 --scale 2 --url http://localhost:8084`), `zoom.py` crops, `pair.py` puts a photo beside the AI picture. `BRIEF.md` is what the helpers were told. The scripts hold paths of the old session: change them.
- `facing.mjs <studio folder>` counts points of the cloth that face the wrong way (pale patches).
- Remove `scripts/night/` and this file before anything from this branch goes to `main`. Use at most two browser pages at once.
