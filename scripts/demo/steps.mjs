// The demo, step by step: what is done on the screen, and what it shows the judges. `seconds` is the
// least time a step takes, so there is time to say its line. The lines themselves are the founder's own
// and stay out of this public project: they are in a text file on their computer (words.mjs, --words).
// `note` is the short caption on the picture; `shows` says why the step is in the film.
// The story: my size and my wish, what goes with it, its pattern, its fabric from a second website, its leftovers.
export const STEPS = [
  {
    name: "Home", seconds: 16,
    shows: "The idea: a few pieces, endless outfits. The film on the Home page swaps sleeves, legs and lengths.",
    async run(k) { await k.wait(16); },
  },
  {
    name: "The makers", seconds: 6,
    shows: "Who works here: a stylist and a cutter on this site, and a shopkeeper on another one.",
    async run(k) { await k.scrollTo(".spread-makers"); await k.wait(3.6); },
  },
  {
    name: "Ask for it", seconds: 14, note: "The agent works on the page itself",
    shows: "One message in your own words. The agent gives the mannequin your size and shape, and designs a garment.",
    async run(k) { await k.click(k.page.locator("#ask-open")); await k.ask("I'm a US 10, pear shape. Design me a flared skirt in emerald velvet with gold embroidery"); return k.answered(); },
    check: /flared skirt/i,
  },
  {
    name: "What goes with it", seconds: 12, note: "Two agents, running in the browser",
    shows: "The agent searches the makers' marketplace and zips the best matches on. The panel shows who is working.",
    async run(k) { await k.click(k.page.locator("#agents-open")); await k.ask("Find me the best matching pieces"); await k.rest(); return k.answered(); },
    check: /to go with your|goes with|matching/i,
  },
  {
    name: "The sewing pattern", seconds: 7, note: "The sewing pattern, drafted for this size",
    shows: "Something real to make it from: the pattern pieces, and the embroidery at real size.",
    async run(k) { await k.click(k.page.locator("#to-patterns")); await k.rest(); await k.wait(1.8); await k.scrollTo("#artwork"); await k.wait(1.8); await k.click(k.page.locator("#make").locator("[data-panel-back]")); },
  },
  {
    name: "Another website", seconds: 11, note: "Another website, with its own agent",
    shows: "Two websites whose agents work together, and only after the visitor's yes.",
    async run(k) { await k.ask("Does The Remnant Room have the fabric?"); await k.wait(2.5); await k.allow(); return k.answered(); },
    check: /in stock/i,
  },
  {
    name: "The bag", seconds: 10, note: "Nothing goes in the bag without my yes",
    shows: "An agent can't buy behind your back: the shop opens its own window, and the visitor confirms there.",
    async run(k) {
      await k.ask("Add 2 m of emerald velvet to my bag"); await k.wait(0.8); await k.allow();
      const w = await k.shopWindow(); await w.waitForTimeout(2200); await k.click(w.getByRole("button", { name: "Add to my bag" }), w);
      await w.waitForTimeout(1500); await k.click(w.getByRole("button", { name: /^Back to the chat/ }), w).catch(() => {}); return k.answered();
    },
    check: /in your bag/i,
  },
  {
    name: "The leftovers", seconds: 14, note: "Made from what is left of my fabric",
    shows: "Less waste: what is left after cutting becomes something small in the same fabric.",
    async run(k) { await k.ask("What can I make from the leftovers?"); await k.wait(0.6); await k.allow(); await k.answered(); await k.wait(0.6); await k.ask("Make the neck scarf"); return k.answered(); },
    check: /neck scarf made/i,
  },
  {
    name: "The marketplace", seconds: 19,
    shows: "Who it is for: every design has its maker's name and a price, and any of them zips onto the rest.",
    async run(k) {
      await k.click(k.page.locator('.site-nav a[href="#market"]').first()); await k.rest(); await k.wait(1); await k.glide(1300, 6);
      // the picture nearest the middle of the window
      const card = await k.page.evaluateHandle(() => [...document.querySelectorAll(".mk-card .mk-open")].map((b) => { const r = (b.closest(".mk-card").querySelector("img, canvas") || b).getBoundingClientRect(); return [b, Math.hypot(r.left + r.width / 2 - innerWidth / 2, r.top + r.height / 2 - innerHeight / 2)]; }).sort((x, y) => x[1] - y[1])[0][0]);
      await k.click(card.asElement()); await k.rest(); await k.wait(3);
    },
  },
  {
    name: "The end", seconds: 8, end: true,
    shows: "The finished outfit, held still for the last line.",
    async run(k) {
      await k.page.keyboard.press("Escape"); await k.click(k.page.locator('.site-nav a[href="#create"]').first());
      await k.click(k.page.locator(".workshop__close")); // more room for the outfit: the agents' panel closes, the chat gets narrower
      for (let i = 0; i < 6; i++) await k.page.locator("#studio-split").press("ArrowRight");
      await k.rest(); await k.wait(1.5);
    },
  },
];
