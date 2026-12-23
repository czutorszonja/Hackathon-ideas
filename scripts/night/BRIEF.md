# Brief: decorate the marketplace garments so they look like their pictures

SZUGAR Studio (a website) shows 60 marketplace designs on a 3D figure. Each design has an AI-made picture. The founder wants the real 3D garment to look as good and as close to that picture as possible: "I'd rather not have it on the website than have it look badly done, generated, or not really textured." Taste: cool, expensive, well-cut, real cloth. You decorate one group. Nobody can answer questions: decide yourself.

## Where you work
- Your own copy of the project: `KIT/<group>` (a git worktree on branch `wip-<group>`), served at your own port. KIT = /tmp/claude-0/-home-user-hackathon-ideas/1e72008d-ef22-58fa-9114-36199cf6f909/scratchpad/deco
- You may change ONLY your own recipe file(s) in `studio/js/decor/`. Do not change decor-kit.js, decor.js, decor-cloth.js, preview3d.js or anything else; put helper functions you need at the bottom of your recipe file. If the kit has a real fault that blocks you, describe it in your report (file, line, suggested fix) and work round it.
- Read first: `studio/js/decor-kit.js` (the tools, all of it), `studio/js/decor-cloth.js` (CLOTHS), `studio/js/decor.js` (recipeFor, shaped, gathered, grained, dressing), and the finished examples: `aisle`, `overture` (tops.js), `meadow`, `cherry` (sleeves.js), `amarena` (skirts.js).
- Facts per design (name, cut, fabric, finishing, which AI picture): `KIT/ref.json`.

## Taking pictures (the only way to judge)
`bash KIT/shot.sh <port> KIT/out/<group>/<any-name> id [id ...]` writes `pair.jpg` there: AI picture | front | turned 28 degrees, one row per design. 1 to 3 designs per call, about 10 s each. LOOK at it with the Read tool every time. Console errors are printed. Close-up: `python3 -I KIT/zoom.py KIT/out/<group>/<name> KIT/out/<group>/z.jpg id-0:x0,y0,x1,y1 id-28:...` (pictures are 1200 x 2010 px; body piece roughly x 300-900, y 330-960; skirts y 700-1350; trousers y 700-1860; sleeves x 60-1140, y 300-1380). At most 3 browsers run at once over all helpers: the script waits its turn; never start a browser another way. Never overwrite or delete other folders. Disk is short: reuse the same output names, and do not copy the project.

## How a recipe works
`id: { cloth, shape, gather, grain, deep, print, art, build }`, all optional.
- `cloth`: one of CLOTHS (cotton, drill, denim, wool, jersey, velvet, brocade, silk, satin, nylon). By default it follows the design's fabric; set "satin", "velvet", "brocade" when the picture shows that.
- `shape`: moves the cloth: `[flare({...})]` (skirts), `[puff({...})]`, `[bell({...})]` (sleeves), `[legs({...})]` (trousers); or a function of the part's kind. Fullness is what makes most designs look right: compare the outline with the picture first. You can write your own mover in your file: `(p, kit) => newPoint`, smooth, never moving the seam where the piece joins the next one, never into the body.
- `gather`: `{ top, end, k, all }` fine folds running from the upper seam and the lower seam, in cm.
- `grain`: print direction for a skirt: `{ round: 0.8 }` = cut as 0.8 of a full circle, `{ straight: r }`.
- `print`: a repeating pattern drawn in cm. `art`: artwork placed on the garment (front, back, or both), drawn in cm with the figure's own coordinates; `relief` makes it stand proud.
- `build(k)`: real 3D trims: lace, frills, bows, buttons, cords, ropes, zips, buckles, bands, fringe, lay() panels and pockets.
- `draw.sewn / petal / poppy / bud / sewnLeaf / stem` draw embroidery thread by thread: always prefer them to flat shapes. `draw.seam` for cut lines, `draw.dashes` or `seam(..., {top: colour})` for topstitching. `k.flutter`, `k.vee`, lace mats `{ lace: colour, scallop, deep: cm }` for lace.

## Quality bar
1. Outline and fullness like the picture; 2. cloth looks like that cloth (not flat, not plastic); 3. the main detail is there, at the right size and place, crisp close up; 4. nothing floats, pokes through, flickers, has spikes, black gaps or stretched texture; 5. trims sit flush: no bulky joins, no sticking-out tabs; 6. good from the front AND turned.
The colour is the visitor's own (it can be changed), so tint from the cloth: use mat "cloth" for self-fabric parts, and leave the base colour alone. Do not copy pixels from the AI pictures: draw everything in code. No logos, no brand names.
The mannequin stays plain and abstract. Keep it light: a design should not take more than about 0.3 s extra to build, and not more than about 60,000 extra triangles.
If a design still does not look good after about 5 honest tries, keep only the parts that do look good (cloth, folds, seams), and list it as "plain".

## Order and saving
Work through your designs; first all of them quickly to a decent state (cloth, fullness, main detail), then a second pass on the weakest. Commit on your own branch after every two or three designs: `git add -A && git commit -qm "<what>"` with these two lines at the end of the message:
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_015wFt18YmFZR39V65D3BeMQ
Do not push, do not merge, do not touch other branches. Stop when all are done, or at 03:15 by `date`, whichever comes first.

## Report (short)
One line per design: good / fair / plain, and what is still off. Then kit faults you found, with the suggested fix. Last: the final commit id. Also leave final `pair.jpg` sheets of all your designs, 3 per sheet, in `KIT/out/<group>/final-1`, `final-2`, ...
