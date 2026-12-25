// The demo, step by step. `say` is what the founder says in their own words and voice: a prompt, not
// a text to read out. `seconds` is the least time a step takes, so there is time to say it.
export const STEPS = [
  {
    name: "The site", seconds: 11,
    say: "This is SZUGAR: clothes made of pieces that zip together. The website has its own AI agents, and they work on the page with you.",
    async run(k) { await k.wait(3); await k.scrollTo("#agents-h, #agents, [id*=agents]"); await k.wait(3.5); await k.page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" })); await k.wait(1.5); await k.click(k.page.locator("#ask-open")); },
  },
  {
    name: "Dress the mannequin", seconds: 13,
    say: "I ask for a top and a mini. The chat takes me to the studio and dresses the empty mannequin. This side panel shows which agent is working, and on what.",
    async run(k) { await k.ask("A white top and a black mini"); await k.click(k.page.locator("#agents-open")); return k.answered(); },
    check: /mini/i,
  },
  {
    name: "Change the clothes", seconds: 14,
    say: "Then I change it in plain words. The assistant zips the sleeves on and changes the fabric. It is really using the page.",
    async run(k) { await k.ask("Zip bell sleeves onto my crew top and make them rust viscose"); return k.answered(); },
    check: /now in rust|rust/i,
  },
  {
    name: "Ask another website", seconds: 22,
    say: "Now I need the cloth. A second website, The Remnant Room, sells leftover fabric and has its own agent. Mine must ask me before it contacts it. I allow it, and the two agents talk.",
    async run(k) { await k.ask("How much cloth do I need, and does The Remnant Room have it?"); await k.wait(2.5); await k.allow(); return k.answered(); },
    check: /in stock/i,
  },
  {
    name: "Put cloth in the bag", seconds: 24,
    say: "It can't buy anything behind my back. The shop opens its own window, and I confirm it there.",
    async run(k) {
      await k.ask("Add 0.6 m of rust viscose to my bag"); await k.wait(1); await k.allow();
      const w = await k.shopWindow(); await w.waitForTimeout(3000); await k.click(w.getByRole("button", { name: "Add to my bag" }), w);
      await w.waitForTimeout(2200); await k.click(w.getByRole("button", { name: /^Back to the chat/ }), w).catch(() => {}); return k.answered();
    },
    check: /in your bag/i,
  },
  {
    name: "Use the leftovers", seconds: 24,
    say: "And nothing is wasted. The shop's agent says what my offcuts are big enough for. I say yes to a scrunchie, and it is made in my own cloth, on the wrist. Charity groups get the scraps.",
    async run(k) { await k.ask("What can I make from the leftovers?"); await k.wait(0.8); await k.allow(); await k.answered(); await k.wait(2); await k.ask("Make the scrunchie"); return k.answered(); },
    check: /scrunchie made/i,
  },
  {
    name: "The end", seconds: 8,
    say: "Two websites, working together through their agents, with your own AI key and your OK at every step. That's SZUGAR.",
    async run(k) { await k.wait(1); },
  },
];
