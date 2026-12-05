# Founder-facing fix list (from 07:36 UTC homepage check, after wave 3)
- Home hero/How-it-works stills still show procedural chrome wrap: re-render stills from the prepared Blender drape once 4A lands.
- Orbit teaser on home uses the old cool-grey look on the old figure: off-brand next to Lode; swap to a Lode-era look or re-render, and it shows blank on phone at first paint (lazy image, check placement).
- Mannequin reads cream, not medium tone (5A).
- Silver mini reads pale grey; matte reverse shows no change.

# Orchestrator notes from C1 progress shots (22:46 UTC) — for judges / fix wave
- Sleeves: shoulder still puffs above the shoulder line; white/dark speckled edges along sleeve silhouettes (outline/aliasing or face leak); dark sliver at sleeve inner edge.
- Look title stays "Tee + mini" after adding sleeves and midi length: must follow the naming rule (lookName) live.
- Pieces list says "Black face"; palette name is Ink.
- Mini + midi: check the 36 cm join reads as a seam with visible zip tape ("Show joins" exists; joins should be visible by default per scope).
- (00:30, C2C phone montage) Ink long sleeves render brown/olive next to the Ink crew top and mini: sleeve material/colour or lighting mismatch; Ink must match across pieces.
- Pieces-apart works and labels pieces; keep. Hint bubbles "Long sleeves attaches here" grammar: "attach here" or "zips on here".

## From C2 grid (03:05)
- Waistcoat row naming is inconsistent: "Waistcoat mini/pencil/midi dress" but "Sleeveless playsuit/jumpsuit". Pick one ("Waistcoat …" throughout).
- Waistcoat + trouser looks show a visible crotch seam/fold line in camel; check it reads as a seam, not a crease.
- Every grid row except the waistcoat is Ink; consider varying colour across rows so the grid shows the palette (one accent only).

## From C3 previews (03:55)
- Home hero tee: cap sleeves still puff/scallop at the shoulder; must sit flat (founder-notes item 1 still open).
- Pipacs card text repeats itself: "Fits the SZUGAR capsule: zips onto your crew top's cap" and "Zips onto any bodice". Keep one line. "Reverses to ink" should be "Reverses to Ink".
- Pipacs model tops also show puffed shoulders above the zipped sleeves.
- Mannequin face: dark band at the chin/jaw in the hero render.

## From C3 committed shots (04:47)
- Create panel still says "Black face" (C4B copy sweep is meant to change it to Ink; verify). The placeholder "make it black" should become "make it Ink" or another capsule colour.
- Long-sleeve top: the shoulder is still puffed and there are faint speckled seam lines on the upper arm near the sleeve join.

## From C4A evidence (05:40)
- Shoulder (after C4A): the puff is smaller, but a small peak/notch remains at the shoulder point where the cap meets the bodice, worst in the three-quarter view. The Ink side view shows the sleeve cap as a squared block. The fix wave should round it to a smooth set-in line.
- Trousers: clean, two separate legs, no pouch. Good.

## From C4 committed shots (06:30)
- The placeholder still says "For example: make it black". Change it to "make it Ink" or "zip on a midi length".
- The hint still reads "Long sleeves attaches here"; it should be "Long sleeves attach here" (plural).
- The Pieces apart cap-hem zip outline draws as a jagged zigzag (lightning shape) at both shoulders. It should be a smooth ring like the skirt hem joins.
- The prepared-example note says "ink face out"; it should be "Ink face out".
- Camel wide-leg jumpsuit and Camel bermudas look good. The Oxblood waistcoat reads properly burgundy.

## From C5 shots (07:22)
- Final 47 grid: the waistcoat naming is still inconsistent ("Waistcoat … dress" vs "Sleeveless …"), and rows 1–5 are all Ink (no palette variety). Both still open.
- Kavics: "Ink wide legs" reads almost the same as "Ink slim ankle legs" in the card render at this size. The wide hem should read clearly wider.
- Kavics two-tone looks (Camel shorts + Ink legs) demo the modular idea well. Keep them.
- Evening waistcoat still (Oxblood + Ink pencil) looks right.

## Judge coverage check (08:13)
The judge reports (capsule-artdirector.md 6.5/10, capsule-ux.md 7/10) cover shoulder, the "make it black" placeholder, "attaches", chin and wide legs. They do NOT cover the following, so these go to my follow-up fix-up after the workflow:
- the jagged/zigzag cap-hem zip outline in Pieces apart;
- the waistcoat row naming ("Sleeveless …");
- colour variety across the 47 grid;
- "ink face out" lowercase in the prepared-example note.
Also from the swap sheet: incoming legs show mid-tone grey/olive during the zip-on fade. Fine as a fade, but check that it doesn't read as a wrong colour.

## From CFA evidence (09:57)
- Midi dress: the side and back views are cleaner and the hem has soft flutes. A slight shoulder peak is still visible in the front view. Re-check after the CF close.
- CFA left open: the head "hood" shading is only partly fixed, and render-pieces was not run (piece renders may be stale).

## FU1A evidence (13:47)
- The shoulder is still not solved: the before/after crops (fu1a/s-sh-a15.jpg) show the same peak/notch where the cap meets the bodice on Ink and Pearl. The Pipacs Ink caps still puff. Expect verify to keep it open for FU2. If FU2 also fails, consider a different approach: drape the crew-top cap as a true set-in sleeve head (continuous surface from bodice to cap), not a separate cap mesh tucked under.
- FU1A also changed the naming/grid in capsule.js (overlapping FU1B's ownership). The integrator must keep FU1B's version (Pearl lone tops, alternating Ink/Camel lone lowers, Waistcoat names). Check the merged grid.
- Wide legs on the Kavics card now read wider than slim. Good.

## verify:FU1 (15:30)
10 items still open (18 closed): the shoulder peak, puffed caps on Pipacs/Kavics cards, the chin/jaw band and head hood, ticks on the Pearl shoulder seam, boxy mini/pencil, the neck-point notch, the A-pose, a balloon pump heel, "Tee + mini" listed twice in Your looks, and the brief line on a reopened look. FU2A/FU2B are running. These persistent garment items (shoulder, chin, mini) have now survived 4 rounds. If FU2 doesn't close them, run a focused workflow with a different approach: N independent attempts in worktrees judged by renders (judge panel), not one more incremental tweak.

## FU2 committed (452b147, 16:23)
- Head/jaw: fixed (the shading is even).
- Shoulder: still a corner/shelf where the cap meets the bodice (FU2/01). NEW and worse: with sleeves on, a dark gap band shows between the cap hem and the sleeve top (skin or shadow visible through the join) in the FU2/01 "sleeves-on" crop. The sleeve must zip flush to the cap with only the thin tonal tape visible.
- Pencil/knee: slightly softer, but the hem corners are still square-ish.
