// The demo, step by step: what is done on the screen, and what it shows the judges. `seconds` is the
// least time a step takes, so there is time to say its line. The lines themselves are the founder's own
// and stay out of this public project: they are in a text file on their computer (words.mjs, --words).
// `note` is the short caption on the picture; `shows` says why the step is in the film; `moves` keeps the
// site's own animation on, even with --still.
// The story: my size and my wish, changed until it is right, what goes with it, its pattern, its fabric from a
// second website, its leftovers, who can sell a design here, and somebody to sew it.
export const STEPS = [
  {
    name: "Home", seconds: 18, moves: true,
    shows: "The idea: a few pieces, endless outfits. The film on the Home page swaps sleeves, legs and lengths.",
    async run(k) { await k.wait(18); },
  },
  {
    name: "The agents", seconds: 10, moves: true,
    shows: "Who works here: a stylist and a cutter on this site, and a shopkeeper on another one.",
    async run(k) { await k.scrollTo(".spread-makers"); await k.wait(6); },
  },
  {
    name: "Ask for it", seconds: 8, note: "The agent works on the page itself",
    shows: "One message in your own words. The agent gives the mannequin your size and designs a garment for it.",
    async run(k) { await k.click(k.page.locator("#ask-open")); await k.ask("I'm a US 4. Design me a column skirt in ivory silk"); return k.answered(); },
    check: /skirt/i,
  },
  {
    name: "Change it", seconds: 8, note: "The length, the fabric, the embroidery",
    shows: "The agent builds the design step by step: the cut, then the fabric, then the embroidery. Played faster, and marked so.",
    run: (k) => k.fast(async () => {
      let said = "";
      for (const words of ["Make it floor length with a slit", "Now in black silk", "Add gold art deco embroidery"]) { await k.ask(words); said = await k.answered(); await k.wait(1.8); }
      return said;
    }, 3, "One message for each change. This part is sped up."),
    check: /embroider/i,
  },
  {
    name: "What goes with it", seconds: 12, note: "The agents run in your browser",
    shows: "The agent searches the marketplace and zips the best matches on. The panel shows who is working.",
    async run(k) { await k.click(k.page.locator("#agents-open")); await k.ask("Find me the best matching pieces"); await k.rest(); return k.answered(); },
    check: /to go with your|goes with|matching/i,
  },
  {
    name: "The sewing pattern", seconds: 5, note: "The sewing pattern, drafted for this size",
    shows: "Something real to make it from: the pattern pieces, and the embroidery at real size.",
    async run(k) { await k.click(k.page.locator("#to-patterns")); await k.rest(); await k.wait(1.8); await k.scrollIn("#make", "#artwork"); await k.wait(1.8); await k.click(k.page.locator("#make").locator("[data-panel-back]")); },
  },
  {
    name: "Another website", seconds: 9, note: "Another website, with its own agent",
    shows: "Two websites whose agents work together, and only after the visitor's yes.",
    async run(k) { await k.ask("Does The Remnant Room have the fabric?"); await k.wait(2.5); await k.allow(); return k.answered(); },
    check: /in stock/i,
  },
  {
    name: "The bag", seconds: 10, note: "Nothing goes in the bag without my yes",
    shows: "An agent can't buy behind your back: the shop opens its own window, and the visitor confirms there.",
    async run(k) {
      await k.ask("Add 3.5 m of black silk to my bag"); await k.wait(0.8); await k.allow();
      const w = await k.shopWindow(); await w.waitForTimeout(2200); await k.click(w.getByRole("button", { name: "Add to my bag" }), w);
      await w.waitForTimeout(1500); await k.click(w.getByRole("button", { name: /^Back to the chat/ }), w).catch(() => {}); return k.answered();
    },
    check: /in your bag/i,
  },
  {
    name: "The leftovers", seconds: 9, note: "Made from what is left of my fabric",
    shows: "Less waste: what is left after cutting becomes something small in the same fabric.",
    async run(k) {
      await k.fast(async () => { await k.ask("What can I make from the leftovers?"); await k.wait(0.6); await k.allow(); await k.answered(); await k.wait(2); await k.ask("Make the headband"); }, 3);
      return k.answered();
    },
    check: /headband made/i,
  },
  {
    name: "The marketplace", seconds: 13, note: "Anyone can upload a design",
    shows: "Who it is for: every design has its designer's name and a price, and anyone can list their own and get a percentage of every sale.",
    async run(k) {
      await k.click(k.page.locator('.site-nav a[href="#market"]').first());
      // past the first designs, each with its designer, to one that opens with its prices
      const one = k.page.locator(".mk-card", { hasText: "Opera maxi" }).first();
      await k.glide(await one.evaluate((c) => { const r = c.getBoundingClientRect(); return Math.max(0, r.top + r.height / 2 - innerHeight / 2); }), 1.2);
      await k.click(one.locator(".mk-open").first()); await k.rest(); await k.wait(1.6); await k.page.keyboard.press("Escape");
      await k.click(k.page.locator("#mk-publish")); await k.rest(); await k.wait(2.6); await k.page.keyboard.press("Escape"); // the form, with the designer's share
    },
  },
  {
    name: "The seamstress", seconds: 10, note: "Closest, or best for this style",
    shows: "The agent finds two people who can sew it, on a map, and books a fitting only after the visitor's yes.",
    async run(k) {
      await k.click(k.page.locator("#ask-open"));
      await k.fast(async () => { await k.ask("Who can sew this near Manchester?"); await k.answered(); await k.wait(2); await k.ask("Book the best match"); }, 3);
      await k.wait(0.5); await k.allow(k.page.locator("dialog.assistant-review[open] button:not(.assistant-decline)").last());
      const said = await k.answered(); await k.click(k.page.getByRole("button", { name: "Close", exact: true }).last()); await k.click(k.page.locator("#sm-found .sm-go").last()); await k.rest(); await k.wait(2.2);
      await k.scrollIn("#sm-profile", "#sm-work"); await k.wait(1.2); await k.page.keyboard.press("Escape"); return said;
    },
    check: /booked/i,
  },
  {
    name: "The end", seconds: 6, end: true,
    shows: "The finished outfit, held still for the last line.",
    async run(k) {
      await k.page.keyboard.press("Escape"); await k.click(k.page.locator('.site-nav a[href="#create"]').first());
      await k.click(k.page.locator(".workshop__close")); // more room for the outfit: the agents' panel closes, the chat gets narrower
      for (let i = 0; i < 6; i++) await k.page.locator("#studio-split").press("ArrowRight");
      await k.rest(); await k.wait(1.5);
    },
  },
];
