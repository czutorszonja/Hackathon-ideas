# SZUGAR — Open Agentic Web Challenge entry

## Live sites

| Site | Address | What it is |
| --- | --- | --- |
| **SZUGAR Studio** (the submitted site) | **https://szugar-studio.pages.dev/** | Design and fit modular, reversible clothes with an assistant that works on the page |
| **The Remnant Room** (its partner site) | **https://szugar-remnant-room.pages.dev/** | A fictional deadstock fabric shop with its own agent; the Studio asks it for fabric once the visitor agrees |

For agents and for checking, both sites publish their manifest and their agent network:

- Studio: [agent-manifest.json](https://szugar-studio.pages.dev/agent-manifest.json),
  [szugar_studio.network.json](https://szugar-studio.pages.dev/szugar_studio.network.json)
- The Remnant Room: [agent-manifest.json](https://szugar-remnant-room.pages.dev/agent-manifest.json),
  [remnant_room.network.json](https://szugar-remnant-room.pages.dev/remnant_room.network.json)

To use your own AI key, open [Your AI setups](https://szugar-studio.pages.dev/ai). The chat also
works without one.

## What it is

Two open agentic websites, built for the
[Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). SZUGAR Studio measures
you, finds your fit band or drafts made-to-measure patterns, and builds an outfit from reversible
pieces whose sleeves, lengths and legs zip on: the Studio's own basics, 69 designs in a marketplace of
31 designers, or something the assistant designs for you. The assistant works with a second
agentic site, The Remnant Room, which supplies deadstock crepe cut to the Studio's patterns,
through consent-gated calls and the shop's own basket window. A third agent, the fitting room,
finds a seamstress to sew the outfit: the closest one, and the best match for the style. It books a
fitting only after the visitor's yes, and the seamstress gets the pattern with a tech pack, one PDF.
The 35 seamstresses are made up; the towns and the distances are real.

**SZUGAR** makes modular, reversible **Puzzleware** that grows with your body: bases and zip-on
pieces, each two full layers in two colours. The pieces join because they follow the **SZUGAR
Fit Standard** (`standard/szugar-fit-standard.js`): fit bands A–F (or made to measure), adjusters
that take a piece in by up to 10 cm, and fixed join circumferences per band. The standard is
public, so any designer can cut to it; the demo shows the Studio, a marketplace of fictional designers and
one supplier.

**The basics.** Every outfit can start from twelve reversible everyday pieces in matte wool crepe
(Ink, Pearl, Camel, and Oxblood inside the waistcoat). Between them they make 47 garments, before
any marketplace design or one of your own is added:

| Tops | Sleeves (zip onto the crew top's cap) | Skirt | Trousers |
| --- | --- | --- | --- |
| Crew top (Pearl / Ink), Waistcoat (Camel / Oxblood) | Long, Elbow, Bell (Pearl / Ink) | Mini base, Knee length, Midi length (Ink / Camel) | Shorts base, Knee legs, Slim ankle legs, Wide legs (Ink / Camel) |

A garment is a distinct set of pieces: 5 top states and 7 lower states make 5 + 7 + 5 × 7 = 47
(colourways and reversals are never counted). A top with a lower is a dress, playsuit or
jumpsuit only when every worn face matches in colour; otherwise it is "Top + lower". Every join
shows as a thin tonal zip tape, and the pieces can be pulled apart on the figure. The pieces and
the count live in `studio/js/capsule.js`. Any piece can also be made in any other fabric and
colour The Remnant Room stocks, on request: pick it under **Fabric** (**Other fabrics**) or ask
the assistant ("make the bell sleeves in rust viscose").

| Folder | Site | Network | Local URL |
| --- | --- | --- | --- |
| `studio/` | **SZUGAR Studio**: Home, the designers' Marketplace, the Seamstresses near you, How it works with the twelve basics, and a collection of six looks and all 47 garments the basics make; try the sample on the 3D figure, zip pieces on and off, reverse them, pull them apart, save looks; an assistant that changes the outfit and designs original garments from photos, words or both; measure (tape or 3D scan), fit band or made to measure, the sleeves, lengths and legs, any piece in any fabric the shop stocks, print-at-home patterns, both fabrics' metres and leftovers | `szugar_studio` | http://127.0.0.1:8080/ |
| `fabric-shop/` | **The Remnant Room** (demo): deadstock fabric; the capsule's wool crepe and an Oxblood remnant, each saying what it cuts, and the other fabrics a piece can be made in; reversible pairs | `remnant_room` | http://localhost:8081/ |

The studio's assistant asks the supplier for deadstock fabric for both faces, only after the
visitor allows it on a consent card; adding to the shop's basket happens in the shop's own
window. The agents run in the browser. Visitors bring their own AI key, which goes straight to the
provider they choose and never to SZUGAR. The only server code is a small script that answers
the chat when there is no key: it takes no keys and keeps nothing
(default router: hosted Otari, model `alibaba/qwen3.8-flash`). The shop is a fictional demo:
no payment, nothing made or posted.

The partner sites SZUGAR × Pipacs and SZUGAR × Kavics were retired on 13 Dec 2026: their
sleeves, lengths and legs are part of the Studio's capsule, and their old addresses redirect
to the Studio (`deploy/retired/README.md`).

## Run locally

Needs Node.js 22+ and the challenge's starter kit (for the build and serve scripts):

```shell
git clone https://github.com/cognizant-ai-labs/agentic-web ../agentic-web
S=../agentic-web/skills/agentify-website/scripts
node $S/serve_site.mjs studio --port 8080 --open-as 127.0.0.1
node $S/serve_site.mjs fabric-shop --port 8081 --open-as localhost
```

The host names matter: the runtime keeps its key cookie per host name, and it treats only
`localhost`, `127.0.0.1` and `[::1]` as local. So the two sites use two host names: the studio
(`127.0.0.1`) and the supplier (`localhost`), each with its own key cookie.

## Test

```shell
npm test                                     # every unit test (studio, supplier, hosting scripts)
npm run test:studio                          # or one part: test:studio, test:shop, test:hosting
node $S/build_network.mjs studio/szugar_studio.hocon --manifest studio/agent-manifest.json --check
node $S/build_network.mjs fabric-shop/remnant_room.hocon --manifest fabric-shop/agent-manifest.json --check
```

## Hosting

Each site needs its own HTTPS address. Cloudflare Pages (free, reads each site's
`_headers`) is set up in `deploy/DEPLOY.md`, with Netlify
as the alternative; GitHub Pages does not work, because all its project sites share one
origin. Going live is one command, which a Cloudflare build runs for you:

```shell
node scripts/set-origins.mjs cloudflare --out deploy/dist
```

It writes the two sites, pointed at each other's hosted addresses (`deploy/origins.json`),
into `deploy/dist/studio` and `remnant_room`, ready to upload, and checks that no local
address is left. Without `--out` it rewrites the repository in place and rebuilds and checks
both networks;
`node scripts/set-origins.mjs local` brings back the committed files byte for byte. Keep
the `local` profile in commits: the tests and the run commands above expect it.

```shell
node --test "scripts/tests/*.test.mjs"   # set-origins on a temporary copy
```

## The demo in 90 seconds

Home → **Ask the studio** → "I'm a US 10, pear shape" (the mannequin takes that size) → "Design me a
flared skirt in emerald velvet" → "Find me the best matching pieces" → "Does The Remnant Room have the
fabric?" and **Allow** → "Add 2 m of emerald velvet to my bag", **Allow**, and confirm in the shop's own
window → "What can I make from the leftovers?" and **Allow** → "Make the neck scarf" → "Who can sew this
near Leeds?" → "Book the closest one" and **Yes, book it**. Every chat stays in
**History**, with its design and its sewing patterns, until the visitor deletes it. Without an AI key,
the same agent network answers the same sentences: a script on this site stands in for the model
(`studio/README.md`, "The chat without an AI key").

## How the garments are drawn

Every garment on the sites is drawn live in the visitor's browser from its drafted pattern (the
"tailor-hang" method: `studio/js/tailor-hang.js` and the capsule draw path in
`studio/js/garment-mesh.js`), on a linen dressmaker's form, in matte crepe with a fine normal and soft
ambient occlusion (`studio/js/preview3d.js`). No site loads a Blender drape or a baked model,
and the figure is drawn in the visitor's browser. The Blender scripts used to compare methods are kept as an offline tool
only, in `scripts/drape-library/` (see its `README.md`); nothing under `studio/` or
`fabric-shop/` loads anything from it.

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
- **Collection looks.** Six capsule looks (`studio/js/capsule.js` `CAPSULE_LOOKS`, read by
  `studio/js/config.js` `PRESETS`): Tee + mini, Long-sleeve midi dress, Waistcoat + pencil skirt
  (the one Oxblood face), Elbow-sleeve top + slim trousers, Waistcoat wide-leg jumpsuit and
  Bell-sleeve top + bermudas. Together they use all twelve pieces.
- **Your size and shape.** Tell the agent "I'm a UK 14, pear shape, small bust" (US, EU, French, Italian,
  German, Spanish, Australian and Japanese sizes work too) or choose it on Fit to
  me: the mannequin takes that body, with or without a key, and the clothes are drawn on it
  (`studio/js/body-types.js`, `studio/js/grade.js`). It is an estimate until you measure, and says so.
- **New designs without a key.** "Design me a flared skirt in emerald velvet", then "longer", "add bell
  sleeves", "another one": `studio/js/designer.js` turns the words into a cut the Studio can draft, and the
  page's own design tool checks and draws it. "Find me the best matching pieces" keeps what you wear and
  adds the rest from the marketplace.
- **Things from the leftovers.** The cutting layout is opened out as it lies on the fabric, and one to three
  small makes are placed in its real gaps, side by side (`studio/js/offcut-makes.js`, `lay-picture.js`), for
  the outfit you wear and for each marketplace design. Say yes and it is made from your own fabric, shown cut, sewn and done, worn on the
  mannequin where it can be, and can be offered on The Remnant Room's offcut shelf.
- **Home and collection.** The homepage is four full pages: "A few pieces. Endless outfits." with a paper
  doll to dress, the story, the agents at work (which opens the marketplace) and **What the agents
  do** (one real order from request to leftovers). How it works has its own page in the menu. The
  order's layout, metres and prices, and the marketplace's numbers, are written by
  `scripts/build-collection.mjs` from the site's own code.
- **Two prices.** Every design shows its pattern licence (£20 to £40) and what it costs made to
  order: the licence, the fabric measured on its own layout, and the hours (`studio/js/prices.js`).
  `studio/collection/` lists the six looks and the 47 garments, with a static page per look
  (front, back, three-quarter, the pieces apart, what else the pieces make; no agent runtime,
  readable without JavaScript). Every picture is a small still of the studio's own 3D stage. To
  re-render after a look changes, start the local sites and run:

  ```shell
  node scripts/render-stills.cjs        # studio/media/looks/<id>/*.webp and stills.json (Playwright)
  node scripts/render-hero-stills.cjs   # studio/media/hero/stills/ (hero loop, How it works, chart, flat lay; AVIF and WebP)
  node scripts/build-collection.mjs     # studio/collection/*.html and the Home blocks (--check to compare)
  ```

The tools, the budget and the privacy rules are in `studio/README.md` ("Designing"). The look of
both sites (warm ivory, near-black ink, one accent per site; DM Sans, with DM Serif Display and Caveat on the home page), the
capsule palette, fabric and linen figure, the zip-tape and pieces-apart rules, photography, the
shared labels, the components and the logo rules are in `docs/brand.md`. What changed when the
capsule replaced the earlier hero look, and which tests went with it, is in
`docs/hero/CHANGES.md`. Reference photos stay in the visitor's browser tab and go only to the AI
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
| Gibbs UK postcode districts | CC0 | Where a UK postcode is, for the distance to a seamstress |
| GeoNames, through `all-the-cities` (MIT) | CC BY 4.0 | Where towns are, for the same; shortened |
| Poly Haven panoramas | CC0 | The rooms behind the seamstresses' photographs |
| Poly Haven fabric scans | CC0 | The fabric of the marketplace garments and the Remnant Room's fabric pictures (`studio/media/cloth/CREDITS.md`, `fabric-shop/media/cloth/CREDITS.md`) |
| Art Direct | MIT | The method for two or three alternatives that differ in cut |
| Editorial Portfolio Chapters | MIT | The order of a collection look page: the whole look, then the detail that explains it, then the next look |

Lumina Studio's fashion-production guide has no licence, so it was read for ideas only; the
Lookbook guide is SZUGAR's own text. Full credits, commits, changes and licence texts:
`studio/skills/ATTRIBUTION.md` and `studio/skills/LICENSES/`. The fonts, DM Sans, DM Serif Display
and Caveat (`@fontsource` packages), are under the SIL Open Font License; each licence file is
beside the fonts in the site's `fonts/` folder, and so is the list of the 16 fonts that letter the seamstresses' names
(`studio/fonts/OFL-labels.txt`); Three.js is MIT. The Fashionpedia annotation licence is still to be confirmed
against the project's own page
(see `studio/skills/ATTRIBUTION.md`).

## Drafting method

The blocks follow Aldrich, *Metric Pattern Cutting for Women's Wear*, adapted to the Fit
Standard (`studio/js/garments/`). Always make a toile first. See `PLAN.md` for the plan
and the standard.
