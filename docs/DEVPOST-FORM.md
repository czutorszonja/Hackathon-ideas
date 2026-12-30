# Devpost form: text to paste

Each grey box is one field; GitHub shows a copy button at its top right. Change anything that
doesn't sound like you. Still to add by hand: the video link, the screenshots, the email of your
Otari account, and the two places marked **your words**.

## Project name

```text
SZUGAR Studio
```

## Elevator pitch (200 characters at most)

```text
An open agentic website for modular, reversible clothes. Its agents design them, ask a second site for leftover fabric and book a seamstress, only with your OK, with your own AI key or none.
```

## Try it out

```text
https://szugar-studio.pages.dev/
```

```text
https://szugar-remnant-room.pages.dev/
```

```text
https://github.com/czutorszonja/szugar-agentic-website
```

## About the project

**Your words:** add one or two sentences at the start of "Inspiration" on why you make clothes this way.

```markdown
## Inspiration

Clothes are usually made for one size and one look, and the fabric left on the cutting table is thrown away. SZUGAR makes "Puzzleware": tops, skirts and trousers whose sleeves, lengths and legs zip on and off, that turn inside out into a second colour, and that adjust as your body changes. That is a lot of choices for one person to work through, which is a good job for agents that can see the page and work on it with you.

## What it does

SZUGAR Studio is an open agentic website. The chat answers a visitor's first questions and opens the page they need: the marketplace to browse, or the studio to design. In the studio an empty 3D mannequin waits. Ask for something in plain words and the agents do it there:

- **They change the clothes.** "Zip bell sleeves onto my crew top and make them rust viscose." The agents have 12 actions on the page: they zip pieces on and off, change fabric and colour, give the mannequin your size and shape ("I'm a US 10, pear shape": UK, US, European and other sizes all work) and design a new garment from your words or photos. The cutting room agent drafts the sewing pattern.
- **Every piece comes apart.** Press **Pieces apart** under the mannequin and the sleeves, skirt lengths or legs slide off it. **Hide mannequin** leaves only the clothes. Press a piece's tag and its own sewing pattern opens beside it, in your size.
- **A second agent does the cutting.** The cutting room works out how many metres each side needs, what it costs and which offcuts are left.
- **They ask another website, with your OK.** A card shows what it will ask The Remnant Room, a separate agentic site that sells deadstock fabric. If you allow it, that site's own agent answers what is in stock.
- **They never buy behind your back.** Ask for the fabric to go in your bag, and the shop opens its own window, where you confirm each cut.
- **They find somebody to sew it.** "Who can sew this near Leeds?" The fitting room, a third agent, names the closest seamstress, who can measure you in person. When your outfit asks for a style or a fabric, it also names the best match for it. Each has a profile with a story, their work, ratings and free times. The seamstresses in this demo are made up; the towns and the distances are real. Your browser works out the distances, so no map service gets your town.
- **They book nothing without your yes.** Say "Book the closest one". A window shows who, when, the price and what the seamstress gets. Only **Yes, book it** books the fitting. In this demo the booking stays in your browser and nobody is contacted.
- **The seamstress gets a tech pack.** One PDF for the outfit you made: drawings, materials, measurements, how to sew it, and the pattern pieces with their cut list. Download it under Sewing patterns.
- **Nothing goes to waste.** Ask what the leftovers can make. You see your fabric as it lies after the pieces are cut, with one to three small things marked in what is left. Say yes to a neck scarf or a hair bow and it is made in your own fabric: you see it cut, sewn and finished, and can offer it on the shop's offcut shelf. Scraps too small to use go to charity as trims.

You can watch the agents work: “See your agents at work” opens a panel beside the chat with a small pixel workshop, who is doing what now and what happened before, and a tin-can telephone line when one asks another.

## Try it in a minute, with no key

1. Open the Studio and choose **Ask the studio**.
2. Type: I'm a US 4. Design me a column skirt in ivory silk. The chat takes you to the studio, the mannequin takes that size, and the skirt appears on it.
3. Change it, one message at a time: Make it floor length with a slit. Now in black silk. Add gold art deco embroidery.
4. Type: Find me the best matching pieces
5. Type: Does The Remnant Room have the fabric? Then choose **Allow**.
6. Type: Add 3.5 m of black silk to my bag. Choose **Allow**, then confirm in the shop's window.
7. Type: What can I make from the leftovers? Choose **Allow**, look at the cut fabric, then type: Make the headband
8. Type: Who can sew this near Leeds? Then: Book the closest one, and choose **Yes, book it**

With your own key you can ask for anything in your own words, and drop up to three pictures into the chat: "this, but with a square neck and shorter". You can also speak instead of typing. Every chat stays in History with its design, so you can come back to it.

## How we built it

- Two sites, each with a published agent-manifest.json and agent network, running in the browser on the challenge's runtime. The Studio's network has three agents; The Remnant Room has its own.
- Each agent acts through registered site actions, and each lists the ones it may use.
- The Remnant Room's network is loaded from its own address and runs in the visitor's browser after the consent card.
- Bring your own key: Otari by default, or another OpenAI-compatible provider. You can save several setups and switch between them from the chat.
- With no key, the same networks still run. A small script stands in for the model, takes one step at a time and refuses any request that carries a key.
- The clothes are drawn live in the browser with three.js from their drafted patterns.
- Built with the help of AI coding tools (Claude Code and Codex).

## Privacy and safety

- Your key goes from your browser straight to the provider you chose. It never reaches SZUGAR or The Remnant Room.
- Nothing is sent to the second site until you allow it.
- Private data is blocked by rule from passing between the sites' agents.
- When the Studio's agent adds fabric to your bag at the shop, you confirm each cut in the shop's own window.
- When an agent books a fitting, your browser asks you first, every time. The seamstress gets the pattern and the tech pack, not your chat or your address.
- The Studio also has one read-only action, how much fabric an outfit needs, open to The Remnant Room.

## Challenges we ran into

- Making joins that match: every zip has to be the same length on both sides in every size, so we wrote a small fit standard that both the patterns and the 3D figure follow. The lengths are measured on the drafted patterns; no garment has been sewn yet.
- Making the site useful with no key while still running the real agent networks, not a recording.
- Keeping two websites separate while their agents work together, so that each keeps its own rules and its own basket.

## Accomplishments that we're proud of

- Agents on two websites work together, and the visitor stays in charge at every step.
- What the agents say matches what happens on the page: the piece changes, the metres change, the bag fills.
- You end with something to sew from: a pattern in your size and the fabric to buy. Sew a test version in cheap fabric first.

## What we learned

**Your words:** one or two sentences.

## What's next

- A real brand collective: designers register and add their designs, all cut to the same fit standard so their pieces zip together.
- Real seamstresses in the network. The profiles in this demo are made up. When someone orders a design, the agent would send the pattern, the tech pack and the fabric to the one they chose, and everyone gets paid.
- More partner sites with agents of their own, such as fabric shops and mills.
- Real charity partners for the offcuts.

SZUGAR Studio and The Remnant Room are demos: the shop, the designers and the seamstresses are made up, no payment is taken, nobody is contacted and nothing is posted.
```

## Built with (tags)

```text
javascript, html5, css3, three.js, json, hocon, agentic-web, neuro-san, otari, cloudflare-pages, pyodide, node.js
```

## What The Remnant Room does (if the form asks about other sites)

```text
The Remnant Room (https://szugar-remnant-room.pages.dev/) is our partner site: a fictional deadstock fabric shop with its own manifest, its own agent and its own basket. SZUGAR Studio's assistant contacts it only after the visitor allows it on a card. It answers what fabric is in stock, suggests what to make from offcuts, and adds fabric to its basket only when the visitor confirms in the shop's own window.
```

## Otari feedback (your words, one or two sentences)

The form asks for a problem you had with Otari and how it could improve. Write what you met
yourself. To jog your memory: how was signing in, choosing a model, and seeing what a chat cost?
