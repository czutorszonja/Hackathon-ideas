# Night handover (23 December)

For the session that starts at 4:55. The newest commits on `wip/decor` and `feat/one-studio` show how far the work has got. The session before you stops at 4:45, so start at once. If a commit that is not yours arrives on one of these branches while you work, stop and leave the rest to that session.

## Rules
- The decoration must not go on the live site (`main`) until the user has seen the pictures and said yes.
- `main`: fast-forward only, never force-push, and only after the tests pass. The new mannequin may go live once verified; the decoration may not.
- Do not ask questions during the night. Aim to finish by about 9:45.
- The reference pictures the user sent are other people's: never commit them.
- The mannequin stays a smooth display figure.

## What the user asked for on 23 December, just after midnight
- "I don't want to see these bulky attachments. I want to see them being smooth in all of the garments." The joins (zip tape and pull, waist tabs and buttons, hem rolls) must lie flat.
- Before decorating, make sure that the garments fit the mannequin.
- The homepage: every section should fill the page, edge to edge, one at a time. Now it is only made smaller, with an edge round it.
- The homepage section "what the agents do" looks machine-made and unfinished (boxes inside the same boxes). Design it again.
- Check that every homepage section is still true and relevant. "12 pieces, 47 garments" makes the site sound smaller than it is.

## Step 1: the mannequin and the fit (branch `feat/one-studio`)
The body now has a real one's shape (`studio/js/body-sections.js`, from MakeHuman, CC0). Sleeveless armholes, shorts and the plain skirt's waist follow it.
Still to do:
1. Finish the checks that hold old measurements (`closeup2-repair2`, `closeup4-back-side-line`, `body-back`, `preview3d`, `stage-api`), then run the full suite.
2. Look at every kind of garment on the body from front, side and back, marketplace pieces included.
3. Put the script that makes `body-sections.js` in `scripts/body/`, and add the MakeHuman credit beside the other credits.
4. Take the figure photographs again: `studio/media/looks`, `studio/media/hero`, and `*-fitted.webp` in `studio/media/collective`.
5. Fast-forward `main`, then check the deploy and the live site.

## Step 2: the decoration (this branch, `wip/decor`)
Bring `feat/one-studio` into it first. Code: `studio/js/decor-kit.js`, `studio/js/decor.js`, `studio/js/decor/{tops,sleeves,skirts,trousers}.js`. Compare with the AI pictures: `node scripts/collective-photos/compare.cjs <address> <out.jpg> id,id`.
1. The cloth look first, on three garments: `aisle` (top), `amarena` (skirt), `meadow` (sleeves). Known faults: flat, plastic cloth; gingham direction and size on the lower skirt; braid and lace too small; folds too shallow; poppies need more leaves.
2. If it honestly looks good, go on by group: tops, sleeves, skirts, trousers. If it does not, stop, leave the site as it is and say so.
3. Add the guard for slow computers in `preview3d.js` `tick()`: if frames stay slower than about 100 ms for 2 seconds, let the sway settle.

## The morning report
Short: photos beside the AI pictures, what is done, what is not, and one question: put it on the website?

## Tools
Helper scripts are in `scripts/night/` (remove the folder before anything from this branch goes to `main`): `hip.cjs`, `arm.cjs`, `tee.cjs`, `join.cjs` and `body.cjs` photograph the garments on the mannequin, `full4.sh` runs all the tests. Use at most two browser pages at once.
