# Founder brief (verbatim, 3 Dec 2026)

Please implement a fashion design, Puzzleware assembly and usability upgrade for SZUGAR Studio.

Repository: https://github.com/czutorszonja/Hackathon-ideas

I want a first-time visitor to be able to bring a reference photo, describe an idea, see an original garment on a figure, and discover how the same physical pieces can be assembled and worn in different ways. I want to demonstrate that whole idea in about 90 seconds.

I studied fashion design. I will judge the result by how the garment sits on the body, where the fabric is supported, how the folds fall, whether the joins make sense, and how easily someone can use the website. A technically passing test, a polished designer’s note or a beautiful homepage image is only part of the result. The garment inside the working Studio needs to look good and respond to the visitor.

Please implement this in the actual project, exercise it through the website, inspect the results visually and fix what falls short. Work in a branch and give me a runnable preview and a clear demo route.

1. START WITH THE EXISTING PROJECT

Inspect the current state of main and wip/luxe-proof before making changes. There may be newer work since the review below. Preserve useful work and compare the branches on the same figure, garment, angle and lighting before deciding what to carry across.

The earlier review found that SZUGAR already has:

- A Three.js figure driven by measurements, plus support for body scans.
- A design agent that accepts words and reference images, with Create, Edit and Options flows.
- Fashion knowledge, a garment vocabulary and a browser-based pattern drafting engine.
- Modular bodices, sleeves, skirt bases, skirt extensions, shorts bases, trouser legs, reversible faces, adjusters, fit bands and join compatibility rules.
- An experimental luxe branch with improved materials, lighting, figure presentation and garment geometry.
- A documented comparison where the “loose, draped” design passed the silhouette-difference test but still looked like a stiff, boxy crop.

Trace one real request from the reference tray or text box through the agent, design specification, garment modules, preview, assembly state and saved look. In particular, examine:

- Studio design flow: https://github.com/czutorszonja/Hackathon-ideas/blob/main/studio/js/app.js
- Reference handling: https://github.com/czutorszonja/Hackathon-ideas/blob/main/studio/js/references.js
- Design vocabulary: https://github.com/czutorszonja/Hackathon-ideas/blob/main/studio/js/design-spec.js
- Garment geometry: https://github.com/czutorszonja/Hackathon-ideas/blob/main/studio/js/garment-mesh.js
- Figure and preview: https://github.com/czutorszonja/Hackathon-ideas/blob/main/studio/js/preview3d.js
- Fit and join standard: https://github.com/czutorszonja/Hackathon-ideas/blob/main/standard/szugar-fit-standard.js
- Existing design knowledge: https://github.com/czutorszonja/Hackathon-ideas/tree/main/studio/skills
- Existing visual baseline: https://github.com/czutorszonja/Hackathon-ideas/blob/main/docs/timeline/2026-12-03_0116_check-1-fitted-vs-draped.jpg

Look for features the assistant can promise in prose but the renderer cannot express. One known example was “cowl” being sent to brief.construction as text without a corresponding visible cowl shape. For the features used in this demo, close the gap all the way from the user’s words to the garment on screen.

2. USE MY FIVE IMAGES AS ART DIRECTION

The garments can feel futuristic, feminine, technical and slightly robotic. The website can feel calm, contemporary and editorial. I want the clothes to carry the visual drama.

Read the references individually:

- The two models in silver dresses: follow the curved lines around the bust, waist and hip. The sculpted silver details taper, branch and leave open space. Borrow the relationship between the body and the metalwork. A single well-placed clasp, curved seam or fastening could express this beautifully.
- The silver eyewear close-up: study the changing thickness, polished edges and negative space. Translate that language into a construction detail. Eyewear is optional.
- The Y3K board: study the proportions. A fitted zipped top, a jacket falling away from the shoulders and generous trousers work together because the volumes differ. The selective iridescence is more interesting than giving every surface the same finish.
- The “Sacred Tech” board: study the one-shoulder wrap, fabric gathered towards one hip, fitted underlayers and sheer outer layers. For the website, borrow the pale warm background, generous spacing and fine editorial typography.
- The silver outfit collage: compare the crisp halter, ruched mini, pleated skirt and wide trousers breaking over the shoes. Even in one colour, you can tell which pieces stretch, hold their shape or fall under their own weight.

Use these references as inspiration for original SZUGAR showcase designs. Use original or project-owned assets in the public demo. Apply the showcase aesthetic when appropriate, and let a visitor’s own brief lead when they ask for a different style. A black linen day dress should be as valid an input as a silver evening look.

3. BUILD ONE HERO OUTFIT THAT PROVES BOTH FASHION AND PUZZLEWARE

Create a coordinated look that reads visually as an asymmetric silver mini dress and physically consists of identifiable modules:

A. A fitted one-shoulder bodice with a clean neckline.
B. A compatible short skirt base with a finished hem and a resolved waist join.
C. A detachable, reversible wrap extension that zips onto the skirt base and gathers towards one hip. Use a small branching silver clasp at the gather. The functional zip and the decorative clasp each need an understandable purpose.

Let the visitor wear the same pieces three ways:

1. Bodice + short skirt base: a clean silver mini that looks complete on its own.
2. Add the extension: a longer asymmetric wrap silhouette with visible diagonal drape.
3. Reverse the extension: the same cut and attachment, now showing its contrasting face. Choose a reverse finish that looks intentional alongside silver and reads clearly in the demo.

Decide where the fabric is anchored, how much fullness is introduced, where the weight hangs, how the wearer gets in and out, and how the join is finished when the extension comes off. If the current skirt extension supports this, build on it. If it needs an additional cut or join rule, add the smallest coherent extension to the existing standard. Keep compatible pieces from the existing collective working.

Show the outfit first in matte grey under soft side lighting. I should be able to locate the gathered hip, see the direction of pull and read the asymmetric outline without the help of colour. Then apply the silver finish. Give polished hardware, fluid fabric and the reverse face distinct visual behaviour. Use original design names and brief copy that describes something the visitor can actually see.

4. MAKE FABRIC HANG NATURALLY WITHOUT REQUIRING CLO3D

The Studio already has a 3D figure. Improve the garment on that figure. The current ring-based geometry is useful for sizing, body clearance and standardised joins, but loose cloth can end up looking like a series of tubes. Diagnose the actual cause for the hero piece before adding more materials or smoothing.

Start with the detachable wrap as a manageable draping problem. Use the Studio’s actual mannequin dimensions and pose, and preserve the extension’s attachment edge and zip length. Give the free edge enough geometry and material to hang, overlap and fold. Inspect it from the front, side, three-quarter and back. Check where it touches the body, where it bridges away, and whether the leg or base skirt pokes through.

Blender cloth simulation is a suitable route. For a static website, it is fine to simulate the garment offline, export a browser-friendly mesh and display it in the current Three.js viewer. A browser-side or server-side approach is also acceptable if it produces a better deployable result. Prioritise a convincing, functioning hero look over replacing the whole rendering system.

Support at least two meaningful edits on the hero piece: which hip carries the gather, and how much fullness falls into it. Carry those choices through the agent vocabulary, design state, visible garment and saved look. Use the same camera and matte material to compare a shallow gather with a deeper one. Make sure the garment’s folds and outline visibly respond.

If the demo uses prepared drapes, record exactly which cuts, sizes, poses and edits they support. Show when the visitor is viewing a concept on the sample figure and when a result has been fitted to their measurements. Only offer a sewable pattern for features the drafting engine actually supports.

5. MAKE PUZZLEWARE ASSEMBLY SOMETHING THE VISITOR CAN DO

Add or refine a simple “Pieces in this look” control linked to the figure. Someone should be able to select a piece and immediately see what it is, which face is showing, where it joins and what can attach there.

Support these actions through both the interface and the website assistant:

- Attach a compatible piece.
- Remove it and find it again among available pieces.
- Swap it for a compatible alternative at the same join.
- Reverse only the selected reversible piece.
- Undo the last change.
- Save and reopen the assembled look.

Use the existing fit bands and join rules for both interaction paths. If a piece is incompatible, explain the specific reason in ordinary language, such as “This extension fits a different waist zip.” Keep unrelated pieces, their faces, the figure and the camera stable while an assembly action runs. This makes the transformation much easier to see.

Keep a clear distinction between changing how a garment is worn and designing a new version. “Zip off the wrap” uses a physical feature of the existing piece. “Deepen the folds” alters its cut or fullness. “Move the gather to my left hip” is a styling action only if the piece genuinely has anchors on both sides; otherwise treat it as a design edit. Use wearer-left and wearer-right consistently and state which side you have changed.

Reversible faces should correspond to the construction of the piece. Show how the fastening works after reversal. When the visitor saves a look, preserve piece identities, attachment points, selected faces and design edits. Removing the extension should restore the original mini cleanly.

6. GET ORIGINAL DESIGNS FROM PHOTOS, WORDS OR BOTH

The website’s runtime agents need the design capabilities during garment creation. Installing a skill in your coding environment is only useful if the visitor benefits from it on the website.

For uploaded references, identify the visible features that matter: silhouette, proportion, neckline, volume, seam direction, fabric behaviour, fastening and relationship to the body. Respect the role assigned to each image. If I say “take the branching hardware from photo one and the hip drape from photo four”, carry those two decisions into the design and show me where they landed.

For description-only creation, make concrete decisions about cut and construction. For photo-only creation, make a considered first proposal and briefly explain the interpretation. For combined inputs, let the visitor’s words guide what to borrow. Keep the behind-the-scenes design brief compact and pass the supported decisions into the actual renderer.

Create should allow a fresh silhouette. Edit should respect the scope of the request. If I ask for three options, distinguish them by cut, proportion, fullness or construction. Show them on the same figure in the same neutral material so I can compare them fairly. If a requested feature exceeds the current renderer, communicate what can be shown and avoid claiming the feature is already visible.

Review the integrations already present and reuse them. The relevant resources we discussed are:

- Pattern drafting and construction: https://github.com/adriendelmas/pattern-making-skill
- Fashion concept and collection development: https://github.com/shoongpark-create/open-design
- Personal and occasion styling: https://github.com/googlarz/fashion-skill
- Garment vocabulary for reading references: https://github.com/cvdfoundation/fashionpedia
- Machine-readable garment attributes: https://github.com/KMnP/fashionpedia-api/blob/master/data/demo/category_attributes_descriptions.json
- Exploring distinct creative directions: https://github.com/nraford7/art-direct
- Editorial website composition: https://github.com/MengTo/Skills/blob/main/agent-skills/web-design/editorial-portfolio-chapters/SKILL.md
- Frontend layout examples: https://github.com/SorarinX/award-website-builder
- Fashion shoot direction and lookbooks: https://github.com/amo-tech-ai/lumina-studio/tree/main/.claude/skills/fashion-production
- Optional historical fashion research for era-specific briefs: https://developers.vam.ac.uk/guide/v2/
- Optional technical evaluation for reference/text-to-pattern generation once the hero works: https://github.com/Qualcomm-AI-research/garment-gen

Use each resource where it serves a specific function. Keep existing attribution, check reuse terms for anything you incorporate, and prioritise the working experience over adding dependencies. A hosted service or research model is optional for this milestone.

7. REDESIGN THE WEBSITE FOR A FIRST-TIME VISITOR

Aim for the experience of opening an independent fashion publication and immediately realising you can work with the clothes.

Homepage: lead with a full-length view of the strongest finished outfit. Frame it so the shoulder line, gathered hip and hem are visible together, including on a phone. Use one short sentence that explains the product in plain English. A possible starting line is “Design a look. Change how it’s worn.” Make “Create a look” the obvious primary action and “Try a sample brief” an easy secondary action.

Visual style: warm ivory or pale stone, near-black text, restrained silver accents, an editorial display typeface and a highly legible typeface for controls. Use close-ups when they explain a fastening, fold or material. Give silver garments enough tonal separation from the background. Keep the interface clear of decorative badges, repeated instructions, unnecessary step numbers and console-style panels.

Creation workspace: keep the figure, brief and primary action close together. On desktop I should be able to type an edit while seeing the outfit. On mobile I should be able to add a photo, generate, inspect and change a piece without repeatedly scrolling past settings. Use plain labels such as “Add photos”, “Describe your look”, “Create look”, “Edit this look” and “Pieces in this look”. Give useful feedback during generation and preserve the visitor’s work if a request fails.

Let people start on the sample figure. Introduce measurements when they choose to fit the look; introduce pattern options when they want to make it. Keep the existing fit, pattern, fabric and partner-designer capabilities discoverable at the relevant point in the journey. Once a design is chosen, a lookbook can show the whole silhouette, a three-quarter or back view and one close-up selected for that garment. All images should agree on the same cut, seams, pieces and fastenings.

8. MAKE THE HACKATHON DEMO EASY TO RUN

Build and verify this route:

- 0–15 seconds: land on the homepage, see the hero look and select “Try a sample brief”. Enter the Studio on the sample figure with an editable brief already filled in.
- 15–35 seconds: create the silver mini from the sample brief. Show a concise note pointing out a visible design decision. Make it easy to see where the optional wrap attaches.
- 35–55 seconds: click to attach the wrap. The mini becomes a longer asymmetric look on the same figure. Rotate to see how the hip fastening and folds work.
- 55–75 seconds: type “Reverse just the wrap.” Show the other face while the bodice and skirt base stay as selected. Then remove the extension to recover the mini.
- 75–90 seconds: show the looks side by side or switch between them from the same angle. End with “Use my own reference” or a blank brief so the audience understands they can create something original.

Provide a clearly labelled sample walkthrough that can be demonstrated without an AI key. Also run the genuine creation and editing path with a live provider when available. A visitor should be able to tell whether they are exploring a prepared example or generating a new design. Keep any sample assets in the deployment so the demo is repeatable.

9. VERIFY IT AND SHOW ME THE RESULT

Before calling this complete, run the relevant existing tests and use the real website entry points. Add focused tests for the new garment controls and for assembly state that could regress. Then give me:

- A preview link, the branch/commit and the exact steps for the 90-second demo.
- Desktop and mobile screenshots of the homepage and creator.
- Same-angle comparisons of the old baseline, the new matte-grey garment and the finished silver version. Include front, three-quarter and back views, plus a detail of the gathered hip.
- A short recording or screenshot sequence showing the base mini, attached wrap, reversed wrap and restored mini. Verify save/reopen retains the assembly and that an incompatible piece gets a useful explanation.
- A before-and-after of “Move the gather to the other hip and deepen the folds. Keep the neckline and base length.” Also check that a colour-only edit preserves the cut.
- Results from three creation cases: text alone, photos alone, and two references with explicitly assigned roles. Say which cases used a live model, a fixture or the prepared walkthrough.
- A short, candid account of what is physically simulated, what is precomputed, what is editable at runtime, which body sizes are supported, and which looks can produce a usable pattern.

My priority order is one beautiful garment that hangs convincingly, a real Puzzleware transformation that visitors can operate, and a clear editorial website that makes both easy to discover. Build that full journey first. The moment I want the judges to remember is seeing the same silver mini become a different look when one reversible piece is attached, then being able to try it themselves.