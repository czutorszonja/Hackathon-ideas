# Blender, live on the SZUGAR Studio site

Plan for founder approval, 4 Dec 2026. Deadline: 11 Jan 2027 (Cognizant Open Agentic Web Challenge).
Nothing is built yet. Detail lives in three companion files next to this one:
`integration.md` (how the site and Blender connect), `hosting.md` (where Blender runs, prices, measurements),
`shading.md` (why the browser looks plastic, and the fix).

---

## Page 1: in plain English

**Your question:** can Blender be connected to the website, so that what a visitor creates looks like your
professional Blender work, not plasticky and boxy?

**Answer: yes.** One honest limit first. Blender's cloth simulation takes about a minute per piece. It cannot
redraw the cloth while someone drags a slider. So "connected" means three layers working together:

**1. The Blender library (instant).** Every capsule piece is draped in Blender before anyone visits. That is
the Nine plus the sleeve collection, on each standard figure, with real folds and soft fold shadows. The website
zips these Blender pieces together at the standard zip lines, the same way it does now. Attach, remove, swap,
turn inside out, change colour, choose a length: all instant, and all Blender-made. **Most of what a visitor
does happens here.** Your own Blender pieces can go into the same library through one export script, as long
as they use the Fit Standard zip rings.

**2. Live Blender (about 1-2 minutes).** When a visitor (or the assistant) makes a cut nobody has made before,
the page shows its quick preview at once, with a small "Draping in Blender..." label. Behind the scenes, a
real Blender 5.3 on a server drapes that exact pattern, and about 1-2 minutes later the Blender version fades
in. Each result is saved, so the same design is instant next time, for anyone. If the server is off or busy,
the page says so and shows the nearest Blender piece. The assistant can also order a **Blender studio photo**
of a look (about 20-45 seconds), which lands in the Lookbook.

**3. Better light and surfaces in the browser (everywhere, instant).** Half of the plastic look is not the
shape. It is missing shadow in the folds, fabric texture too fine to see, paper-thin hems, and even light. We
fix those in the page itself, using the same studio light as your Blender scenes. This improves **every**
piece, including the quick previews of brand-new cuts. It needs no server, so it is built first.

**What a visitor sees**

| They do | They see | How long |
|---|---|---|
| Open the Studio | The opening look in Blender-made pieces | under 1 s after the page (0.4 MB) |
| Attach, swap, reverse, recolour, pick a length | Blender pieces, zipped together | instant |
| Drag a cut slider | The upgraded browser preview while dragging; Blender starts 1.5 s after they stop | preview instant, Blender ~1-2 min |
| Make a cut someone already made | The Blender drape | under 1 s |
| Ask for a studio photo | A Blender (Cycles) render in the Lookbook | ~20-45 s |
| Server off or busy | Nearest Blender piece or the preview, labelled honestly | instant |

The 1-2 minute and 20-45 second figures are estimates from benchmarks on this machine and from the earlier
Lode bake (2.5-3.5 min at final quality). They get measured for real in wave L2.

**Where live Blender runs, and the cost.** Recommended: **Cloudflare**, where the site already lives.
- Cost: the $5/month Workers Paid plan, plus about **$0.008 per new drape (under 1p)**. About 75 drapes a
  month are included in the plan.
- A daily cap of 100 new drapes limits the worst case to about $24 a month extra. A normal hackathon month
  should come to about $5-10 in total. Saved designs and library pieces cost nothing to serve.
- No GPU is needed, because Blender's cloth solver only uses the processor.

**What you would need to do (about 20 minutes, no keys through chat):**
1. In Cloudflare, upgrade the account to **Workers Paid** ($5/month) and add a payment method.
2. Turn on a **billing notification** in the Cloudflare dashboard.
3. Create a free **Turnstile** widget (bot check) for the site. Send me the public site key; paste the secret
   key into the Cloudflare Worker settings yourself.
4. Widen the **Cloudflare API token** used by the GitHub deploy (Workers, R2 storage, Durable Objects,
   Containers) and update it in GitHub. I will give you the exact list when we get there.

**What I do:** everything else. That covers the library bakes, the browser code, the shading, the Blender
server and its Docker image, tests, the deploy job, the end-to-end check and the timings.

**Free fallback for judging.** The Blender library is plain files on the site, so it costs $0 and cannot go down.
Without the live server, new cuts show the upgraded preview and the nearest Blender piece, clearly labelled.
For a live demo at $0, the same Blender server can run on your computer through a free Cloudflare tunnel.

**Three decisions for you** (page 6). They cover where live Blender runs, whether measurements may leave the
browser, and 8 or 12 sleeves. Each has a recommended default, so nothing waits on you except the account
steps above.

---

## 1. The three layers in practice

### 1.1 Layer 1: prebaked Blender library (instant)

- **Bake pieces, not garments.** The Fit Standard gives every band one join circumference. Each bake pins its
  zip line to the same 64-point canonical ring. Separately baked pieces therefore meet exactly, and the 27
  garments need no extra bakes (`integration.md` §2.1, §2.4).
- **What is baked:** the 8 non-sleeve pieces of the Nine plus the sleeves. That is 8 sleeves (4 shapes x
  elbow and wrist, the Standard today) or 12 with three-quarter (decision 3). Phase 1 covers figures A-C
  (UK 4-14); D-F follow if time allows.
- **Reversible faces add no files.** One shape per piece; the face colour and finish are applied in the page,
  so `reversePiece` stays an instant material swap.
- **Files:** about 200 KB each (quantised mesh + baked AO 512² JPEG + fold normal 512² WebP + body-bind
  attribute). Bands A-C: 60 files (48 with 8 sleeves), about 12 MB on Pages, about 2 h to bake. A visitor loads
  0.4 MB for the opening look and 3-4 MB for their band's shelf, lazily, cached for a year (content-hashed names).
- **Made to measure:** the nearest band figure, then a small runtime body bind that moves the cloth with the
  visitor's body and snaps the join rings (`integration.md` §2.5). Label: "Blender drape, fitted to your
  measurements". Beyond about 6 cm of girth difference, a live drape is offered.
- **Code:** a 4-line override hook in `garment-mesh.js buildOutfit`. The procedural build still computes fit and
  join rings; only the visible surface is swapped. `prepared-drapes.js` becomes a shared `drape-core.js`; its
  API stays the same.
- **Your own Blender pieces:** `scripts/drape-library/import-piece.py` takes a `.blend` piece. It checks the
  join ring against the canonical ring (≤ 0.3 cm), bakes AO and the fold normal, exports, and adds it to
  `library.json`. This is an add-on in wave L1, if a test piece from you arrives by 14 Dec.

### 1.2 Layer 2: live Blender drape service (~1-2 min per new piece)

- The page sends the pattern (panels in cm, seams, joins, fabric, figure) as a `szugar-drape/1` request. The
  full JSON schema is in `integration.md` §3.3.
- **Fingerprint cache:** `key = sha256(engine + canonical request)`. The browser tries a plain GET first (edge
  cached). On a miss it POSTs, then follows progress over SSE (polling as fallback). The library uses the same
  keys, so it is the same cache, filled in advance.
- **Debounce:** a request goes out 1.5 s after the last slider change. Commits from `make_design` and
  `update` go at once. At most 4 pieces go per request; pieces already drawn from the library go as collider
  references.
- **Timeout and fallback:** after 180 s, or on busy, failed or no service, the page keeps the nearest library
  piece or the preview and says which. A late result is cached but not shown.
- **Privacy:** measurements leave the browser only after a one-time consent card, rounded to 0.5 cm.
  If the visitor declines, only the band letter is sent (decision 2). The pattern engine's current promise
  ("measurements go nowhere") stays true unless the visitor agrees.

**Timings, what we know today**

| Source | Result |
|---|---|
| Bench, grid cloth 12,100 verts x 150 frames, 4 cores (`hosting.md` §3) | 113 s |
| Bench, 3,600 verts x 80 frames (`integration.md` §1) | 16.7 s |
| Scaling | 1 core 0.86 s/frame, 2 cores 0.65, 4 cores ~0.6: use 2-vCPU instances, run pieces in parallel |
| Earlier Lode wrap bakes (11.8k verts, 140 frames) | 47-119 s; 2.5-3.5 min at final quality |
| **Method B, first real pattern test** (trousers from the 2D draft on the proof mannequin, `method/blender/logs/t1.log`) | 6,044 verts, 11,100 tris, 446 sewing springs, 60 frames: **sim 21 s, 26 s total** |
| Cycles still, 512² to 1024², 64-128 spp + denoise | 6-8 s on a small subject; a full figure is estimated at 20-45 s |
| EEVEE headless without GPU | does not start; server photos use Cycles CPU |

**Method B status (read 4 Dec, 17:00).** The first trousers drape is fast but not yet usable. The seams are
still 5.3 cm apart after 60 frames (the gate is ≤ 0.3 cm). Cloth sits up to 3.1 cm inside the body. p95
stretch is 1.30 (the gate is ≤ 1.12 in the seam band). The render shows a faceted, crumpled surface. A second
run (`t2`) had just started. Closing the seams will likely need 90-150 frames and a higher solver quality,
which is why this plan estimates **40-90 s of simulation per piece**. Start-up, AO bake and export add about
10-20 s, so a visitor sees about 1-2 minutes. These numbers must be confirmed in wave L2.

### 1.3 Layer 3: browser look upgrade (instant, every piece)

Ranked causes of the plastic look (`shading.md` §1): no ambient occlusion anywhere; fabric relief too fine
to survive at full-figure size; no mid-scale "hand"; dark crepe with too little Fresnel and sheen (Ink reads
as rubber); paper-thin edges; sharp lights with a uniform shadow blur; a vinyl mannequin; and Blender and the
web using different colour curves.

The fix, in build order:
- **S1, 0.5 day:** material calibration. Crepe spec 0.35 → 0.9, sheen 0.6-0.8 with dark faces not reduced,
  remove the global `iblIrradiance *= 0.7` and the hemisphere fill, Blender view transform → Khronos PBR
  Neutral to match the web.
- **S2, 1.5 days:** fabric normal, roughness and mottle tiles at true scale, generated in the page, plus a 30 cm
  "hand" tile and Toksvig specular AA.
- **S3, 2 days:** per-vertex AO for procedural pieces (clearance, under-lap, cavity, seam valleys) and on the
  mannequin. This replaces the black seam tubes in luxe display.
- **S4, 1 day:** rolled 0.2 cm edges (procedural) and a Solidify rim (bakes).
- **S5, 2.5 days:** vendored three r170 composer, GTAO and rest-frame accumulation (8-16 jittered frames once
  the view is still), plus quality tiers.
- **S6, 1.5 days:** baked AO and fold normal in the GLBs; `dequantise` keeps uv1, tangents and textures.
- **S7, 1 day:** the Blender studio rig exported as the web HDR; the look-parity script (median ΔE2000 ≤ 3
  against Blender on cloth pixels) and SSIM goldens in CI.

S1-S4 need no new dependency and help every design a visitor makes, before any Blender drape exists.

---

## 2. Hosting

### 2.1 Recommendation

**Cloudflare Containers behind a small gateway Worker, with results in R2** (`hosting.md` §4, §7).
- **Gateway Worker** at `/api/drape` (or a `szugar-drape` subdomain). It handles CORS from
  `deploy/origins.json`, schema checks, Turnstile, rate limits (6/hour and 20/day per IP; renders 4/hour),
  a **daily cap of 100 new drapes**, R2 lookup, the job table (Durable Object) and SSE.
- **Blender worker**: one Docker image (Python 3.13, `bpy` 5.3, Node for figure export and quantising,
  about 1.5-2 GB) on a `standard-3` instance (2 vCPU, 8 GiB). Each job runs in a fresh subprocess with a 240 s
  CPU limit, 3 GB memory and no network. The inactivity timeout is 30-60 s.
- **Cost:** Workers Paid $5/month. A drape costs about $0.008 (150 s on standard-3: CPU $0.0045, memory $0.003,
  disk $0.0002) and a studio photo about $0.0025. Included each month: 375 vCPU-min (about 75 drapes), R2
  10 GB (about 20,000 cached designs), no egress fees. The worst case at the cap is 100 x 30 x $0.008 = $24/month.
- **Why Cloudflare** over cheaper-per-drape hosts: the site, DNS and deploy are already there, the call is
  same-origin (no CORS secrets), R2 egress is free, Containers have been generally available since April 2026,
  and there is no new vendor account.
- **Runner-up:** Modal ($30/month free credit, lowest setup effort, official `bpy` example). It means a second
  platform and a cross-origin call.
- **Not recommended:** GPU hosts. They cost 3-5x more and do not speed up the cloth.

**Not verified yet.** I have not measured a cold start for a 2 GB image (the docs say 1-3 s for typical images;
my estimate is 5-15 s). Prices come from the Cloudflare docs dated Nov-Dec 2026. Modal, Fly, RunPod and
Cloud Run figures come from search extracts. All of this is checked again in wave L2 before go-live.

### 2.2 Who does what

| Step | Founder | Claude |
|---|---|---|
| Upgrade Cloudflare to Workers Paid, payment method | **yes** (dashboard, ~5 min) | |
| Billing notification | **yes** | suggests the thresholds ($10, $25) |
| Turnstile widget | **yes**: creates it, pastes the secret into the Worker | wires the public site key into `config.js` |
| API token for GitHub deploy (Workers Scripts, R2, Durable Objects, Containers edit) | **yes**: updates it in Cloudflare and GitHub secrets | gives the exact permission list; never sees the token |
| Worker shared secret | **yes**: sets it with `wrangler secret put` or in the dashboard, from a value she generates | |
| Gateway, worker, Dockerfile, R2 bucket config, deploy job, tests, library bakes, shading, docs | | **yes** |
| Optional $0 live demo: run the worker on her computer + named tunnel | runs two commands I prepare | writes `run-local.sh` and the tunnel config |

### 2.3 Zero-cost fallback for judging

- The library ships as static files on Pages, so it costs $0, has no cold start and nothing to break.
- With `DRAPE_SERVICE.url = null`, the page makes **no** network calls for drapes (a unit test asserts this).
  New cuts show the upgraded browser preview with the label "Blender drape not available, preview shown", or
  the nearest library piece.
- Optional live path at $0: the same Docker image on the founder's computer behind a **named** Cloudflare Tunnel
  (not a quick tunnel: those cap at 200 requests and have no SSE). The gateway falls back automatically when
  it is offline.
- If the founder does not want Workers Paid, this fallback is the submission, and the demo video shows a live
  drape recorded from the local run.

---

## 3. Build plan in waves, alongside the capsule rollout

Capsule waves (CAPSULE.md §5): C0 retire drape lock → C1 data, tone, proofs → **STOP for founder approval** →
C2 naming, Home, assistant → C3 delete Lode, Fit Standard, Remnant Room → C4 tuning, UX, evidence. The
Blender waves (L0-L3) run beside them, and file ownership is sequenced so no two packages edit the same file in
one wave.

### 3.0 A change CAPSULE.md needs first

**C0A currently deletes the Blender pipeline** (`scripts/drape/*`, "the Blender pipeline is not kept") and
removes the drape loader's call sites. This plan reuses `export-body.mjs`, `quantize.mjs`, `render_qa.py`,
`drape_wrap.py`'s QA gates and `prepared-drapes.js`. Revised C0A:
- **Delete only** the Lode outputs (`drapes.json`, the wrap and clasp GLBs, `make_clasp.py`, the Lode refs)
  and the `drape-hash` and `drape-manifest` tests. The hash test still has to go before C1B changes the figure.
- **Move** the reusable scripts to `scripts/drape-library/` (git mv, history kept), and keep `prepared-drapes.js`.
- Guard the call sites in `preview3d.js` as planned.
I will make this change unless you say otherwise. It does not change anything you see.

### 3.1 Timeline

| Dates | Capsule | Blender-live wave |
|---|---|---|
| 4-8 Dec | C0A (revised), C1A, C1B, then C1C proofs | **L0**: S1 + S2 as package C1D before the proof renders; method B continues |
| ~9 Dec | **STOP: founder approves proofs** (also the 36 cm skirt join and decision 3) | the bakes depend on these |
| 9-20 Dec | C2A, C2B, C2C | **L1**: library + look (S3-S7) |
| 21 Dec-3 Jan | C3A, C3B, C3C | **L2**: live service, local then hosted |
| 4-8 Jan | C4A, C4B, C4C | **L3**: assistant + Drape Agent, bands D-F if time |
| 9 Jan | freeze | freeze; demo video recorded |
| 11 Jan | submit | |

### 3.2 Wave L0, 4-8 Dec: look upgrade before the proofs

**Work:**
- New package **C1D Look upgrade**, shading S1 + S2. It owns the cloth-material parts of `preview3d.js`
  (C1B keeps only the l.19 colour line), `luxe-materials.js` and `chrome-prints.js fabricTextures`.
- Blender's view transform goes to Khronos PBR Neutral in the kept scripts.
- The C1C proof set gains one before/after pair (P1 tee + mini, today vs upgraded).
- Method B keeps working on closing the seams.

**Acceptance:**
- The full suite is green, with the md5 copies identical.
- In the before/after pair, Ink reads as black wool (a visible grazing rim of 6-12% L*) and the crepe
  texture shows at full-figure size without crawl.
- The mid-phone frame time stays ≤ 12 ms.
- Method B delivers one piece that passes the gates: nothing inside the body, seam gap ≤ 0.3 cm, p95 stretch
  ≤ 1.12 in the seam band.

**Risks:**
- The proofs slip by about 2 days. Mitigation: if C1D is not green by 7 Dec, render the proofs without it and
  show the upgrade separately.
- Method B misses the gates. Mitigation: per-kind bake scripts in the style of `drape_wrap.py`, which already
  produced shipped drapes.

### 3.3 Wave L1, 9-20 Dec: Blender library + browser look

**Work:**
- `drape-core.js` (extracted from `prepared-drapes.js`), `drape-key.js`, `drape-pattern.js` (`SEAM_RULES` from
  method B) and `drape-library.js`, each with tests.
- The `registerDrapeOverride` hook in `garment-mesh.js`. It lands **before C3A**, which edits the same file;
  C3A rebases on it.
- The generalised `preloadShelfDrapes` in `app.js`, done as a sub-task inside C2A, which owns `app.js` in this
  wave.
- The bake pipeline with AO and fold-normal bakes (S6) and the QA gates.
- Bakes: **band A first (by 14 Dec), then B and C (by 20 Dec)**.
- S3 vertex AO, S4 edges, S5 composer + rest frames, S7 HDR rig + parity test.
- The import script for your own Blender pieces.

**Acceptance:**
- `?sample=capsule` opens on Blender pieces from static files only, with no POST and `rendering: "blender"`.
- Attach, swap, reverse and length changes rebuild in < 100 ms, with join-ring mismatch ≤ 0.3 cm and no
  visible step.
- Every GLB passes the gates (§7.2 in `integration.md`, plus AO mean 0.65-0.95 and normal-map mean within 0.02).
- Look parity on P1-P4: median ΔE2000 ≤ 3, AO-region luminance within ±8%.
- Opening download ≤ 0.4 MB. A mid phone holds 60 fps while moving, and the rest frame refines in ≤ 0.3 s.
- `prepared-drape.test.mjs` is unchanged and green; the full suite is green.
- A contact sheet of the band A library goes to you for a look before B and C are baked.

**Risks:**
- Bake time: 60 files at about 3.5 min each, 2 at once, is about 2 h per full run, and reruns add up.
  Mitigation: bake band A at preview quality first.
- File conflicts with C2A and C3A. Mitigation: the sequencing above.
- The body bind looks wrong on fuller figures. Mitigation: the label plus the live-drape offer beyond 6 cm.

### 3.4 Wave L2, 21 Dec-3 Jan: live Blender service

**Work:**
- `services/drape/worker` (`server.py`, `job.py` with method B's recipe, `render.py`, Dockerfile,
  `run-local.sh`).
- `drape-service.js`, tested against a fake service.
- The consent card and labels (`copy.js` after C2A).
- **The local end-to-end run** (`integration.md` §7.3), with real timings written to
  `blender-live/e2e-<date>.json`.
- Then the gateway Worker + R2 + Containers and the second deploy job. These need the founder's account
  steps **by 28 Dec**.

**Acceptance:**
- A new cut shows "Draping in Blender..." within 0.5 s, and the Blender drape lands in ≤ 180 s with its gates
  in `meta.qa`.
- A reload of the same cut is a cache hit in < 1 s, with no POST.
- With the worker stopped, the fallback label shows and the page still works.
- With no URL configured, `fetch` is never called.
- A 429 is honoured with Retry-After, and the daily cap returns 503 → fallback.
- The cost per drape is measured on Cloudflare and recorded.
- The cold start of the 2 GB image is measured.

**Risks:**
- The account steps are late over the holidays. Mitigation: the $0 fallback is complete without them.
- Sims run over 3 minutes. Mitigation: preview quality first, then a final-quality refinement in the
  background.
- Container cold start or price differs from the docs. Mitigation: switch to Modal, which uses the same image.

### 3.5 Wave L3, 4-8 Jan: assistant and agent-to-agent

**Work:**
- `set_preview` gains `render: true` for a Blender studio photo: +68 characters on the first model call. The
  ledger was 15,607 / 16,000 (margin 393) and is re-measured after C2C changes the hocon example.
- Drapes start by themselves after a design, done by the page, not the model.
- The **SZUGAR Drape Agent**: `/.well-known/agent-card.json` plus an MCP endpoint (`drape_pattern`,
  `drape_status`, `render_look`, `list_library`), so the partner designer sites and other agents can drape
  Fit Standard pieces.
- Option C (the Studio agent calls the Drape Agent over MCP directly) only if about 140 characters can be cut
  elsewhere. That cut would need your approval.
- Bands D-F if the time allows.
- Demo video and freeze on 9 Jan.

**Acceptance:**
- The budget ledger keeps a margin ≥ 300 and instructions ≤ 4,950.
- "Show it as a studio photo" returns `queued` at once and the photo lands in the Lookbook in ≤ 90 s.
- The agent card validates, and an external MCP client drapes a library pattern.
- The no-key walkthrough (CAPSULE §3.3) still runs.

**Risks:**
- No budget room. Mitigation: option A only needs 68 characters.
- Demo-day load. Mitigation: the daily cap, then the library fallback.

---

## 4. Open decisions (3, each with a default)

1. **Where live Blender runs.**
   - **Default: Cloudflare Containers.** $5/month plus under 1p per new drape, capped at 100 new drapes a day
     (at most about $24/month extra). This needs the account steps in §2.2 by 28 Dec.
   - Alternative: $0, with the library only plus your computer via a tunnel for live demos.
2. **May measurements leave the browser for made-to-measure live drapes?**
   - **Default: yes, after a one-time consent card**, rounded to 0.5 cm. Name, photos and scans are never sent.
   - If the visitor declines, only the band letter goes and the drape uses the nearest standard figure.
3. **Sleeve collection: 8 or 12?**
   - **Default: 8**: straight, bell, bishop and puff at elbow and wrist, the Fit Standard today.
   - 12 adds three-quarter. That is a Fit Standard change in all four copies (in C3B) and 4 more files per
     band (about 15 minutes more baking per band).

Defaults that need no decision: the assistant uses option A; bands A-C come first; the C0A revision in §3.0
goes ahead.
