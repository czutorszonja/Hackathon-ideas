# SZUGAR Studio

**An agentic website where you design clothes by talking, and every piece zips on and off.**

[**Open the studio**](https://szugar-studio.pages.dev/) · [How it was made, in pictures](https://czutorszonja.github.io/szugar-agentic-website/) · [How it works inside](docs/TECHNICAL.md)

![The SZUGAR home page: a paper doll with cut-out clothes on pattern paper, and the words "A few pieces. Endless outfits."](docs/images/home.jpg)

Made for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/), from 28 November 2026.

## The idea

Most clothes are finished on the day you buy them. SZUGAR clothes are made of pieces. A sleeve, a longer skirt or a pair of legs
zips on, comes off, and goes on something else. All pieces follow one shared fit standard, so a sleeve by one designer fits a top
by another.

You don't need to draw or sew to use it. You tell the assistant what you want, and it designs the piece on the mannequin in your
size, drafts the sewing pattern, looks for fabric on another website and finds a seamstress near you.

## What you can do

### Design by talking

Say what you want, or show a photo. The assistant designs it on the page, in your own size and shape, and changes it as you go:
another colour, a longer skirt, gold embroidery on the hem.

![The studio: a midnight blue velvet gown with gold embroidery on the mannequin, and the chat beside it](docs/images/studio.jpg)

### Take it apart

Every piece is a garment of its own. See the pieces apart, on the mannequin or without it, and open the sewing pattern of each one,
ready to print at home or to send to somebody who sews.

![The pieces of a gown apart from each other, with the sewing pattern of the sleeve beside them](docs/images/pieces-apart.jpg)

### Watch the agents work, and stay in charge

Small robots show which agent is working, while it works. The fabric comes from [The Remnant Room](https://szugar-remnant-room.pages.dev/),
a separate website with its own agent. The assistant asks you before it contacts that website, and nothing goes into your bag
without your yes.

<p>
<img src="docs/images/workshop.jpg" width="49%" alt="The robots' workshop, with the fabric shop next door">
<img src="docs/images/permission.jpg" width="49%" alt="A card in the chat asks: Contact The Remnant Room on your behalf?">
</p>

### Mix pieces by different designers

The marketplace has 69 designs by 31 designers. You can buy one piece or the pair, and see it on a mannequin of your size.
Designers can list their own pieces, which go through a quality check first.

![The marketplace: skirts, sleeves and flared jeans as separate pieces, with prices](docs/images/marketplace.jpg)

### Use what is left

The studio knows the shape of every offcut, so it can make small things from it, such as a bow, a scarf or a purse. What you don't
use can go on the fabric shop's offcut shelf.

### Find someone to sew it

A third agent suggests two seamstresses: the closest one, who can measure you in person, and the best match for your style. It
books a fitting only after your yes. The seamstress gets the pattern and a tech pack.

![A map of seamstresses around you, with the closest and the best match](docs/images/seamstresses.jpg)

## Try it in two minutes

Open [the studio](https://szugar-studio.pages.dev/), press **Ask the studio**, and say:

1. "I'm a UK 14, pear shape"
2. "Design me a flared skirt in emerald velvet"
3. "Find me the best matching pieces"
4. "Does The Remnant Room have the fabric?" and press **Allow**
5. "What can I make from the leftovers?"
6. "Who can sew this near Leeds?"

**You don't need an AI key.** Without one, a script on the website stands in for the AI model, and the same agents do the same
work. With your own key ([AI setup](https://szugar-studio.pages.dev/ai)) you can ask for anything about clothes in your own words. The key
stays in your browser and goes only to the AI provider you choose, never to SZUGAR.

## The agents

```mermaid
flowchart LR
  You(["You"]) <--> A["Assistant<br>talks to you, designs,<br>changes the outfit"]
  subgraph S["SZUGAR Studio"]
    A <--> C["Cutting room<br>patterns, fabric needed,<br>prices"]
    A <--> F["Fitting room<br>finds a seamstress,<br>books a fitting"]
  end
  subgraph R["The Remnant Room, another website"]
    B["Shop assistant<br>fabric, stock, leftovers"]
  end
  A <-->|"only after you press Allow"| B
```

The agents run in your browser. Both websites publish what their agents are and what they may do, so other agentic websites can work with them too:

| Website | Manifest | Agent network |
| --- | --- | --- |
| [SZUGAR Studio](https://szugar-studio.pages.dev/) | [agent-manifest.json](https://szugar-studio.pages.dev/agent-manifest.json) | [szugar_studio.network.json](https://szugar-studio.pages.dev/szugar_studio.network.json) |
| [The Remnant Room](https://szugar-remnant-room.pages.dev/) | [agent-manifest.json](https://szugar-remnant-room.pages.dev/agent-manifest.json) | [remnant_room.network.json](https://szugar-remnant-room.pages.dev/remnant_room.network.json) |

## What is real, and what is a demo

- **Real:** the agents, the permission cards, the sewing patterns, the fabric calculations, and the towns and distances on the map.
- **Made up for the demo:** the designers, the 35 seamstresses, their reviews, the shop and its stock. Nobody is contacted, and no
  payment is taken.
- **Not proven yet:** the patterns are drafted and tested by the computer, but nobody has sewn one. Always make a test version in cheap fabric first.

## What is in this repository

| Folder | What it is |
| --- | --- |
| [`studio/`](studio/README.md) | The SZUGAR Studio website and its agents |
| [`fabric-shop/`](fabric-shop/README.md) | The Remnant Room website and its agent |
| `standard/` | The SZUGAR Fit Standard: the sizes and joins that make every piece fit |
| [`docs/`](docs/README.md) | The timeline, the technical notes, the brand book and the working notes |
| `scripts/` | Tools that build the pictures, the pages and the hosted version |
| [`deploy/`](deploy/DEPLOY.md) | How the two websites go online |

## Run it on your computer

You need Node.js 22 or newer and the challenge's starter kit.

```shell
git clone https://github.com/cognizant-ai-labs/agentic-web ../agentic-web
S=../agentic-web/skills/agentify-website/scripts
node $S/serve_site.mjs studio --port 8080 --open-as 127.0.0.1
node $S/serve_site.mjs fabric-shop --port 8081 --open-as localhost
```

The studio opens at `http://127.0.0.1:8080/` and the shop at `http://localhost:8081/`. The two names are different on purpose: each
website keeps its own key cookie.

```shell
npm test    # every automatic check: studio, shop and hosting
```

[Technical notes](docs/TECHNICAL.md) has the rest: checking the agent networks, hosting, and how the garments are drawn.

## Who made it

SZUGAR is the idea and brand of Szonja Czutor, who made every design decision. The code was written by AI coding assistants under
Szonja's direction. [The timeline](https://czutorszonja.github.io/szugar-agentic-website/) shows how it went, step by step, and
[the longer story](docs/TIMELINE.md) tells why.

## Licence

This project is **not open source**. Copyright © 2026 Szonja Czutor, all rights reserved. The repository is public so that it can be
judged in the challenge. Please do not copy it, build on it, or release something that closely imitates it, even if renamed or
changed in minor ways, without written permission. See [`LICENSE`](LICENSE) for the full terms, including the permissions for the
challenge's judges.

The project also uses open knowledge and tools by other people, which stay under their own licences. They are listed in
[Credits and licences](docs/TECHNICAL.md#credits-and-licences).
