# SZUGAR: submission checklist

Open Agentic Web Challenge (Devpost). Deadline 11 Jan 2027.
Main focus: the agentic website. The clothes are the example.

Live sites:
- Studio: https://szugar-studio.pages.dev/ (the address to submit)
- The Remnant Room: https://szugar-remnant-room.pages.dev/ (the partner site; say in the form what it does)

## 1. What to submit (Devpost requirements)

| Requirement | Status |
|---|---|
| Public site URL | Done: Studio |
| Conforming `.json` agent network | Done: `szugar_studio.network.json` and `agent-manifest.json`; Stage 1 PASS |
| Runtime that runs the network in the browser | Done: nsDeploy runtime |
| Interface to talk to the agents | Done: the Ask panel |
| LLM and key settings (optional) | Done: Otari by default; the visitor brings their own key |
| Agents work with the website | Done: 12 actions on the page, plus one read-only action for The Remnant Room (design, change the outfit, set the fabric, estimate fabric, ...) |
| Agents work with another agentic site | Done: Studio asks The Remnant Room, after the visitor agrees |
| Can be called by other agentic sites | Done: the action bridge shares the fabric estimate |
| Text description | Done (22 Dec): [DEVPOST-FORM.md](DEVPOST-FORM.md), except two lines in the founder's own words |
| Demo video, under 2 minutes, founder's own voice, on YouTube, no third-party music | **To do**: script below in section 5; the founder records it |
| Screenshots | **To do**: 3 to 5 clean shots of the agent flow |
| Otari account email and 1–2 sentences of Otari feedback | **To do**: the founder fills these in on the form |
| Tools shared with the community (optional, counts for Potential Impact) | Optional: list SZUGAR in the challenge repo's `docs/agentic_websites.md` |

## 2. Spec check (worldwide_agentic_web_mvp_spec.md, §6 interoperability checks)

| §6 check | Status |
|---|---|
| Publish a **two-agent** network and a manifest over HTTPS | Done (19 Dec): Studio's assistant plus the internal agents `szugar_cutting_room` (patterns and fabric) and, since 28 Dec, `szugar_fitting_room` (a seamstress and a fitting) |
| Run in the browser on the default router; BYOK path too | Done |
| Call an internal agent, and a grounded capability (MCP or site action) | Done: the assistant asks the cutting room, which reads the page with a site action (tested) |
| After approval, load a named network from a second origin and run it locally | Done: remnant_room, behind a consent card |
| The second site never receives the user's key and cannot change the router | Done: Stage 1 checks this |
| Private context is absent at the peer unless a named field is allowed | Done (19 Dec): explicit `allow` rules that name no field, on both sites; a test shows a partner call carries no private value |
| Invalid network, cycle, over-budget request and denied origin all stop with visible errors | Handled by the runtime; could show one in the video (optional) |

Note (19 Dec): the challenge kit's newer build tool (from 5 Dec) wants each agent to list its own page
actions, and its newer runtime supports that. Our sites still run the older runtime they were built
with; the judges' Stage 1 script passes on them. Moving to the new kit is optional and a separate
decision. Done 21 Dec: both sites moved to the newer kit, and Stage 1 still passes.

## 3. Site clarity (keep it small)

- The homepage says in one screen what the agents do and how that matches the brief.
- One demo path: a sample outfit → ask the assistant to change it → it asks The Remnant Room for fabric (consent card) → it asks before ordering.
- Hide or trim pages that don't serve that story (the 47-garment grid, extra Collection pages).

Done 20 Dec: the hero opens with "An open agentic website", one line on what the assistant does,
four chips (in your browser, your key, a second site, asks first) and **What the agents do**,
a four-step section with an **Ask the assistant** button and links to the manifest and network
JSON. The 47 grid, the featured jumpsuit and the Collection nav link left the home; the
collection pages still exist at `collection/`. The home is 2,931 px tall at 1440 (was 4,265).

## 3b. Office hour answers (17 Dec) and what they mean for SZUGAR

The founder shared the FAQ from the 17 Dec office hour. Where it and the Devpost rules differ, the rules apply.

- Run the conformance script before submitting, on the exact URL submitted. We run it after every deploy (Stage 1 PASS on both sites).
- The submitted URL must serve agent-manifest.json. Submit https://szugar-studio.pages.dev/ (it does).
- Keep both sites live from 11 Jan to at least 18 Jan. Cloudflare Pages; don't change the project names.
- Partner sites: only the submitted URL is checked. List The Remnant Room in the manifest (allowed_peers: done) and say in the form what it does. Ask before contacting it (the consent card: done).
- Keys: accept any OpenAI-compatible endpoint (Otari, OpenAI, Anthropic and others). Your AI setups (ai.html) offers the runtime's providers plus "Another OpenAI-compatible API". A visitor's key goes straight from the browser to the provider and never to SZUGAR. The only server code is the small script for the no-key chat, which refuses keys and keeps nothing. Say this in the form: a key reaching SZUGAR disqualifies.
- No-key mode is allowed, but it "must still run the agent network instructions", with the fallback behind the manifest's base URL. Done (20 Dec): with no key, the runtime runs the real network against a scripted model at `/fallback/v1` (the manifest's `base_url`, `publisher_funded: true`). Each agent's instructions and tools go to it, it answers one step at a time, and the tools, the cutting room and The Remnant Room (after the visitor allows it) run for real; the workshop shows each step. It refuses any request carrying a key, and keys go only to `byok_router` or the visitor's own provider.
- Runtime: both sites carry the kit's runtime of 21 Dec (agentic-web `a54a1e4`), unedited, and each agent lists the site actions it may call. Otari accounts in the EU region can sign in too.
- Judging: technological implementation, design, potential impact (community contribution counts here: the charity offcuts, the open skills pack, the callable bridge), quality of the idea. Useful, unique ideas score; generic shop demos less.
- Security and injection resistance count a lot: highlight it in the form (consent card before the other site, private-context rule so no personal data goes to partners, confirmation for anything irreversible (since 28 Dec also in the Studio: booking a fitting), keys never leave the browser except to the provider, partner actions limited by caller origin).
- Judges read the form first, then the video, then try the site. Put keywords in the form: agentic web, agent manifest, two agent networks, cross-site, consent, BYOK, Otari, offcuts, zero waste, reversible, modular clothing.
- A labelled persona switch is welcome when a flow has two roles. Optional for us: The Remnant Room's own window could show the shop's side.
- Synthetic data is fine if labelled (the footer says it is a fictional demo; keep that).
- Video: the real site, under 2 minutes; say when a part is sped up.

## 4. Text description

Ready to paste, field by field: [DEVPOST-FORM.md](DEVPOST-FORM.md).

## 5. The video: what goes in the two minutes

One story, not a list of features: **my size and my wish, changed until it is right, what goes with it, its
pattern, its fabric, its leftovers, who can sell a design here, and who sews it.**
Each part shows one thing the judges look for. This is only the picture: the founder says why it matters, in their
own words, which are kept on their computer and not in this public project.

| Time | On screen | What it proves |
|---|---|---|
| 0:00 | The Home film | The idea: a few pieces, endless outfits |
| 0:18 | **Meet the agents**: the stylist, the cutter, the shopkeeper on another website | Which agents work here |
| 0:24 | "I'm a US 4. Design me a column skirt in ivory silk" | The agent works on the page: the mannequin takes your size, and a new garment appears |
| 0:34 | "Make it floor length with a slit", "Now in black silk", "Add gold art deco embroidery", played faster and marked so | The agent builds the design with you: the cut, the fabric, the embroidery |
| 0:42 | "Find me the best matching pieces", with **See your agents at work** open | The agents run in the browser: the stylist searches the marketplace and dresses the mannequin |
| 0:54 | **Sewing patterns**, down to the embroidery at real size | Something real to make it from, in this size |
| 0:59 | "Does The Remnant Room have the fabric?", then **Allow** | A second website with its own agent, and only after your yes |
| 1:08 | "Add 3.5 m of black silk to my bag", **Allow**, confirm in the shop's window | It can't buy behind your back; your key never goes to the shop |
| 1:18 | "What can I make from the leftovers?", **Allow**, "Make the headband" | Useful in real life: less waste, made in your own fabric |
| 1:27 | The marketplace: past several designers to one design with its prices, then **List a piece**, with the designer's 80% share | Who it is for: anyone can sell a design here, and keeps most of the price |
| 1:41 | "Who can sew this near Manchester?", the map with the closest and the best match, "Book the best match", **Yes, book it**, then their profile | A third agent, for real life: a local seamstress, booked only after your yes. Sewing gets paid too |
| 1:51 | The finished outfit | The last line, held still |

- **One sentence each, no clicking:** every chat is saved with its design, so you can come back and carry on; it also
  works with no AI key.
- **Leave out** (they are in the text and judges can try them): the AI setup page (never film a key), voice typing,
  History, Undo and Redo, the size lists, the 3D scan, the phone layout.
- **Film it with your own AI key.** The player opens its own clean browser, so it cannot see the key saved in yours.
  `--set-up` opens a separate demo browser where you paste the key once, off camera; `--with-my-ai` films with it.
  Answers differ each time, and waits are marked "sped up" on the picture and shortened. Try the sentences first.
- **Keep one take without the key as the spare.** There a small script stands in for the AI model, while the agents,
  their tools and the second website run for real. If you use that one, say so once near the start.
- **One swap worth making**, if it works well with your own key: in place of the black skirt, one free wish of
  yours, or a photo dropped into the chat with "like this, but shorter". It shows a real AI model at work.
  Another piece leaves other leftovers, so play the story through once and ask for a thing that is offered.
- **To film it:** open this project in a Claude session on your own computer and say "I am demo-ready". It plays the
  steps in a browser and records the screen (`scripts/demo/`, `.claude/skills/demo-ready/`). The voice is yours: the
  rules ask for "the Entrant explaining the Project (not AI generated)". Under 2:00; no music; if a wait is sped up,
  the picture must say so.

## 6. Order of work

1. ~~Two-agent network (the §6 gap) and an explicit private-context rule; re-run Stage 1.~~ Done 19 Dec.
2. ~~Homepage clarity and trimming.~~ Done 20 Dec.
3. ~~The marketplace garments, their pictures, new designs without a key and the things made from leftovers.~~ Done 25 Dec.
4. Then the screenshots and the video, so they show the finished site (founder, 22 Dec).
5. The founder records the video and fills in the form.
