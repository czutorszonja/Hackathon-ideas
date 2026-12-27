// The demo, step by step. `say` is what the founder says in their own words and voice: a prompt, not
// a text to read out. `seconds` is the least time a step takes, so there is time to say it.
// The story: a few pieces make endless outfits. My size, my skirt, what goes with it, its fabric, its leftovers.
export const STEPS = [
  {
    name: "The idea", seconds: 13,
    say: "Most clothes only do one thing. SZUGAR is clothes made of pieces that zip together, so a few pieces make endless outfits. Let me show you with its own AI agents.",
    async run(k) { await k.wait(9.5); await k.click(k.page.locator("#ask-open")); },
  },
  {
    name: "My size", seconds: 11,
    say: "First, my size and shape, in my own words. The mannequin becomes my body, and every pattern is cut for it.",
    async run(k) { await k.ask("I'm a US 10, pear shape"); return k.answered(); },
    check: /mannequin is now US 10/i,
  },
  {
    name: "Design a skirt", seconds: 17,
    say: "I ask for a skirt. An agent designs it and drafts its sewing pattern. Unzip the bottom and it is a mini. This panel shows which agent is working, and on what.",
    async run(k) { await k.ask("Design me a flared skirt in emerald velvet"); await k.click(k.page.locator("#agents-open")); await k.rest(); return k.answered(); },
    check: /flared skirt/i,
  },
  {
    name: "Find what goes with it", seconds: 13,
    say: "Then I ask what goes with it. It finds pieces by other makers and zips them on. They all use the same zips.",
    async run(k) { await k.ask("Find me the best matching pieces"); return k.answered(); },
    check: /to go with your|goes with|matching/i,
  },
  {
    name: "Ask another website", seconds: 19,
    say: "Now the fabric. The Remnant Room is a second website, selling leftover fabric, with its own agent. Mine must ask me before it contacts it. I allow it, and the two agents talk.",
    async run(k) { await k.ask("Does The Remnant Room have the fabric?"); await k.wait(2.5); await k.allow(); return k.answered(); },
    check: /in stock/i,
  },
  {
    name: "Put fabric in the bag", seconds: 16,
    say: "It can't buy anything behind my back. The shop opens its own window, and I confirm it there.",
    async run(k) {
      await k.ask("Add 2 m of emerald velvet to my bag"); await k.wait(1); await k.allow();
      const w = await k.shopWindow(); await w.waitForTimeout(2500); await k.click(w.getByRole("button", { name: "Add to my bag" }), w);
      await w.waitForTimeout(1800); await k.click(w.getByRole("button", { name: /^Back to the chat/ }), w).catch(() => {}); return k.answered();
    },
    check: /in your bag/i,
  },
  {
    name: "Use the leftovers", seconds: 20,
    say: "This is what is left after my outfit is cut. The small things fit in the gaps. I say yes to the scarf, and it is made in my own velvet.",
    async run(k) { await k.ask("What can I make from the leftovers?"); await k.wait(0.8); await k.allow(); await k.answered(); await k.wait(3); await k.ask("Make the neck scarf"); return k.answered(); },
    check: /neck scarf made/i,
  },
  {
    name: "The end", seconds: 6,
    say: "Two websites, their agents working together, and nothing happens without my yes. That's SZUGAR.",
    async run(k) { await k.wait(1); },
  },
];
