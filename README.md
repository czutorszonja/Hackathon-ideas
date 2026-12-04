# SZUGAR — Open Agentic Web Challenge entry

A collective of open agentic websites, built for the
[Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). **SZUGAR** makes
modular, reversible **Puzzleware** that grows with your body: bases and zip-on pieces, each
a print on one side and a plain on the other. Independent designers sell pieces that join
because they all follow the **SZUGAR Fit Standard** (`standard/szugar-fit-standard.js`):
fit bands A–F (or made to measure), adjusters that take a piece in by up to 10 cm, and
fixed join circumferences per band.

| Folder | Site | Network | Local URL |
| --- | --- | --- | --- |
| `studio/` | **SZUGAR Studio**: an assistant that designs original garments from photos, words or both; six example looks and an editorial collection; measure (tape or 3D scan), fit band or made to measure, Puzzleware outfit builder with pieces from the collective, 3D preview inside out and as your body changes, print-at-home patterns, both cloths' metres and leftovers | `szugar_studio` | http://127.0.0.1:8080/ |
| `designers/pipacs/` | **SZUGAR × Pipacs** (fictional): liquid thorn and liquid chrome, with signal-red plains | `pipacs` | http://[::1]:8082/ |
| `designers/kavics/` | **SZUGAR × Kavics** (fictional): mercury satin and pearl holo, with pearl, lilac and ice plains | `kavics` | http://[::1]:8083/ |
| `fabric-shop/` | **The Remnant Room** (demo): deadstock fabric, reversible pairs | `remnant_room` | http://localhost:8081/ |

The studio's assistant asks the designers for pieces in the visitor's band and the
supplier for deadstock cloth for both faces, each only after the visitor allows it on a
consent card; adding to a designer's bag or the shop's basket happens in that site's own
window. Everything runs in the browser: no server code. Visitors bring their own AI key
(default router: hosted Otari, model `alibaba/qwen3.8-flash`). The designers and the shop
are fictional demos: no payment, nothing made or posted.

## Run locally

Needs Node.js 22+ and the challenge's starter kit (for the build and serve scripts):

```shell
git clone https://github.com/cognizant-ai-labs/agentic-web ../agentic-web
S=../agentic-web/skills/agentify-website/scripts
node $S/serve_site.mjs studio --port 8080 --open-as 127.0.0.1
node $S/serve_site.mjs fabric-shop --port 8081 --open-as localhost
node $S/serve_site.mjs designers/pipacs --host ::1 --port 8082 --open-as '[::1]'
node $S/serve_site.mjs designers/kavics --host ::1 --port 8083 --open-as '[::1]'
```

The host names matter: the runtime keeps its key cookie per host name, and it treats only
`localhost`, `127.0.0.1` and `[::1]` as local. So there are three host names here: the studio
(`127.0.0.1`), the supplier (`localhost`) and the two designers, which share `[::1]` (and its
key cookie) on ports 8082 and 8083.

On a machine without IPv6 `--host ::1` cannot start. Serve the designers with
`--host 127.0.0.1 --open-as 127.0.0.1` instead: the shops work, but the studio (which asks
`http://[::1]:8082` and `:8083`) shows both designers offline, and the studio→designer
partner checks below cannot run. Run those on a machine with IPv6 (they were not run in
the IPv6-less container this was built in; the same checks pass against
`http://127.0.0.1:8082/pipacs` and `http://127.0.0.1:8083/kavics`).

## Test

```shell
npm test                                     # every site's unit tests (studio, supplier, both designers)
npm run test:studio                          # or one site: test:studio, test:shop, test:designers
node $S/build_network.mjs studio/szugar_studio.hocon --manifest studio/agent-manifest.json --check
node $S/build_network.mjs fabric-shop/remnant_room.hocon --manifest fabric-shop/agent-manifest.json --check
node $S/build_network.mjs designers/pipacs/pipacs.hocon --manifest designers/pipacs/agent-manifest.json --check
node $S/build_network.mjs designers/kavics/kavics.hocon --manifest designers/kavics/agent-manifest.json --check
```

## Hosting

Each site needs its own HTTPS address. Cloudflare Pages (free, works with this private
repository, reads each site's `_headers`) is set up in `deploy/DEPLOY.md`, with Netlify
as the alternative; GitHub Pages does not work, because all its project sites share one
origin. Going live is one command, which a Cloudflare build runs for you:

```shell
node scripts/set-origins.mjs cloudflare --out deploy/dist
```

It writes the four sites, pointed at each other's hosted addresses (`deploy/origins.json`),
into `deploy/dist/studio`, `pipacs`, `kavics` and `remnant_room`, ready to upload, and
checks that no local address is left. Without `--out` it rewrites the repository in place,
syncs the designers and rebuilds and checks all four networks;
`node scripts/set-origins.mjs local` brings back the committed files byte for byte. Keep
the `local` profile in commits: the tests and the run commands above expect it.

```shell
node --test "scripts/tests/*.test.mjs"   # set-origins on a temporary copy
```

## Design

The studio's assistant designs **original garments** within Puzzleware. Give it a description,
up to three reference photos, or both, and say what to take from each photo. It reads the photos
in two steps (first a plain description of each garment's features in Fashionpedia's terms and of
what you asked to borrow, then design parameters), writes a short garment brief and renders one
coherent look on the 3D figure, with a designer's note. Edits keep their scope: a colour change keeps
the cut, and "start over" makes a new design. Ask for options and it makes two or three looks that
differ in cut, volume, proportion or fabric behaviour, shown in one colour on the same figure. A
chosen look gets a Lookbook: front, back, side, the detail that explains it, and movement.

- **Cut, inside the Fit Standard.** `studio/js/design-spec.js` holds the design vocabulary, adapted
  from GarmentCode's design parameters: crop, point, high-low and diagonal hems; funnel, stand,
  plunge, halter, strapless and peaked strapless (sweetheart) necks; one-shoulder tops and per-side
  asymmetry; armlets that carry detached sleeves; bell, gauntlet, sculpted and one-sided sleeves;
  pleats, slits, wrap, godet, tiered and pencil skirts; column and floor legs. The joins and adjusters do not change.
- **Honest patterns.** The studio drafts the new cuts where its tests pass; anything else is shown
  and labelled as a 3D concept with the nearest base pattern. With your measurements, the Pattern
  Making skill's drafting scripts run in the browser (a one-time download of about 6 MB, asked for
  first). Always make a toile.
- **Example looks.** Orbit, Comet, Pleat static, Meridian, Half-moon and Fault line
  (`studio/js/config.js` `PRESETS`): proportion contrast rather than volume, one sharp gesture per
  piece, colour, and chrome or holo on one piece at most.
- **Home and collection.** The homepage opens on the hero look, Lode, full length with "Create a
  look" and "Try a sample brief", then three frames of the same outfit (How it works) and one
  featured look. `studio/collection/` lists each look by image, name and "Try this look", with a
  static page per look that shows the detail explaining it (no agent runtime, readable without
  JavaScript). Every picture is a small still of the studio's own 3D looks. To re-render after a
  look changes, start the local sites and run:

  ```shell
  node scripts/render-stills.cjs        # studio/media/looks/*.webp and stills.json (Playwright)
  node scripts/render-hero-stills.cjs   # studio/media/hero/stills/ (Lode, AVIF and WebP)
  node scripts/build-collection.mjs     # studio/collection/*.html (--check to compare)
  ```

The tools, the budget and the privacy rules are in `studio/README.md` ("Designing"). The look of
all four sites (the studio line: warm ivory, near-black ink, restrained silver, one accent per
site, one family, DM Sans), the shared labels, the components and the logo rules are in
`docs/brand.md`. Reference photos stay in the visitor's browser tab and go only to the AI
provider they chose, when they ask for a design from them.

## Credits and licences

The design knowledge, vocabulary and methods are original summaries, written in new words and with
changes, of open sources. The authors of these sources do not endorse SZUGAR.

| Source | Licence | Used for |
| --- | --- | --- |
| Pattern Making Skill | MIT | Drafting knowledge, and its drafting scripts run unmodified in the browser (Pyodide, MPL-2.0; CPython, PSF licence) |
| Open Design (fashion skills) | Apache-2.0 | Design knowledge topics |
| Fashion Skill | CC BY 4.0 | Styling context |
| GarmentCode | MIT | The design parameter space behind the design spec |
| ChatGarment | Apache-2.0 | The two-step method: photo to text description to parameters; edits as text instructions |
| Fashionpedia (API code; annotations) | BSD-2-Clause; CC BY 4.0 | The vocabulary for reading photos and naming designs |
| Art Direct | MIT | The method for two or three alternatives that differ in cut |
| Editorial Portfolio Chapters | MIT | The structure of the homepage and collection pages |
| Award Website Builder | MIT | Techniques only (type scale, mask reveal) |

Lumina Studio's fashion-production guide has no licence, so it was read for ideas only; the
Lookbook guide is SZUGAR's own text. Full credits, commits, changes and licence texts:
`studio/skills/ATTRIBUTION.md` and `studio/skills/LICENSES/`. The one font, DM Sans
(`@fontsource/dm-sans`), is under the SIL Open Font License, beside its files in each site's
`fonts/` folder; Three.js is MIT. The Fashionpedia annotation licence is still to be confirmed
against the project's own page
(see `studio/skills/ATTRIBUTION.md`).

## Drafting method

The blocks follow Aldrich, *Metric Pattern Cutting for Women's Wear*, adapted to the Fit
Standard (`studio/js/garments/`). Always make a toile first. See `PLAN.md` for the plan
and the standard.
