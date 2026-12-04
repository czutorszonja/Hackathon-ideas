# Where a live Blender drape service could run (Dec 2026)

Written 4 Dec 2026 for the question: "can a visitor's design be draped by real Blender, not the web mesh?"
Scope: hosting only (where headless Blender cloth sim + render runs, what it costs, how fast).
The site architecture and the method comparison are separate tasks.

## 1. The short answer

- **Yes, real Blender can sit behind the site.** Blender 5.3 as a Python module (`bpy`, a pip wheel, 0.9 GB installed,
  starts in 0.6 s, 280 MB RAM) runs headless in an ordinary Linux Docker container. No GPU needed for the cloth.
- **It is not real-time.** One garment piece (12k verts, 150 frames) took **113 s** on this 4-vCPU box (measured,
  section 3). A live request therefore means "web preview instantly, Blender-quality drape 1-3 minutes later".
- **The thing that makes it feel instant is a cache.** The capsule is a finite catalogue (Nine pieces x sides x
  sizes x zip combos). Pre-bake every combination with the same Blender script and serve the GLBs from
  Cloudflare (R2 or Pages). Visitors get Blender drapes in under a second; only new combinations go to the live
  service, and each result is cached forever after. `studio/js/prepared-drapes.js` already loads baked GLBs.
- **Primary: Cloudflare Containers** behind a Worker, results in R2 (the site is already on Cloudflare; one
  account, one deploy, about $5/month plus roughly $7-10 per 1,000 fresh drapes).
- **Zero-cost fallback for judging: the pre-baked library** (static files, $0, no cold start, nothing to break),
  with the founder's own computer behind a named Cloudflare Tunnel as an optional zero-cost live path.
- **GPU does not help the cloth.** Blender's cloth solver is CPU-only. A GPU only speeds the final render, and the
  render can be done in the browser from the baked GLB anyway. Do not pay for GPU hosting for this.

## 2. What one request does

1. Browser sends the design (piece id, size/body, side, zip line, fabric preset) to a Worker.
2. Worker hashes the parameters, checks R2. Hit: return the GLB (+ still) URL. Miss: start a job.
3. Container runs `bpy`: build panels from the 2D pattern, sew/pin at the zip line, simulate 100-250 frames,
   export GLB (about 200 KB, as in `scratch/hero/understand/drape/glb/`), optionally render one still.
4. Container writes GLB/PNG to R2; browser polls (or gets a push) and swaps the web mesh for the Blender drape.

The browser renders the returned GLB with the site's own materials, so the server render step is optional
(a "hero still" only). This matters for hosting: without a server render, no host needs a GPU or OpenGL.

## 3. Measured on this machine (4 Dec 2026)

Machine: this cloud sandbox, 4 vCPU Intel Xeon @ 2.3 GHz, 15 GB RAM, no GPU, Blender 5.3.0 (`bpy`, Python 3.13).
Another agent was rendering in a headless browser at the same time, so treat these as upper bounds.
Script: `scratch/hero/capsule/blender-live/bench/bench.py` (grid cloth on a cylinder+ellipsoid body proxy,
collision on, self-collision off, quality 8, collision quality 4: the same settings as the earlier wrap drapes).

| Test | Result |
|---|---|
| `import bpy` + empty scene | 0.5-0.6 s, 280 MB RSS |
| Cloth 12,100 verts, 150 frames, 4 cores | **113 s** (0.76 s/frame) |
| Cloth 12,100 verts, 40 frames, 1 core | 34.4 s (0.86 s/frame) |
| same, 2 cores | 26.1 s (0.65 s/frame) |
| same, 4 cores | 22-26 s (0.56-0.65 s/frame) |
| Cycles CPU still, 1024x1024, 64 spp + denoise | 7.5 s (subject small in frame; budget 15-40 s for a full-frame figure) |
| Cycles CPU still, 128 spp + denoise | 8.0 s |
| EEVEE still, headless, no GPU | **fails to start**: no Vulkan 1.1, no `libEGL.so.1` |

Earlier real drapes in this repo agree: the wrap piece (11,760 verts, 140 frames) took 47-119 s per run
(`scratch/hero/understand/drape/logs/*.json`, 0.23-0.85 s/frame).

What this means for sizing:

- **Cloth scales poorly past 2 cores** (1 core 0.86 s/frame, 2 cores 0.65, 4 cores about 0.6). Community reports
  say the solver is essentially single-threaded per cloth object; our numbers show some gain to 2 cores, little
  after. So the right instance is **1-2 vCPU**, and throughput comes from running several instances (or several
  pieces in parallel), not from big machines.
- **Rule of thumb on a 2-vCPU cloud core of this class:** about 0.05 ms per vertex per frame.
  5k verts x 100 frames is about 25-35 s; 12k x 150 is about 90-115 s; 15k x 250 is about 3-4 min.
  Newer CPUs (AMD EPYC Genoa, Apple M-series) are likely 1.3-2x faster per core (estimate, not measured).
- **EEVEE needs a GPU context** (EGL or Vulkan). On a GPU-less container it either fails (as here) or must fall back to
  Mesa llvmpipe software GL, which is reported as very slow and is untested here. On CPU hosts use **Cycles CPU**
  for any server still, or skip the server still and render the GLB in the browser.
- **Memory is small**: well under 1 GB for one piece. 4-6 GiB instances are plenty.

## 4. The hosts compared

Cost per 1,000 requests assumes a cache miss each time, 150 s wall per request (sim about 120 s plus startup, export,
upload; no server render unless stated), list prices, before free allowances. "Free" = what a new account gets.

| Host | Blender 5.x in Docker | Hardware we'd use | Time per piece (12k v, 150 f) | Cold start | Cost / 1,000 | Free | Setup effort | Account |
|---|---|---|---|---|---|---|---|---|
| **Cloudflare Containers** | Yes (linux/amd64 image, up to 20 GB) | standard-3: 2 vCPU, 8 GiB | ~2 min | 1-3 s documented for typical images; expect ~5-15 s for a 2 GB image (estimate) | **~$7-10** | ~75 drapes/month included in the $5 Workers Paid plan | Low-medium (Worker + Durable Object + Dockerfile, `wrangler deploy`) | Existing Cloudflare account, must be on Workers Paid ($5/mo) |
| **Google Cloud Run (CPU)** | Yes | 2 vCPU, 4 GiB, request-based billing | ~2 min | Seconds (image size dependent; not measured) | **~$10** (2 vCPU) to ~$17 (4 vCPU) | ~500 drapes/month free (180k vCPU-s, 360k GiB-s) | Medium (GCP project, Artifact Registry, billing) | Google Cloud + billing card |
| **Cloud Run + L4 GPU** | Yes (CUDA image) | 1x L4 + 4 vCPU/16 GiB | ~2 min sim + ~2-5 s GPU render | ~5 s to GPU-ready (Google) | **~$40-45** | GPU not in free tier | Medium | Same; no quota request needed for L4 (GA post, Jun 2025) |
| **Fly.io Machines** | Yes (any Docker image) | performance-2x (2 dedicated vCPU) | ~1.5-2 min | Stopped machine restarts in seconds (not measured) | **~$4-7** | No free tier; short trial | Medium (`fly launch`, machines API for per-job VMs) | Fly account + card |
| **Modal** | Yes (official Blender example uses `pip install bpy`) | 1-2 physical cores (2-4 vCPU) | ~1.5-2 min | A few seconds; memory snapshots cut it further | **~$6** (preemptible) to ~$18 (non-preemptible) | $30/month credit (about 1,500-5,000 drapes) | **Lowest** (one Python file, `modal deploy`) | Modal account (GitHub login) |
| **RunPod Serverless** | Yes (custom worker image) | 16 GB GPU class (CPU workers exist, price not found) | ~2 min (GPU idle during sim) | Seconds with FlashBoot (vendor claim) | **~$24** (16 GB GPU, $0.00016/s) | None; prepaid credit | Medium (handler + image + endpoint) | RunPod account + credit |
| **Hugging Face Spaces** | Yes (Docker Space) | CPU Upgrade: 8 vCPU, 32 GB, $0.03/h | ~2 min, 3-4 jobs in parallel | Always on when paid; free tier sleeps after 48 h idle | **~$1-2** if busy; really a flat ~$22/month always-on | Free CPU Basic (2 vCPU/16 GB) listed, but 2026 reports say Docker Spaces now need a paid plan | Low (Dockerfile in a Space repo) | HF account; likely PRO ($9/mo) for Docker |
| **Founder's computer + Cloudflare Tunnel** | Yes (Docker or plain `bpy`) | Whatever it is (Apple M-series likely 1.5-2x faster per core than our box) | ~1-2 min | None if running; offline if the laptop sleeps | **$0** (electricity) | Free (named tunnel on the existing Cloudflare account) | Low (`cloudflared tunnel`, a small job server) | Existing Cloudflare account |

### Notes per host

**Cloudflare Containers** (docs pages updated 2026-12-03 limits, 2026-11-13 pricing; GA since 13 Apr 2026)
- Instance types: lite 1/16 vCPU 256 MiB; basic 1/4 vCPU 1 GiB; standard-1 1/2 vCPU 4 GiB; standard-2 1 vCPU 6 GiB;
  standard-3 2 vCPU 8 GiB; standard-4 4 vCPU 12 GiB (max per instance by default: 4 vCPU, 12 GiB, 20 GB disk).
  Custom types since Jan 2026; disk-to-memory ratio limit removed 29 Sep 2026.
- Image size limit = instance disk (max 20 GB); 50 GB total image storage per account. A `bpy` image is about 1.5-2 GB.
- No GPU offered. No fixed maximum runtime ("does not stop a container after a fixed maximum runtime", but no
  guaranteed lifetime either), so a 2-4 minute job is fine.
- Pricing (Workers Paid): $0.000020 per vCPU-second (billed on **active CPU use**), $0.0000025 per GiB-second and
  $0.00000007 per GB-second of disk (billed on **provisioned** size), 10 ms granularity, while running until it sleeps.
  Included: 375 vCPU-min, 25 GiB-h, 200 GB-h per month. Egress 1 TB/month included (NA/EU).
- Worked cost, standard-3, 150 s, about 1.5 vCPU busy on average: CPU 225 vCPU-s = $0.0045; memory 8 GiB x 150 s
  = $0.0030; disk = $0.0002. **About $0.008 per drape, $8 per 1,000**, plus the idle tail before sleep
  (set the inactivity timeout short, about 30-60 s). standard-2 (1 vCPU, 6 GiB) is about $7/1,000 but ~1.3x slower.
- Fits the stack: a Worker route (`/api/drape`) in front, a Durable Object per job (or a small pool), R2 for results.
  Snapshots (public beta, Sep 2026) could save a warmed filesystem.
- Free plan does not include Containers; Workers Paid is $5/month minimum.

**R2 for the cache** (pricing page updated 1 Oct 2026): free 10 GB-month, 1M writes, 10M reads per month,
**egress free**. A 200 KB GLB + 300 KB still per design means about 20,000 cached designs fit in the free 10 GB.

**Google Cloud Run** (pricing page fetched 4 Dec 2026, us-central1 Tier 1)
- Request-based: $0.000024 per vCPU-s, $0.0000025 per GiB-s, $0.40 per million requests; free 180,000 vCPU-s,
  360,000 GiB-s, 2M requests per month. Instance-based: $0.000018 / $0.000002, free 240k vCPU-s / 450k GiB-s.
  Billed on **allocated** vCPU, not used, so keep it at 2 vCPU.
- Limits: up to 8 vCPU / 32 GiB per instance, request timeout up to 60 minutes (from the quotas page via search).
- GPU: NVIDIA L4 $0.0001867/s (non-zonal), RTX PRO 6000 $0.00036522/s; scale to zero; ~5 s to GPU-ready.
  GPU services need at least 4 vCPU and 16 GiB (from memory of the GPU docs; docs host was not reachable to re-check).
  For cloth, the GPU sits idle for ~95% of the request.
- Cloud Run Jobs suit batch pre-baking the whole library.

**Fly.io** (2026 pricing update effective 1 Oct 2026)
- performance-4x (8 GB) $0.1833/h; per-second billing while running. performance-2x is about half.
  At 150 s: perf-2x about $0.004, perf-4x about $0.0076 per drape.
- **Fly GPUs were deprecated and became unavailable after 1 Aug 2026**, so Fly is CPU-only now.
- No free tier; trial reportedly a few VM-hours or 7 days and machines auto-stop after 5 min during the trial.
- Good fit technically (one Machine per job via the Machines API, stop when done) but a new account and card.

**Modal** (pricing via search; modal.com not reachable from this session)
- CPU $0.00003942 per physical core-s (1 core = 2 vCPU) and $0.00000667 per GiB-s on the non-preemptible list;
  lower preemptible Function rates reported ($0.0000131 / $0.00000222). Starter plan $0 + usage, **$30/month credit**.
- Modal's own docs have a Blender render example (pip `bpy` on Debian slim, CPU or GPU, fan-out over many containers).
- Lowest setup effort and the most generous free credit of the paid options. But a second platform and a
  cross-origin call from the Cloudflare site.

**RunPod Serverless** (via search; docs host not reachable)
- Flex workers scale to zero, per-second billing; 16 GB GPU class about $0.00016/s ($0.58/h). CPU workers exist,
  prices not retrieved. You pay GPU time during a CPU-bound sim, so it is the worst value here.

**Hugging Face Spaces**
- CPU Upgrade 8 vCPU / 32 GB / 50 GB at $0.03/h is the cheapest raw compute in this list (about $22/month
  always on) and fits 3-4 sims in parallel because the solver uses ~1.5 cores.
- Official docs still list free CPU Basic (2 vCPU, 16 GB, sleeps after 48 h idle), but several 2026 forum threads
  report free accounts can no longer create Docker/CPU Basic Spaces without a paid plan. Verify before relying on it.
- One Space = one container: needs an in-app job queue. A public `*.hf.space` URL, CORS to the site.

**Founder's computer + tunnel**
- Use a **named Cloudflare Tunnel** on the existing account (free). Do **not** use a quick tunnel
  (`trycloudflare.com`): hard cap of 200 in-flight requests, no Server-Sent Events, "testing only".
- Pros: $0, no new accounts, fastest iteration, same Blender as the founder uses.
- Cons: the computer must be on and awake through judging (judges test any day up to and after 11 Jan 2027), home
  upload speed, one machine = queue of 2-4 jobs, and it exposes a process on a personal machine (run it in Docker,
  accept only the drape parameters, no file uploads, rate-limit at the Worker).

## 5. Hosted "cloth simulation API" alternatives

None found that a hackathon project can call self-serve:
- **Browzwear API**: real 3D apparel platform API, access by request through support (enterprise).
- **CLO-SET API**: self-serve, but file management and data retrieval; simulation is a separate product
  ("CLO-SET Fitting").
- **Style3D**: marketing pages mention HTTP APIs for rendering and try-on; no public reference or sign-up found.
- Research systems (XRTailor "simulation as a service", GarNet learned draping) are code, not hosted endpoints.
Conclusion: run our own Blender. That also keeps the drape consistent with the founder's Blender studio work.

## 6. Does a GPU help?

- **Cloth sim: no.** Blender's cloth solver runs on the CPU; there is no GPU cloth in Blender and no announced plan.
  Our measurements show it barely uses more than two cores.
- **Rendering: yes, a lot** (Modal's example reports more than 10x for Cycles on GPU vs CPU), and EEVEE needs a GPU
  context at all. But for this site the server only needs to return geometry; the browser renders it. If a server
  still is wanted, Cycles CPU at 1024 px / 64 spp + denoise is about 8-40 s, which is acceptable next to a 2 min sim.
- So GPU hosting (Cloud Run L4, RunPod, Modal GPU) costs 3-5x more per drape for no gain on the slow part.

## 7. Recommendation

**Primary: pre-baked library + Cloudflare Containers for the long tail.**
1. Batch-bake every capsule combination offline with the same `bpy` script (this sandbox, the founder's machine,
   or a Cloud Run Job), upload GLBs to R2 (or Pages if few). Visitors see Blender drapes immediately.
2. Worker `/api/drape`: hash, R2 lookup, on a miss start a `standard-3` container job (Durable Object), return a
   job id; the client keeps the web mesh with a "draping in Blender..." state and swaps in the GLB when ready.
3. Guard spend: Turnstile on the endpoint, per-IP rate limit, a daily cap on new jobs, budget alert in the
   Cloudflare dashboard. Expected cost for a hackathon: $5/month plan + a few dollars.

Why Cloudflare over the cheaper-per-drape options: the site, DNS and deploy pipeline are already there; the Worker
can be on the same origin (no CORS, no extra secrets in the browser); R2 egress is free; Containers are GA; no new
vendor account for the founder. Runner-up if Workers Paid is not wanted: **Modal** ($30/month credit, simplest code).

**Zero-cost fallback for judging: the pre-baked library itself**, served as static files. It cannot go down, has no
cold start and costs nothing. If a live path is wanted at $0, run the same container on the founder's computer behind a
named Cloudflare Tunnel during demo sessions, with the site falling back to "closest pre-baked drape" whenever the
tunnel is offline.

## 8. Caveats and what was not verified

- Timings are from one shared 4-vCPU sandbox with a simplified body proxy, not the real avatar; real garments with
  zip-line pinning and body collision could be 1.5-2x slower. Method B (`capsule/method/blender/`) was running in
  parallel and its own timings should replace these when available.
- Cold-start numbers for a ~2 GB `bpy` image were not measured on any host.
- fly.io, modal.com, docs.runpod.io and docs.cloud.google.com could not be fetched directly from this session
  (network allowlist); their figures come from search-result extracts of the official pages and are marked above.
  Cloud Run GPU minimums (4 vCPU / 16 GiB) are from memory.
- Hugging Face free-tier status for Docker Spaces is contradictory in Dec 2026 (docs vs forum reports).
- Prices are list prices on the dates given; no account was created and no credentials were used.

## Sources (accessed 4 Dec 2026)

- Cloudflare Containers limits (updated 2026-12-03): https://developers.cloudflare.com/containers/platform-details/limits/
- Cloudflare Containers pricing (updated 2026-11-13): https://developers.cloudflare.com/containers/pricing/
- Cloudflare Containers FAQ (cold start 1-3 s, no max runtime): https://developers.cloudflare.com/containers/faq/
- Cloudflare Containers changelog (GA 13 Apr 2026, custom types, snapshots): https://developers.cloudflare.com/changelog/product/containers/
- Workers pricing ($5 Paid minimum): https://developers.cloudflare.com/workers/platform/pricing/
- R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Quick Tunnel limits: https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/do-more-with-tunnels/trycloudflare/
- Cloud Run pricing: https://cloud.google.com/run/pricing
- Cloud Run GPUs GA (2 Jun 2025): https://cloud.google.com/blog/products/serverless/cloud-run-gpus-are-now-generally-available
- Cloud Run quotas: https://docs.cloud.google.com/run/quotas
- Fly.io 2026 pricing update: https://fly.io/pricing-update/ ; Fly GPU deprecation: https://fly.io/docs/gpus/getting-started-gpus/ and https://community.fly.io/t/gpu-migration-fly-io-gpus-will-be-deprecated-as-of-july-31-2026/27110
- Fly.io free trial: https://fly.io/docs/about/free-trial/
- Modal pricing: https://modal.com/pricing ; Modal Blender example: https://modal.com/docs/examples/blender_video ; memory snapshots: https://modal.com/docs/guide/memory-snapshots
- RunPod serverless pricing: https://docs.runpod.io/serverless/pricing ; https://www.runpod.io/serverless
- Hugging Face pricing: https://huggingface.co/pricing ; Spaces hardware: https://huggingface.co/docs/hub/main/spaces-gpus ; forum reports: https://discuss.huggingface.co/t/new-free-accounts-cannot-create-cpu-basic-gradio-spaces-only-zerogpu-available/177629
- bpy on PyPI: https://pypi.org/project/bpy/
- Blender EEVEE needs OpenGL/EGL headless: https://projects.blender.org/blender/blender/issues/54638 ; https://devtalk.blender.org/t/blender-2-8-unable-to-open-a-display-by-the-rendering-on-the-background-eevee/1436
- Blender cloth CPU-only / threading: https://blenderartists.org/t/any-plans-to-make-cloth-simulation-gpu-based/1554378 ; https://devtalk.blender.org/t/multithreading-where-is-blender-slow/16921
- Browzwear API: https://browzwear.com/api ; CLO-SET API: https://style.clo-set.com/docs/closetapi ; Style3D API post: https://www.style3d.com/blog/?p=17147
