# SZUGAR hero and Puzzleware build plan

Written 3 Dec 2026 for branch `feature/hero-puzzleware` (`31b6157`, which is main plus the preview-deploy change).
Sources: `scratch/hero/BRIEF.md` (the main brief) and `scratch/hero/BRIEF-UX.md` (the founder's added brief on the website), plus four investigations under `scratch/hero/understand/`:

- `compare/`: main against the luxe work, on the same figure, garment, angle and light.
- `trace/`: one design request traced end to end through the code.
- `drape/`: a working Blender cloth prototype of the wrap.
- `ux/`: a first-visit audit of the site.

The Impeccable critiques and the brand revision in `scratch/hero/ux/` are also inputs.

The founder's priority order sets the build order:

1. One beautiful garment that hangs convincingly.
2. A real Puzzleware transformation that visitors can operate.
3. A clear editorial website.

The full journey (home, then sample, then create, attach, reverse, remove, compare, then your own brief) is built before any polish.

---

## 0. Decisions on one page

| Question | Decision |
|---|---|
| Hero look | **Lode**, an asymmetric silver mini dress in three pieces: the **Lode bodice** (A), the **Lode mini base** (B) and the **Lode wrap** (C). |
| Where the wrap attaches | On a new **wrap zip**: a curved line on the skirt base. Its lowest point is 3 cm below the hip line on the gather hip; it rises to 6 cm below the waistline at the opposite side seam. The existing hem join (`skirt-length`, 30 cm below the waist) stays as it is, so every existing skirt length still zips on. Reason: a hem-ring join lies 2.7 cm below the crotch, so a gather there sits on the thigh, not the hip. The prototype drape on the curved zip already shows folds radiating from the hip, with no cloth inside the body. |
| Zip's job / clasp's job | The **zip** attaches and detaches the wrap and carries its weight round the whole base. The **clasp** is a removable branching silver plaque. It snaps through the overlap at the low point and holds the two wrap ends plus the lifted front edge. That pick-up is what makes the diagonal pull. It also covers the zip's box and top stop, so it stays on the mini as the end of the curved seam when the wrap is off. |
| Fullness | Two prepared levels on the wrap's cut top edge: **shallow** (1.3 × zip length) and **deep** (1.6 × zip, with a 30 cm pick-up instead of 26). The folds mass within about 12 cm of zip either side of the clasp. |
| Reverse finish | Side 1 is **silver lamé**, fluid with liquid highlights. Side 2 is **graphite satin** (#2B2A2E, crepe-back, low sheen), so folds still read. The bodice and base are reversible too (silver / graphite), but the demo reverses only the wrap. Polished hardware (the clasp and zip pulls) is mirror metal, which keeps three distinct material behaviours. |
| Finished join, wrap off | The wrap zip lies under a 1.2 cm self-fabric piped flap. On the mini it reads as one curved seam from the wearer-right waist to the wearer-left hip, ending in the clasp. The base hem is finished with a 2.5 cm **lip** that hides the hem zip. The bodice laps the base waistband by 4.5 cm (the waistband plus 1 cm) and is held by four hidden snaps, so the mini reads as one dress. |
| Smallest Fit Standard addition | `JOINS["wrap-zip"]` (sided), `MODULE_KINDS["wrap-extension"]`, `optionalJoins` on `skirt-base`, an optional `hemLipCm` on skirt bases, and an optional `waist-lap` snap rule. `canJoin` also refuses a mismatched wrap side. Nothing existing changes meaning, and all four `standard.js` copies change together. |
| Drape | Blender cloth is simulated offline, giving 4 quantised GLBs (left/right × shallow/deep, about 110–135 KB each). They are baked on the Studio's own display figure (175 / 87 / 65 / 93, hipDepth 20, in its A-pose with a 7 cm heel) over the drafted base. Each loads in place of the ring-built mesh. Band, join ring and fit check stay procedural. |
| Measured visitors | The prepared drape is shown only on the sample figure, labelled "Concept on the sample figure". On any other body the pattern and fit are computed for the visitor, and the 3D wrap is the nearest prepared drape conformed to their base. It is labelled "Drape approximated on your measurements", with a "See it on the sample figure" switch. Per-band bakes (A–F) are a stretch goal. |
| Assembly | Each piece has a stable `uid`, its own `faceOut`, and a place either on the figure or on the "Available pieces" shelf. One page API (`page.assemble`) serves the UI and the assistant: attach, remove, swap, reverse, undo, save and open. Every rule and every refusal reason comes from one module, `assembly.js`, built on the standard's `canJoin`. Assembly changes have their own undo stack, separate from design versions. |
| Styling vs design | Attach, remove, swap and reverse are **styling**: they change how the existing pieces are worn. Gather side and fullness are **design edits** that make a new version, because the Lode wrap has anchors on one hip only. The assistant always says which kind of change it made and which side (wearer-left or wearer-right). |
| Display figure numbers | Keep the code's **175 / 87 / 65 / 93, hipDepth 20**, and fix the comments that say 173 / 88 / 69 / 95. All prototype drapes and compare renders already use these numbers. On this figure the top falls in band B (bust 87) and the skirt pieces in band A. |
| Luxe work | Carry it from the working copy `scratch/luxe/studio/`, not from `origin/wip/luxe-proof`, which is older. Order: (1) stage, light, camera, finishes and preview API; (2) mannequin, with real fixes (no loosened tolerances); (3) garment geometry, every luxe branch behind `ctx.luxe` and with the regressions fixed. Do this before the hero touches `garment-mesh.js`. |
| Website | Two views: an editorial home, and a single-screen creator (figure, brief and "Pieces in this look" together). One interface family, **DM Sans** (BRIEF-UX §5). A display face is deferred, and if one is added later it is only for look names, after founder approval. Warm ivory ground and a mid warm-grey stage for silver separation. One "Ask" entry. Provider setup appears only when a visitor sends without a key. |
| No-key demo | `?sample=hero` opens a clearly labelled **Prepared example**: page code drives the same site actions the assistant calls, from a script stored in the deployment. The runtime mock LLM is not used. |

---

## 1. What exists (from the investigations)

- **The tube look**, diagnosed in `drape/` and `trace/` (`garment-mesh.js buildSkirtLength`):
  - Every skirt row is a level horizontal ring at one height, so cloth can move only in or out within horizontal planes.
  - Folds are one fixed angular wave per column, in the same phase on every row. That gives even vertical flutes starting at the join, never at an anchor.
  - There is no gravity, only a cap on ring circumference.
  - An asymmetric hem is clipped from a symmetric tube.
  - The wrap flap is the same grid pushed out 0.45 cm.
  - More smoothing or better materials cannot fix this. The hero wrap needs real draped geometry.
- **Blocking bug.** `studio/js/garments/skirt.js:969` sets `rings[0].circ = g*J`, with g = 1.5 for `folds: "gathered"`. Any gathered skirt length therefore reports "won't zip on (171 vs 114 cm)" and is drawn as a hoop hanging below the base. The luxe copy has the same bug.
- **Promise gaps for the hero.** The vocabulary has no gather side, no fullness amount, no clasp or hardware, no per-piece reverse, no base hem finish and no waist join. "Peplum, cowl" are routed to `brief.construction` as text. Edge strips always use the side-2 colour, so a "clean neckline" shows contrast piping. A removed designed piece cannot be found again. Faces turn out for the whole outfit at once.
- **Luxe work** (from `compare/`):
  - Big gains from the stage, light, camera, figure and lamé. The garment geometry fixes are good (seamless waist, no slivers, crotch bridge), with regressions: chrome princess piping on matte, a rippled strapless edge, no underarm scoop, and hidden CB zip and join bands.
  - 11 tests fail with the luxe js: 7 come from the `STARTER_MEASUREMENTS` change and 4 from `mannequin.js` (waist ring 73.57 against 72 ± 1.44, and a 0.40 cm sleeve intrusion in the walk).
  - The luxe finishes are unreachable from the vocabulary.
  - Display mode (`opts.display || 'luxe'`) is fixed when the preview is created.
- **Drape prototype** (`drape/`):
  - 6 bakes with 0 vertices inside the body or base, median edge stretch 1.000, 91–105 s per variant on 4 cores.
  - Weak points: a crumpled knot at the clasp, micro-wrinkles, shallow and deep only moderately different from the front, and a strapless bodice used in the bakes.
  - Gotcha: calling `applyMatrix4`/`scale` on quantised int16 positions collapses the mesh. Put transforms on the `Object3D`, or dequantise first.
- **Website** (from `ux/` and the Impeccable critiques):
  - One 16,603 px document. The creator starts 9,469 px down, and there is no brief field in the creator. Typing happens in the assistant chat, about 5,400 px below the figure.
  - "Try a sample brief" does not exist. Every design action without a key ends at an API-key form.
  - Typography is Unbounded, Space Grotesk and Source Code Pro, with grids, holo rules, step badges and uppercase pills.
- **Budgets.**
  - The front agent's first model call is 15,483 characters against `CALL_BUDGET` 16,000 with a required margin of 300, so only **217 characters are free**.
  - Front-agent instructions are near the 4,950 cap.
  - New agent capability must therefore come from merging and shortening tool descriptions, with design detail moved into the `start_design` guide and knowledge files. Those are tool results and do not count towards the per-call budget.

---

## 2. The hero outfit: Lode

### 2.1 Composition (art direction, read from the references)

- **Spiral diagonal.** The one-shoulder neckline runs from the covered **wearer-right** shoulder down to under the **wearer-left** arm. The wrap's curved seam runs the same way, from just under the bodice at the wearer-right side down to the **wearer-left** hip, where the gather and clasp sit. The eye travels shoulder, then waist, then gathered hip, then the falling opening. This borrows the Sacred Tech board's one-shoulder wrap gathered to one hip, and the silver dresses' curved lines round bust, waist and hip.
- **Metalwork.** One clasp only: a tapering three-branch plaque about 5.5 × 3.5 cm, 0.25–0.6 cm thick, with polished rounded edges and open negative space between the branches. It borrows the eyewear's changing thickness and the dresses' branching, without copying either.
- **Volumes** (from the Y3K board and the silver collage): a fitted, held bodice and a crisp short base against a fluid wrap that falls under its own weight. Even in matte grey you can tell what holds its shape and what falls.

### 2.2 Module A: Lode bodice (fitted one-shoulder)

- **Cut.** Fitted (bodycon) one-shoulder bodice: the existing vocabulary `asym.side` plus `neck.strapless: true`, covered shoulder on wearer-right, `body.closure: "back-zip"`. P2 confirms which side `asym.side` names and sets the hero accordingly.
- **Neckline.** A clean neckline: self-faced, rolled 2 mm to the inside, with no contrast strip. This needs the new `edges: "clean"` face option. The bare-side underarm keeps the luxe underarm scoop and no slivers.
- **Hem.** Lowered so the bodice laps the base waistband by 4.5 cm (the 3.5 cm waistband plus 1 cm). The bodice hem therefore sits at waist − 4.5 cm.
- **Entry and exit.** A CB reversible separating zip with a two-sided pull (an existing closure). Side lacing over the underlay stays as the size adjuster, tone-on-tone and shown only in workshop display.
- **Waist join.** Four hidden no. 2 snaps: balls on the bodice facing, sockets on the base waistband 1.5 cm below its top edge, at CF, CB and on both front princess lines (clear of the side button tabs). The CF/CB pair stops the bodice rotating; the princess pair stops the hem lifting when the wearer sits. This is the "resolved waist join", and the look reads as one dress.
- **Joins it offers.** A sleeve join on the covered side only (existing rule).
- **Faces.** Side 1 silver lamé (bonded, so it holds); side 2 graphite satin.

### 2.3 Module B: Lode mini base (short skirt base)

- **Cut.** The existing skirt base: waist to the hem join 30 cm below the waist, at circumference J (band A: 104 cm).
- **Finished hem.** Both layers run **2.5 cm past the hem zip line** (`hemLipCm: 2.5`) and are bagged separately. The zip teeth hide between the two lips on both faces, and any standard skirt length zips in between them. The finished mini length is 32.5 cm from the waist. On the display figure the hem is at y 76.5, 5 cm below the crotch. J and the 30 cm join line do not move.
- **Wrap zip.** A curved line, lowest at hip − 3 cm on the gather side, 22° from the side seam towards CF, rising to waist − 6 cm at the opposite side seam. That leaves 1.5 cm of clear base under the bodice hem.
  - It is a reversible separating zip, no. 5. The base tape runs the whole way round, starting and ending at the low point.
  - With nothing attached it lies under a 1.2 cm piped flap, so it reads as one curved seam.
  - Its length is fixed per band from the drafted base (band A is about 98 cm; see §3).
- **Entry and exit.** A 16 cm invisible zip with a two-sided pull at the gather-side seam, from the waist down to 4 cm above the wrap zip line. The button-tab waist adjusters stay at both sides.
- **Clasp seat.** A hidden snap pair at the wrap zip's low point. The clasp plaque snaps on there whether the wrap is on or off.
- **Faces.** Side 1 silver lamé; side 2 graphite satin.

### 2.4 Module C: Lode wrap (detachable, reversible)

- **Cut.** One panel, a 7° cone sector, with its exact flat pattern produced by the drafter (P2) and matching the Blender pattern (P3).
  - **Curved top edge:** 1.3 × zip (shallow) or 1.6 × zip (deep). On band A that is about 127 or 157 cm, gathered onto the zip tape the way gathers go onto a waistband. Zip notches every 10 cm.
  - **Lengths below the zip:** 55 cm at the clasp, 66 cm at the front, 72 cm at the far side, falling from about knee height at the front opening to mid-calf at the back of the far side.
  - **Pick-up:** a loop on the front free edge, 26 cm (shallow) or 30 cm (deep) below the top, lifted to the clasp.
  - The panel is cut symmetric about the clasp line (see Reversal).
- **Anchoring.**
  - The whole top edge zips to the wrap zip, which carries the weight and spreads it round the base.
  - The gathers are concentrated in the 12 cm of zip either side of the clasp. They are finished with 3–4 stitched pleats closest to the clasp, so there is no crumpled knot.
  - The clasp holds the overlapping ends and the pick-up. That pull is what turns vertical curtain folds into the diagonal swag.
- **Where the weight hangs.** From the whole zip ring. Most of the extra cloth, and so most of the load, is in the 24 cm round the gather hip. The clasp takes only the pick-up's share.
- **Putting it on and taking it off.** Start the zip at the clasp point, close it right round (front, far side, back, home), then lift the pick-up loop and snap the clasp plaque through both ends. To take it off, reverse those steps. In the UI, removing the wrap is the action "Zip off the wrap".
- **Reversal (physical reasoning, to be checked on a toile; see §2.6).** Turn the panel over. The same end starts at the clasp and the zip closes in the same order. With a reversible no. 5 zip (symmetric teeth, two-sided pull), the zip engages from either face. Because the panel is cut symmetric about the clasp line, the hem shape, opening and pick-up position stay the same, so only the face changes. The pick-up loop is sewn on both faces. The clasp unsnaps and goes back on the new outer face. In the 3D view a reversed wrap is the same mesh with its front and back materials swapped, which is exactly what the zip order predicts.
- **Faces.** Side 1 silver lamé; side 2 graphite satin.

### 2.5 The three ways, plus two design edits

1. **Mini (A + B):** silver one-shoulder mini with a curved seam ending in the clasp at the wearer-left hip, clean neckline, lipped hem. It reads as complete.
2. **With the wrap (A + B + C):** longer and asymmetric, with a diagonal top line, folds radiating from the left hip and an opening falling from the clasp. The silver mini shows through the opening.
3. **Wrap reversed:** the same cut and attachment with the graphite satin face out. The bodice and base stay silver. The clasp is on the new outer face.

Design edits, which make a new version recorded in the look history:

- **"Move the gather to the other hip"** (silhouette level). The wrap is recut as a mirror image and the base's wrap zip moves to the other hip. The neckline is kept, so the shoulder and the gather end up on the same side; the assistant says so.
- **"Deepen the folds"** (proportion level). Shallow becomes deep. Asked again when already deep, the assistant answers: "This is the deepest prepared drape. Deeper fullness can be drafted, but it cannot be shown as draped on screen yet."

### 2.6 Physical caveat

The trace agent argued that turning a piece over mirrors its ring direction. The drape agent argued that it swaps which end laps over.

For an open panel whose top edge is laid in the same zip order, the material position of each point along the edge is unchanged. So the hem and overlap stay put and only the face changes, provided the zip hardware is reversible and the cut is symmetric about the clasp.

This is reasoning, not a test. Before claiming it publicly, a 1:2 toile with a real reversible separating zip is needed. The founder can confirm it in minutes. Until then the copy says "Same wrap, second face". It does not claim a tested reversal mechanism.

### 2.7 Names and copy (original, describing what is visible)

| Item | Name | Copy |
|---|---|---|
| Look | **Lode** | "A silver one-shoulder mini. A wrap zips on along its curved seam and gathers to the wearer's left hip under a branching clasp." |
| A | Lode bodice | "Fitted one-shoulder bodice with a clean neckline. Snaps to the mini base at the waist." |
| B | Lode mini base | "Short skirt with a finished lip hem and a curved wrap zip that ends at the left hip." |
| C | Lode wrap | "Fluid silver wrap, graphite satin inside. Zips on all the way round; the clasp holds the gather." |
| Clasp | Vein clasp | "Holds the two ends and the lifted edge. Covers the zip ends when the wrap is off." |
| Faces | Silver face / Graphite face | First reverse: "Same wrap, second face." |
| Sample brief (prefilled, editable) | | "A silver one-shoulder mini with a clean neckline and a short finished skirt, plus a wrap that zips on and gathers to my left hip under a small branching clasp. Graphite satin on the reverse." |
| Design note after Create | | "The gather sits on your left hip, where the zip line dips lowest. The zip carries the wrap's weight all the way round; the clasp holds the ends and the lifted front edge, which pulls the folds diagonally." |

Here "your left" means the wearer's left. The UI says "wearer-left" in piece details and "your left" in conversation.

---

## 3. Fit Standard addition (all four copies identical)

The files that change together are `standard/szugar-fit-standard.js`, `studio/js/standard.js`, `designers/pipacs/js/standard.js` and `designers/kavics/js/standard.js`. `STANDARD_VERSION` goes to `"0.2"`.

```js
JOINS["wrap-zip"] = {
  name: "Wrap zip",
  where: "A curved line on the skirt base: lowest 3 cm below the hip line at the gather hip " +
         "(22° from the side seam towards CF), rising to 6 cm below the waistline at the opposite side seam.",
  sided: true,                 // "left" | "right": the wearer's hip that carries the low point
  hipDropCm: 3, waistDropCm: 6, lowPointDegFromSideSeam: 22,
  circumferenceForBand: (b) => /* fixed by P2 from the drafted base, expected ≈ b.hip[1] + 4 (A 98) */,
  fastening: "reversible separating zip, no. 5, starting and ending at the low point; " +
             "concealed under a 1.2 cm piped flap when nothing is attached",
};
MODULE_KINDS["skirt-base"].optionalJoins = ["wrap-zip"];          // only bases cut with a wrap zip carry it
MODULE_KINDS["skirt-base"].hemLipCm = [0, 4];                      // optional finished lip past the hem zip
MODULE_KINDS["wrap-extension"] = { role: "extension", attachesAt: "wrap-zip", sides: ["left", "right"] };
WAIST_LAP = { lapCm: "waistband + 1", snaps: 4, at: ["CF", "CB", "front princess ×2"], depthCm: 1.5 }; // optional
// canJoin(a, b): unchanged for existing joins; for a sided join also requires a.side === b.side, else
// { ok:false, code:"side", reason:"Wrap zip on the wearer's left and right hips differ." }
```

- **Formula honesty.** The zip measured 98.0 cm on the prototype. P2 measures the drafted base along the line at each band top, picks a rounded formula, and adds a test that every band's drafted line is within ±0.5 cm of it. The prototype's band B and C figures (104.8 and 115.2 cm) came from non-band-top bodies, so they are not the formula.
- **Existing pieces keep working.**
  - The `skirt-length` hem join is unchanged.
  - Existing Pipacs and Kavics bases do not declare `optionalJoins`, so the wrap is refused on them with a plain reason. Their skirt lengths still attach to the Lode mini base between the lips.
  - Every existing preset reports the same fit and join results as before (test).
- **Designer sites.** `renderStandard()` lists joins, so the new join appears in the Pipacs and Kavics Fit Standard sections. P2 checks `designers/_template/tests/shop.cases.mjs` (it matches sleeve-join text only) and keeps it green without editing it.
- **Canonical `canJoin` codes**, mapped to plain words in `assembly.js`:
  - `place`: different joins
  - `band`: different band circumference
  - `side`: wrong hip
  - `missing-join`: base without a wrap zip
  - `slot`: no base for the extension

---

## 4. Drape pipeline

### 4.1 Offline bake (P3)

- **Single source of geometry.** `scripts/drape/export-body.mjs` imports the Studio's own `mannequin.js`, `display-figure.js`, drafters and `garment-mesh.js`, after P1 and P2 have merged. It exports:
  - the mannequin (`DISPLAY_FIGURE`, A-pose, arms 30°, 7 cm heel);
  - the Lode bodice hem and the Lode mini base, as colliders;
  - the base's **built** wrap-zip ring vertices, as pins;
  - the zip spec from `JOINS["wrap-zip"]`.

  If the mannequin or the base changes, a re-bake is needed, and the manifest records a hash of the exported body and base.
- **Simulation.** `scripts/drape/drape_wrap.py` runs Blender 5.3 cloth via the bpy venv:
  - mass-spring, quality 8, collision quality 4, self-collision 0.2 cm;
  - 140 frames; for the first 40 frames a shape key slides the pinned top edge from the flat cone onto the zip line, so the gathers form physically;
  - the pick-up is pinned to the clasp, and the 3–4 stitched pleats are modelled as pre-folded pinned vertices;
  - fabric settings are the prototype's tuned "fluid satin" (mass 0.2, tension 30, compression 40, shear 8, bending 0.6, air 2). They are tuned by eye, not measured; that is written down.
  - Then 2 smoothing passes, decimation to about 7.5k–9.5k triangles, and quantisation (`KHR_mesh_quantization`, no Draco, because the vendored three has no `DRACOLoader`).
- **Variants (required).** `left-shallow`, `left-deep`, `right-shallow`, `right-deep`, on the display figure, lower band A. Deep is re-tuned (ratio 1.6, pick-up 30 cm) so that shallow and deep differ visibly **from the front**. About 4 × 2 minutes on 4 cores.
- **Clasp.** `studio/media/hero/clasp.glb`, an original procedural branching plaque built in Blender: curves with tapered bevels, about 5–15 KB.
- **Outputs** (committed):
  - `studio/media/hero/drapes/wrap-<side>-<fullness>.glb`;
  - `studio/media/hero/drapes.json`, the manifest: version, figure numbers and pose, band, body and base hashes, and per variant: key, side, fullness, ratio, URL, bytes, sha256, zip `{lengthCm, lowY, highY, claspDeg}`, the top-edge vertex list (or a UV rule `v == 0`), clasp position and normal, lengths, QA numbers, sim settings and timing;
  - pattern SVGs under `scripts/drape/out/` (not shipped).
- **QA gates per variant.**
  - 0 cloth vertices inside the body or base; minimum clearance ≥ 0.3 cm from the body and ≥ 0.15 cm from the base.
  - p95 edge stretch ≤ 1.02.
  - The attached edge is within 1.5 cm of the zip length.
  - No vertex above the bodice hem. The leg and the base hem do not poke through in the 6 standard views.
  - A shallow-vs-deep front silhouette difference of at least 6% of the silhouette area (measured on matte renders with the same camera).
- **Stretch (P3, after the hero ships).** Bands B–F on band-top bodies: 20 more GLBs, about 2.5 MB, about 45 minutes.

### 4.2 In the Studio (P4 loads, P1 renders)

- **`studio/js/prepared-drapes.js`** reads the manifest and lazy-loads the GLB for the worn wrap only (`GLTFLoader` from `studio/vendor/three`, dequantised once). It caches by key.
- **Garment module.** `garment-mesh` gives `wrap-extension` a `buildPrepared` builder:
  - It checks the body against the manifest figure: waist, hip and height within 0.5 cm.
  - It snaps the top-boundary vertices to the base's built `joinRings["wrap-zip"]` (the base is built first and passed through `mctx`).
  - It returns `{mesh, faceSwap, trims:{metal:[clasp]}, joinRings, topY, bottomY, motion:null}`, with transforms on the `Object3D` only.
- **What stays procedural.** The fit check reads `shape3d.rings[0].circ == zip length` and the base's join, so the band, join ring and fit test stay exactly procedural.
- **Motion.** Walk and Sway are disabled while a prepared drape is worn, with the hint "The draped wrap is a still". This is honest.
- **Reverse.** Material swap only (front and back groups); no rebuild.
- **Honest labels**, from `getState()` per piece:
  - On the sample figure: "Prepared drape · sample figure · band A · wearer-left · shallow".
  - On a visitor's measurements: the wrap uses the nearest bake, **conformed**. The top edge is re-snapped to the visitor's base ring, vertices are pushed out of the body to a 0.4 cm clearance with a smooth falloff, and the label reads "Drape approximated on your measurements".
  - If the conform moves more than 2 cm anywhere, the label becomes "Concept on the sample figure" and the stage offers "See it on the sample figure".
  - The pattern and fit report are always computed for the visitor.
- **Fallback.** If the GLB fails to load, the wrap is drawn procedurally (the existing builder on the curved zip) with the label "Simplified preview", and nothing else changes.

### 4.3 Patterns (only what the engine drafts)

- **Skirt base** with lip hem and wrap-zip line: drafted by P2 (`skirt.js`). The front and back pattern pieces are split along the curved line, with a flap piece and a zip length.
- **Lode wrap:** a new drafter, `garments/wrap.js`, ports the cone-sector maths from `drape_wrap.py`. It drafts every band, with zip notches, the pick-up mark, grain line and seam allowance.
- **Lode bodice:** whatever `READY` says for a one-shoulder bodycon with a back zip. If the one-shoulder edge is still `concept`, "Make this look" says "The one-shoulder bodice pattern is not drafted yet; the base and wrap patterns are" and offers only those.

---

## 5. Assembly model, UI and assistant parity

### 5.1 State (P5, `studio/js/assembly.js` plus `app.js`)

```
module = { uid, kind, name, options, cut, faces:{side1:{print,colour,finish}, side2:{colour,finish}},
           faceOut:"side1"|"side2", look, piece, origin:"designed"|"hero"|"collective"|"studio" }
page.modules      // on the figure
page.available    // the shelf: detached pieces with cut, faces, faceOut and look id kept
page.assemblyUndo // stack of {op, before, after} snapshots of {modules, available} (max 30)
page.saved        // named saved looks [{id, name, savedAt, modules, available, figure, shot}]
```

- **The single entry point** is `page.assemble({do, piece, with, name, id})`, with `do` one of attach, remove, swap, reverse, undo, save or open.
  - It returns `{ok, changed:[uid], message, reason?, code?, kind:"styling"}`.
  - The UI buttons and `website_change_outfit` both call it. There is no second rule path.
- **`assembly.canAttach(piece, outfit)`** checks, in order, and returns the first failure as plain words:

| Code | Reason shown |
|---|---|
| `slot` | "The wrap zips onto a skirt base. Add the Lode mini base first." |
| `missing-join` | "This skirt base has no wrap zip, so the wrap has nothing to zip onto." |
| `side` | "This wrap gathers on the wearer's right hip; your mini's wrap zip runs to the left hip." |
| `band` | "This extension fits a different waist zip: it is cut for band C (115 cm) and your mini is band A (98 cm)." |
| `occupied` | "A wrap is already on. Swap it, or zip it off first." |
| `renderer` | "The Studio can't show the wrap over a skirt length yet. Wear one at a time." |
| `place` | "Trouser legs zip onto a shorts base, not a skirt base." |

- **Remove** moves the piece to `available`, keeping its cut, faces and look id.
- **Swap** replaces the worn piece at the same join with a compatible shelf piece. The same checks apply.
- **Reverse** flips `faceOut` on reversible pieces only. A non-reversible piece gets: "This piece has one face."
- **Undo** restores the previous assembly snapshot. It never undoes a design version; that goes through the look history, which stays as it is.
- **Save** writes to `localStorage` (`szugar.saved.v1`, up to 12 looks, every access in try/catch) and falls back to `sessionStorage`. It records the piece identities, which are attached and where (join ids), each piece's `faceOut`, the cut edits (gather side, fullness), the figure source and the camera shot name.
- **Open** restores all of that and re-checks each piece with `checkSavedModule`.
- **The tab snapshot** (`keep.js`) gains `available`, `faceOut` and the undo stack, so a reload keeps everything.
- **Hero shelf.** The sample loads a second physical piece, "Lode wrap, deep" (a compatible swap at the same join), and "Lode wrap, right hip" (incompatible, `side`), so swap and refusal can be shown without a key.

### 5.2 Stability rules (P1 renders, P5 calls)

- `ctl.setOutfit(drafts)` diffs by `uid` plus a geometry key, and rebuilds only the changed modules.
- **Camera:** never reset by `setOutfit`. The view matrix must be equal before and after every assembly op (test).
- **Reverse:** a material swap on that module only.
- **Other modules:** unchanged except for `hideCovered` indices. A test checks that the position-buffer hashes are equal.
- **Figure:** never rebuilt by an assembly op.
- A 250 ms cross-fade on the changed module only (existing cross-fade code).

### 5.3 "Pieces in this look" (P7 UI on P5 data)

`page.piecesInLook()` returns rows `{uid, name, kind, faceOutName, reversible, joins:[{id, label, where, attachedTo}], canAttachHere:[{uid, name, ok, reason}], rendering}`.

- **Desktop (right column).** Each row shows the name and "Silver face" in small text.
- **Selecting a row:**
  - The piece is outlined on the figure in silver (`ctl.highlight(uid)`) and its join lines are drawn even in luxe display (`ctl.showJoins(uid)`).
  - The row expands to: "Joins: wrap zip, curved seam to wearer-left hip · Reversible: silver / graphite · Can attach here: Lode wrap".
  - Only the relevant actions show: Attach, Swap, Reverse, Remove.
- **"Available pieces"** is a drawer under the list, where removed pieces reappear with Attach.
- **Undo** appears as a toast after every assembly action: "Wrap zipped off · Undo".
- **Hotspot.** A pulsing "Wrap attaches here" marker sits on the base's low point (`ctl.anchors()` gives screen positions). Clicking it is the same as Attach.
- **Figure click** selects the piece under the pointer (`ctl.onPick`).
- **Phone.** The same rows as horizontal cards under the sticky stage. Tapping a card opens a sheet with the actions.
- **After a reverse,** the camera moves to the clasp close-up (an animated move of about 0.6 s, then it stays there) and the note reads: "Same wrap, second face. The zip closes in the same order from either face; the clasp snaps onto the new outside."

### 5.4 Display modes

- **Luxe** for the stage, the hero and the lookbook.
- **Workshop** shows every join. It is switchable at runtime with `ctl.setPreview({display})`, under the "Show joins" toggle.
- **Matte** (`ctl.setPreview({material:"matte"})`) overrides every garment material with one matte grey under the `soft-side` light preset. The "Matte | Finished" chip uses it, and the first build after Create always starts in Matte.

---

## 6. Agent vocabulary and flows

### 6.1 Vocabulary (P2, `design-spec.js`)

- **New kind `wrap-extension`**, label "wrap". `CUT_FIELDS["wrap-extension"] = ["gather", "clasp"]`:
  - `gather.side`: `left | right`, the wearer's hip (silhouette level);
  - `gather.fullness`: `shallow | deep` (proportion level);
  - `clasp`: `branch | none` (detail level).

  `READY` is `prepared` on the sample figure and `D/A2` for the pattern.
- **`skirt-base` cut** adds `wrapZip: none | left | right` and `hemLip: true | false`. Rule: a `wrap-extension` sets the base's `wrapZip` to `gather.side`, with a clamp message.
- **Faces** add `finish` to side 1 and side 2, from the new `studio/js/finishes.js` (`matte`, `lame`, `satin`, `duchess`, `crepe`, `leather`; all renderable by P1). An `edges: clean | contrast` option is added. "Side 2 is a matte plain" becomes "Side 2 is a plain colour (finish matte, satin or crepe)".
- **`BORROW_INTO`** adds `hardware` (into `wrap-extension.clasp`) and `drape` (into `wrap-extension.gather`).
- **Vocabulary text and join rules:**
  - "gathered to one hip / gather at the left hip = wrap-extension gather.side (wearer's side)"
  - "more folds / deeper / fuller = gather.fullness deep"
  - "clasp, hardware, fastening at the gather = wrap-extension clasp branch"
- **Fix `skirt.js:969`.** `rings[0].circ` stays J. Gathered fullness reaches the mesh as `shape3d.gatherRatio`.
- **New `unsupportedWarning`**, in the same style as `shoulderWarning`. It runs when the brief names sheer layers, ruching, a cowl, smocking or a clasp on a piece that has none, and returns: "Shown as text only: the Studio can't draw a cowl yet."

### 6.2 Styling vs design (the assistant states which and the side changed)

| Visitor says | Kind | Action |
|---|---|---|
| "Zip off the wrap" / "take off the wrap" | styling | `change_outfit {do:"remove", piece:"wrap"}` |
| "Put the wrap back on" | styling | `change_outfit {do:"attach", piece:"Lode wrap"}`, taken from the shelf |
| "Reverse just the wrap" | styling | `change_outfit {do:"reverse", piece:"wrap"}`. Reply: "Wrap reversed: graphite face out. Bodice and mini unchanged (silver)." |
| "Swap for the deeper wrap" | styling | `change_outfit {do:"swap", piece:"wrap", with:"Lode wrap, deep"}` |
| "Undo" / "save this as Night" / "open Night" | styling | `do: undo / save / open` |
| "Move the gather to my left hip" | **design** (one-sided anchors) | `make_design edit`, `gather.side`. Reply: "Moved the gather to your left hip (wearer-left). That's a new version: the wrap is recut and the mini's wrap zip moves too." |
| "Deepen the folds" | **design** | `make_design edit`, `gather.fullness: deep` |
| "Make it black" | design (colour level) | `make_design edit`, faces only. The cut and drape key are unchanged (test). |

Side rules: "my left" means wearer-left. "On the left as I look at it" means wearer-right, and the assistant says that conversion out loud. Replies always name the side as "your left (wearer-left)" in conversation.

### 6.3 Tools and budget (P6)

- **`website_change_outfit`** grows: `do: add | attach | remove | swap | reverse | undo | save | open | preset`, with `piece` (uid or name), `with`, `name`. Its description is rewritten shorter. "add" stays for Standard options and collective pieces.
- **`website_set_preview`** loses the global `face` (the per-piece reverse replaces it) and gains `display`, `material` and `shot`.
- **Net budget.** First call ≤ 15,700 characters (margin ≥ 300). Instructions stay ≤ 4,950: the "Designing" line is shortened, and one line is added: "Wearing changes (attach, remove, swap, reverse, undo, save) use website_change_outfit; never redesign for them. Name the piece and the wearer's side." The detail goes into the `start_design` guide (`design-notes.js` topics) and a new knowledge file `studio/skills/knowledge/27-puzzleware.md`. Both are tool results, not per-call text. The ledger rows in `agentified.test.mjs` are updated to the new measurements.
- **`start_design` guide** says plainly what cannot be drawn: sheer layers, ruching, cowl, pleats on a skirt length, and a gather anywhere but on the wrap.

### 6.4 Create / Edit / Options and references (P6 with P5)

- **Create:** a fresh silhouette is allowed. Edit uses the narrowest scope (existing). Options are 2–3 looks differing in cut, proportion, fullness or construction. The options strip renders them in the neutral matte on the same figure and camera (existing `NEUTRAL_FACES`, forced matte).
- **Reference roles.** Each photo slot gets a "Use for…" field (P7 UI). `ReferenceStore` keeps `role` (≤ 80 characters, sanitised in `references.js`), and `start_design`'s `photoData` lists the role per photo (P5 passthrough in `app.js`).
- **Where borrowed features landed.** The design note shows lines such as "From photo 1 → branching clasp, wearer-left hip", built from `brief.borrow`. Clicking a line highlights that piece and anchor on the figure.
- **Photo only:** a considered first proposal plus one sentence of interpretation (guide text). **Words only:** concrete cut decisions (guide text, existing).
- **No-key sample walkthrough** (`studio/js/sample-walkthrough.js` with `studio/samples/hero-walkthrough.json`):
  - It drives `SiteActions` `execute()` exactly as the model would, with prepared `make_design` JSON and `change_outfit` calls.
  - A small intent matcher, used only in sample mode, maps typed sentences ("reverse just the wrap", "zip off the wrap", "move the gather to the other hip and deepen the folds", "make it black") to prepared steps. Anything else gets "In the prepared example I can do: … To design freely, connect a provider."
  - Every result is labelled "Prepared example". The runtime mock LLM is not used.

---

## 7. Website redesign

### 7.1 Studio (P7; BRIEF §7 and BRIEF-UX §§2, 3, 5, 6)

- **Views.** `index.html` holds `#home` and `#studio` (the creator) as switched views, with `history.pushState`, so Back returns to the previous view and the look is restored. `#studio`, `?sample=hero` and `?look=<id>` open the creator directly; `?sample=hero` is handled next to `?look=` at `view.js:200`. The collection keeps its own pages. three.js, the garment modules and `runtime/ui.js` load by dynamic import when the creator opens, or on idle after LCP.
- **Home, first screen** (1440×900 and 390×844):
  - The wordmark (an unchanged SVG).
  - Nav: Create · Collection · How it works · Ask.
  - Heading: "Design a look. Change how it's worn."
  - One sentence: "Bring a photo or a few words, see an original garment on a 3D figure, then zip on, zip off and reverse its pieces."
  - Primary "Create a look", secondary "Try a sample brief", link "View collection".
  - A full-length still of Lode with the wrap (crown to shoes with about 4% headroom, so the shoulder line, gathered hip and hem are visible together). It is rendered from the real Studio by `scripts/render-hero-stills.cjs`.
  - Under it, a three-frame strip from the same angle: "Mini · With the wrap · Wrap reversed", which also serves as "How it works".
  - On a phone, the image is about 56svh and both buttons are visible without scrolling.
- **Below the fold:** one featured look with "View collection", the three-way sequence with a clasp close-up, and quiet entries ("Fit to my measurements", "Get a sewable pattern", "Find compatible pieces", "Fabric from The Remnant Room"), each opening the right drawer. Privacy is stated once, beside "Add photos".
- **Creator, desktop.**
  - Top bar 56 px: mode label ("Prepared example" / "Live design" / "Live design needs a provider"), body label ("Sample figure" / "Fitted to your measurements"), and Looks · Save look · Ask.
  - **Left 360 px:** "Add photos" (3 slots with "Use for…" fields), "Describe your look" (4 lines, with an example placeholder), primary "Create look" (which becomes "Edit this look" once there is an outfit), "Start a new look" and "Show 3 options", a progress line, and the design note.
  - **Centre:** the stage at full height, with chips "Front · ¾ · Side · Back · Close-up", "Matte | Finished" and "Compare", plus hotspots.
  - **Right 320 px:** "Pieces in this look" with the actions and "Available pieces", then "Fit to me", "Make this look" and "Find compatible pieces", each opening a drawer over this column so the figure stays visible.
- **Creator, phone.**
  - Header 48 px, then a sticky stage of about 52vh.
  - A segmented bar: Brief · Pieces · Look · More.
  - A 52 px primary button in the existing ux.js bar slot, set through studio data attributes; `ux.js` is unchanged.
  - Nothing is covered by the keyboard (`visualViewport` padding) or by the bar (`--bar-h`).
- **Feedback and failure.**
  - The progress line sits beside the stage, and the previous look stays until the new one arrives.
  - The textarea keeps its own copy of the brief and clears only on a completed turn. On failure: "Something went wrong. Your brief is kept." with Retry.
  - Without a key, the inline message is: "Live design needs an AI provider. Your brief and photos are kept. Try the sample, or connect a provider." Provider setup opens in a drawer.
  - Developer items (the key badge, action counts, agent cards, raw hosts) move behind a "Connected sites" detail in settings.
- **Type and tokens** (from `scratch/hero/ux/idea-and-styles.md` §2.2, adopted as written):
  - DM Sans 400/500/600, copied byte for byte from `@fontsource/dm-sans@5.1.0`. A copy is in the session scratchpad; if that has been cleared, re-fetch it with `npm pack`. Its OFL file is added and `studio/fonts/README.md` rewritten. Unbounded, Space Grotesk and Source Code Pro are removed from the Studio.
  - Colours: `--ground #F6F2EA`, `--ground-2 #ECE6DC`, `--ink #17161A`, `--ink-2 #47443F`, `--ink-3 #635E57`, `--line #DCD5C9`, `--line-strong #8A8378`, `--silver #A7ABB0` (decoration only), `--silver-ink #5B6067`.
  - The stage field is a mid warm grey (#CFC9BF to #B9B2A7), set in `luxe-studio.js` by P1, so silver separates from the ground.
  - Sentence case, a 14 px floor, no grids, holo or ice, no step badges, no uppercase pills.
  - The `.more--card > .more__sum` font is fixed by a site-level override *after* the ux-kit block. The ux-kit block stays byte-identical across sites.
- **Display face.** BRIEF asks for an editorial display face; BRIEF-UX says to try DM Sans alone first. P7 ships DM Sans and renders one A/B pair of the home screen with Newsreader 5.3.0 (OFL, already in `scratch/fix1/nr`) for the hero line and look names only. The founder chooses, as the memory note says to show samples before a rollout.
- **Collection.** The look pages move to ivory and DM Sans. Each look has an image, a name and "Try this look", with construction details inside the look. The kickers and number rows go. The `collection.test.mjs` font whitelist is updated.
- **Brand guide.** `docs/brand.md` is rewritten as the "Studio line" (§2.2 of `idea-and-styles.md`). The wordmark files and their sha256 values must be unchanged.

### 7.2 Partner sites (P8; BRIEF-UX §4, after founder approval of P7's screenshots)

- **Designer template** (then `node designers/sync.mjs`, and check both sites):
  - First screen: identity band (small monogram, name, one-line tagline), then "Browse pieces", with the grid starting on the first screen.
  - Each card has an image (a new `piece.image`; the face strip is the fallback), name, price, one compatibility line and a "Band" select with "Find my band" beside it.
  - The Fit Standard moves behind "How SZUGAR sizing works". Delivery appears in the bag. The demo status appears once in the footer and at checkout.
  - Arrival from Studio: `?from=studio&band=A&look=<return>` shows the bar "From your Studio look · Band A · Back to my look", presets the band and shows "Fits your band A look" on each card.
  - Accents: Pipacs poppy `#B3122B`, Kavics iris `#4A4270`.
- **The Remnant Room:** one line of identity, then search and quick-filter chips (the old cloth strip becomes buttons), then the grid on the first screen; "More filters"; the pairing explanation when "Reversible pairs" is chosen; a "Check out" step; slate accent `#2C3A45`.
- **Shared.** `ux.js` stays byte-identical in all five copies. `deploy/active-origins.json` keeps `"profile": "local"`.

---

## 8. Luxe carry-over: what and in which order

1. **Stage and preview (P1):** `luxe-studio.js`, `luxe-materials.js`, `display-figure.js`, `chrome-prints.js`, `lookbook-plan.js`, `preview3d.js` (LIGHT_PRESETS, CAMERA_PRESETS, softbox room, backdrop, contact shadow, tone mapping as it is), plus the new runtime API (§5.2, §5.4) and a `soft-side` light. No test impact is expected; this was confirmed with the hybrid tree.
2. **Mannequin (P1):** `mannequin.js`, with these fixes:
   - waist ring within 2% of the tape waist (it measures 73.57 against 72 now);
   - at least 0.4 cm sleeve clearance in the walk;
   - softer hand paddles (a thumb split) if time allows;
   - comments corrected to 175 / 87 / 65 / 93.

   The 3 skirt-ease tests and the motion test pass without loosening them.
3. **Starter body (P7, which owns `config.js` and the four legacy test files):** `STARTER_MEASUREMENTS` becomes `DISPLAY_FIGURE`, and the 7 starter-dependent expectations are updated in `bridge_actions`, `page-fixes`, `page-rules` and `view-browser`. Until then `?sample=hero` sets the sample figure explicitly, so P3–P6 can be verified.
4. **Geometry (P4):** `garment-mesh.js` and `mesh-cuts.js`, every luxe branch behind `ctx.luxe`. Before merging, all of these must hold:
   - princess piping only with a metal finish or a seam accent, and symmetric unless the cut is asymmetric;
   - crisp strapless and neckline edges with no wave;
   - the underarm scoop kept;
   - a slim CB zip visible on the back view in luxe;
   - a mini bodice over the base lies onto the base (no stepped shelf);
   - bell-sleeve inside not near-black;
   - build time ≤ 5 s per look on swiftshader.
5. **Finishes wired into the vocabulary (P2):** `finishes.js` plus the `faces.finish` schema. P1 maps the ids to luxe materials.

---

## 9. The 90-second demo route (built and checked by P9)

| Time | Screen | Clicks and what is seen |
|---|---|---|
| 0:00 | Home | Lode full length with the three-frame strip. Click **Try a sample brief**. |
| 0:05 | Creator (`?sample=hero`) | Labels: "Prepared example · Sample figure". The brief is prefilled and editable (§2.7). |
| 0:15 | | Click **Create look**. An honest 2–3 s progress line ("choosing the cut… fitting the pieces…"), then the mini in **Matte** under soft side light. Design note (§2.7). The **"Wrap attaches here"** hotspot pulses on the curved seam's low point. Click **Finished**: silver. |
| 0:35 | | Click the hotspot, or **Attach** on "Lode wrap" in Pieces. The wrap zips on; the camera, bodice and base are unchanged. Click **¾**, **Back**, then **Close-up** (the clasp and gathers). |
| 0:55 | | The brief box now reads "Edit this look". Type **"Reverse just the wrap."** and press Edit this look. In sample mode the matcher runs the prepared step; with a key, the live agent calls `change_outfit reverse`. The graphite face is out and the bodice and base stay silver. The note says "Same wrap, second face…". Then click **Remove** ("Zip off the wrap"): the mini returns, and the wrap is under "Available pieces". |
| 1:15 | | Click **Compare**: three tiles from the same angle (Mini / With the wrap / Wrap reversed), rendered from the assembly history. |
| 1:25 | | Click **Use my own reference**. The sample is saved under Looks, the brief empties, "Add photos" is highlighted, and the mode becomes "Live design" (or "needs a provider", with Connect). |

Optional extras for judges: Save look, reload, then Looks → open (assembly kept). Attach "Lode wrap, right hip" to see the refusal reason. Type "Move the gather to the other hip and deepen the folds." to see the before/after.

---

## 10. Packages

**Order and parallelism.** P1 and P2 run in parallel, then P3, then P4. P5 can start after P2, using the P1 API, and finishes after P4. P6 needs P2 and P5. P7 needs P1 and P5, and P6 for the sample. P8 needs P7 plus founder approval. P9 comes last, and also captures baselines first, before anything merges.

**Ownership rule.** Every file is owned by exactly one package. Files not listed (`runtime/`, `vendor/`, `ux.js`, `deploy/active-origins.json` and the other legacy tests) are edited by nobody, and must stay green and identical. A package that needs a behaviour from a file it does not own uses the contract in §5 or §4, or asks the owner. New tests go in new files.

| Key | Title | Depends on |
|---|---|---|
| P1 | Luxe stage, figure and preview API | none |
| P2 | Fit Standard 0.2, hero vocabulary, drafters, gather fix | none |
| P3 | Offline Blender drapes and clasp | P1, P2 |
| P4 | Hero garment geometry and prepared-drape module | P1, P2, P3 |
| P5 | Assembly state, saved looks and page API | P2 (P4 for 3D acceptance) |
| P6 | Assistant vocabulary, tools and the no-key sample | P2, P5 |
| P7 | Studio website: home, creator, Pieces, collection, brand | P1, P5, P6 |
| P8 | Partner sites simplification | P7, founder approval |
| P9 | Evidence, demo route, docs | all (baselines first) |

The detailed briefs and acceptance checks are in the structured output that accompanies this plan. They are summarised here per package.

### P1 Luxe stage, figure and preview API

- **Owns:** `studio/js/preview3d.js`, `studio/js/luxe-studio.js`, `studio/js/luxe-materials.js`, `studio/js/display-figure.js`, `studio/js/chrome-prints.js`, `studio/js/lookbook-plan.js`, `studio/js/mannequin.js`, `studio/tests/preview3d.test.mjs`, `studio/tests/preview3d-design.test.mjs`, `studio/tests/lookbook-plan.test.mjs`, `studio/tests/stage-api.test.mjs` (new).
- **Work:**
  - §8 steps 1–2.
  - The API: `setPreview({display, material, light, shot})` at runtime; `setOutfit` diffing by uid; per-module `faceOut`; `highlight(uid)`, `showJoins(uid)`, `anchors()`, `onPick(cb)`; `snapshot(shot)` for Compare tiles.
  - Material slots for prepared meshes (front and back groups).
  - Finish ids mapped to luxe materials.
  - The `soft-side` light; the stage field #CFC9BF–#B9B2A7; better form-to-stage tonal separation.
- **Accept:**
  - npm test green, with the mannequin tests passing at their original tolerances.
  - Camera matrix equal across `setOutfit` with a module removed.
  - `setModuleFaces` changes only the target's material.
  - Runtime display toggle.
  - Matte override.
  - Visual: oneshoulder grey and silver against the compare luxe column, with identical stage and figure.

### P2 Fit Standard 0.2, hero vocabulary, drafters, gather fix

- **Owns:** `standard/szugar-fit-standard.js`, `studio/js/standard.js`, `designers/pipacs/js/standard.js`, `designers/kavics/js/standard.js`, `studio/js/design-spec.js`, `studio/js/finishes.js` (new), `studio/js/hero.js` (new: the Lode look, piece names, copy and shelf), `studio/js/garments/skirt.js`, `studio/js/garments/wrap.js` (new), `studio/js/garments/index.js`, `studio/js/garments/common.js`, `studio/js/garments/bodice.js`, `studio/js/garments/labels.js`, `studio/js/drafting.js`, `studio/tests/design-spec.test.mjs`, `studio/tests/garments-lower.test.mjs`, `studio/tests/garments-lower-design.test.mjs`, `studio/tests/standard-wrap.test.mjs` (new), `studio/tests/hero-spec.test.mjs` (new).
- **Work:** §3, §6.1, §4.3, the 969 fix, and the bodice `edges: clean` and hem-lap drafting.
- **Accept:**
  - Four identical copies.
  - Gathered skirt lengths fit (J kept).
  - The Lode `make_design` validates with no clamps except the documented ones.
  - Collective pieces still join.
  - Wrap refusal codes.
  - Wrap and base patterns drafted for all bands; the zip-length formula is within ±0.5 cm of the drafted line.

### P3 Offline Blender drapes and clasp

- **Owns:** `scripts/drape/**` (`drape_wrap.py`, `export-body.mjs`, `run.sh`, `README.md`, `cfg/*.json`), `studio/media/hero/drapes/*.glb`, `studio/media/hero/drapes.json`, `studio/media/hero/clasp.glb`.
- **Work:** §4.1, starting from `scratch/hero/understand/drape/src`.
- **Accept:** the QA gates for 4 variants, the manifest complete, a clean re-run from a fresh checkout documented, and visual sheets (matte, 7 views) that pass the founder-style checks in §11.

### P4 Hero garment geometry and prepared-drape module

- **Owns:** `studio/js/garment-mesh.js`, `studio/js/mesh-cuts.js`, `studio/js/skirt-mesh.js`, `studio/js/prepared-drapes.js` (new), `studio/tests/hero-mesh.test.mjs` (new), `studio/tests/prepared-drape.test.mjs` (new).
- **Work:**
  - §8 step 4.
  - The base's piped curved seam, lip hem, clasp trim and waist lap with no shelf.
  - Clean edges.
  - `buildPrepared` with the snap, conform and fallback.
  - The `wrap-zip` join ring and anchor; per-piece rendering labels.
- **Accept:**
  - The wrap's top edge is within 0.3 cm of the built zip ring.
  - 0 body intersections on the sample figure, and conform clearance ≥ 0.3 cm on band A–C test bodies.
  - The base mesh is unchanged by attach apart from `hideCovered`.
  - Same-angle matte and silver views in front, ¾, back and hip detail.

### P5 Assembly state, saved looks and page API

- **Owns:** `studio/js/app.js`, `studio/js/assembly.js` (new), `studio/js/looks.js`, `studio/js/keep.js`, `studio/tests/assembly.test.mjs` (new), `studio/tests/saved-looks.test.mjs` (new).
- **Work:** §5.1, the hero preset wiring from `hero.js`, the sample-figure body source and labels, the role passthrough, `piecesInLook()`, and assembly kept separate from design history.
- **Accept:** every op through `page.assemble`; reasons for all 7 codes; undo; save, reload, reopen restores uids, attachment, `faceOut` and cut edits; remove then attach restores the identical module; a colour-only edit keeps the cut.

### P6 Assistant vocabulary, tools and the no-key sample

- **Owns:** `studio/site-actions.js`, `studio/szugar_studio.hocon`, `studio/agent-manifest.json`, `studio/js/design-notes.js`, `studio/js/references.js`, `studio/js/sample-walkthrough.js` (new), `studio/samples/hero-walkthrough.json` (new), `studio/skills/knowledge/*.md`, `studio/skills/topics.json`, `studio/tests/agentified.test.mjs`, `studio/tests/design-agent.test.mjs`, `studio/tests/references.test.mjs`, `studio/tests/skills-pack.test.mjs`, `studio/tests/assemble-actions.test.mjs` (new), `studio/tests/sample-walkthrough.test.mjs` (new).
- **Work:** §6.2–6.4.
- **Accept:**
  - Budget ≤ 15,700 and instructions ≤ 4,950.
  - The agent path and the UI path give identical state for the same op.
  - The relay-harness runs of §11 cases.
  - Sample mode runs the full route with no key.

### P7 Studio website

- **Owns:** `studio/index.html`, `studio/styles.css`, `studio/css/editorial.css`, `studio/site.js`, `studio/js/view.js`, `studio/js/design-dock.js`, `studio/js/look-card.js`, `studio/js/options-strip.js`, `studio/js/lookbook-view.js`, `studio/js/steps-bar.js`, `studio/js/editorial.js`, `studio/js/config.js`, `studio/fonts/**`, `studio/collection/**`, `studio/media/hero/stills/**`, `scripts/collection-template.html`, `scripts/build-collection.mjs`, `scripts/render-stills.cjs`, `scripts/render-hero-stills.cjs` (new), `docs/brand.md`, `studio/tests/view-browser.test.mjs`, `studio/tests/design-ui.test.mjs`, `studio/tests/collection.test.mjs`, `studio/tests/bridge_actions.test.mjs`, `studio/tests/page-fixes.test.mjs`, `studio/tests/page-rules.test.mjs`, `studio/tests/creator-browser.test.mjs` (new).
- **Milestones:**
  1. Creator, Pieces and sample entry (priority 2).
  2. Home and views.
  3. Collection.
  4. Brand guide.
  5. §8 step 3.

### P8 Partner sites

- **Owns:** `designers/_template/**` (except `js/ux.js`), `designers/sync.mjs`, `designers/pipacs/**` and `designers/kavics/**` (except `js/standard.js` and `js/ux.js`), `fabric-shop/**` (except `js/ux.js`).
- **Work:** §7.2.

### P9 Evidence, demo route, docs

- **Owns:** `scripts/evidence/**` (new), `docs/hero/**` (new), `docs/timeline/` new entries, `docs/DEVELOPMENT_TIMELINE.md`, `README.md`, `studio/README.md`, `PLAN.md` (repo root).
- **Work:** the baselines first (before P1 merges), then everything in §11.

---

## 11. Tests and evidence (BRIEF §9 and BRIEF-UX §7)

### Automated (new files; each in its owner package)

| Test | Checks |
|---|---|
| `standard-wrap` | Copies identical; join table; sided `canJoin`; formula against drafted line; collective bases refuse the wrap; collective skirt lengths fit the Lode base. |
| `hero-spec` | Lode validates; gather side and fullness round-trip through spec, state, snapshot and saved look; "move gather + deepen" changes only those fields, with `wrapZip` following; colour-only edit keeps cut and drape key; gathered skirt-length fit regression. |
| `hero-mesh` / `prepared-drape` | Top-edge snap ≤ 0.3 cm; 0 penetration on the sample figure; conform clearance; fallback on load failure; faceSwap groups. |
| `stage-api` | Camera matrix stable; per-module faces; runtime display; matte override; unrelated buffers unchanged. |
| `assembly` / `saved-looks` | All ops and all 7 refusal reasons; undo; shelf; save/reload/reopen; remove → attach identity. |
| `assemble-actions` / `sample-walkthrough` | Agent path equals UI path; the sample route runs with no key; the intent matcher refuses unknown sentences with the help text. |
| `creator-browser` (Playwright) | Create a look reaches the brief in one action; at 390 px the figure, brief and primary action are visible without scrolling; keyboard Tab order is figure controls, then brief, then Add photos, then Create look, then Pieces; Back restores the look; a failed request keeps the brief. |

### Invariants

- npm test green (more than 677 passes).
- Four `standard.js` copies identical; five `ux.js` copies identical.
- `"profile": "local"`.
- Each hocon agent's instructions under 5,000 characters; `CALL_BUDGET` 16,000 with a margin of 300 or more.

### Visual evidence (P9, Playwright at deviceScaleFactor 1, each image inspected by eye)

1. A preview link (`https://feature-hero-puzzleware.szugar-studio.pages.dev`), the branch and commit, and the exact demo clicks (§9).
2. Desktop 1440×900 and phone 390×844 screenshots of the home page and the creator, before and after at the same sizes. BRIEF-UX also needs one designer shop and The Remnant Room.
3. **Same-angle garment comparison:** the old baseline (`docs/timeline/2026-12-03_0116_check-1-fitted-vs-draped.jpg` plus a main render of the nearest look), the new matte grey and the finished silver, in front, ¾ and back views plus a gathered-hip detail. Same camera, figure and light.
4. **Transformation sequence:** base mini, attached wrap, reversed wrap, restored mini, at the same angle. A recording made with Playwright video, plus a strip.
5. **Save/reopen proof:** save, reload, reopen, with assembly and faces kept. **Incompatible proof:** the right-hip wrap refused, with its reason shown.
6. **Before/after of "Move the gather to the other hip and deepen the folds. Keep the neckline and base length."** with the same camera and matte. Also a colour-only edit ("make the wrap black") showing the cut unchanged (overlay of silhouette masks, difference < 1%).
7. **Shallow against deep, left against right,** same camera, matte.
8. **Three creation cases:**
   - text alone;
   - photos alone;
   - two references with assigned roles ("take the branching hardware from photo 1 and the hip drape from photo 2").

   They run through the relay harness (a Claude agent playing the site's model; labelled **relay**, not a live provider) plus fixtures in the tests. Each case is labelled live model, relay, fixture or prepared walkthrough. The photos are project-owned only: the Studio's own collection stills and an original Blender render of a branching object. The founder's reference images are never used. A live-provider run is made only if the founder supplies a key herself.
9. **Founder-style checks on every garment image:**
   - Can the gathered hip be found in matte?
   - Is the direction of pull visible?
   - Is the asymmetric outline readable without colour?
   - No leg or base poking through.
   - The waist reads as one dress.
   - The hem is finished.
   - The clasp is legible in close-up.
   - The reverse reads at a glance.
10. **A short candid account:**
    - What is physically simulated: the wrap only, offline, under gravity with collisions against the body and base, as a static drape.
    - What is precomputed: 4 drapes and the clasp.
    - What is editable at runtime: the assembly, faces, finishes, colours, and the gather side and fullness among the prepared variants.
    - Which bodies are supported: the sample figure exactly; other bodies get an approximated conform, labelled.
    - Which pieces produce a usable pattern: the base and the wrap in all bands; the bodice per `READY`.
11. **BRIEF-UX tasks**, each passing at 390 and 1440 with keyboard and visible focus:
    - find Create a look;
    - change the outfit in sample mode;
    - attach, reverse and remove;
    - reach Fit to me and Make this look and come back;
    - reach a compatible designer piece and return with the outfit intact;
    - find a fabric and its price.

---

## 12. Risks and mitigations

| Risk | Mitigation |
|---|---|
| The call budget has only 217 characters free | Merge assembly into `change_outfit`, remove the global face from `set_preview`, and move detail into guide and knowledge text. The ledger test enforces it. |
| A mannequin fix moves the body after a bake | P3 runs after P1. The manifest stores the body and base hashes, and a test fails if the shipped hashes differ from what the current code exports. |
| Quantised GLB collapses when transformed | Transforms go on the `Object3D` only; dequantise once in the loader. Unit test. |
| Prepared drape looks wrong on visitor bodies | Conform with a 2 cm guard; the label switches to "Concept on the sample figure", with a "See it on the sample figure" switch. |
| Reversal mechanism is unverified physically | Copy says only "Same wrap, second face". A toile check is listed for the founder. |
| Luxe display hides joins the demo needs | `showJoins(uid)` on selection, the workshop toggle, and a CB zip visible on the back. |
| Swiftshader slowness (builds of about 4.5 s) in tests and screenshots | Diffed rebuilds; reverse is a material swap; tests use generous timeouts; real-GPU timings are noted separately. |
| Shallow and deep look alike from the front | Deep re-tuned to 1.6 with a 30 cm pick-up; silhouette-difference gate ≥ 6%. |
| Sample intent matcher mistaken for AI | "Prepared example" label on every result; a fixed help reply for unknown sentences. |
| Visual direction rejected (she rejected the futuristic and folk restyles) | P7 shows home and creator mocks, including the display-face A/B, before P8 rolls the direction out to the partner sites. |
| `ux-kit` identity broken | No ux-kit edits; per-site overrides after the block. |
| Display-figure numbers disputed | The plan fixes 175 / 87 / 65 / 93 and documents it. If the founder prefers 173 / 88 / 69 / 95, P1 changes one constant and P3 re-bakes (about 8 minutes). |
| Third-party reference pixels leaking | Never copied, saved or committed. P9's photo cases use project-owned images only. |

## 13. For the founder to confirm (not blocking the build)

1. The composition: covered shoulder on wearer-right, gather on wearer-left.
2. Graphite satin as the reverse.
3. The names Lode and Vein clasp.
4. A 1:2 toile of the wrap reversal with a real reversible separating zip.
5. DM Sans alone, or with a display face for look names.
