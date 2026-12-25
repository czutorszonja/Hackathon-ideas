// The small things made from a look's own offcuts: what fits is offered, a yes makes it, undo and a reload keep to it, and the
// no-key chat goes the whole way: ask what is left, The Remnant Room answers, "yes" makes it.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { StudioPage } from "../js/app.js";
import { OFFCUT_MAKES, piecesFit } from "../js/makes.js";
import { findMake } from "../js/offcut-makes.js";
import { SiteActions } from "../site-actions.js";
import { suggestOffcutMakes } from "../../fabric-shop/js/offcuts.js";
import { tryPiece } from "../js/collective.js";
import { scriptedStep } from "../fallback/script-model.mjs";

const page = (design) => { const p = new StudioPage(); assert.ok(p.loadSample("capsule").ok); if (design) assert.ok(tryPiece(p, design).ok); return p; };

test("both sites carry the same list of makes, and every make has a price and a cloth the shop sells", async () => {
  const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
  assert.equal(read("../js/makes.js"), read("../../fabric-shop/js/makes.js"));
  const { FABRICS } = await import("../../fabric-shop/js/catalog.js");
  for (const m of OFFCUT_MAKES) {
    const [f, c] = m.cloth.split("/");
    assert.ok(FABRICS.some((x) => x.id === f && x.colours.some((k) => k.id === c)), `${m.id}: ${m.cloth}`);
    assert.ok(Number.isInteger(m.price) && m.price > 0 && typeof m.worn === "boolean");
  }
});

test("a make is offered only when its pieces fit the offcuts of the look's own cloth", () => {
  const p = page("atlas"), { canMake } = p.offcutMakes(), left = p.derived.fabric.left;
  assert.ok(canMake.some((m) => m.id === "scarf"));
  for (const m of canMake) {
    const cloth = left.find((c) => c.key === m.key), ways = OFFCUT_MAKES.find((x) => x.id === m.id).ways;
    assert.ok(ways.some((w) => piecesFit(cloth.offcutsCm, w)), m.id);
  }
  // the state the agents read names the same ones, and the shop's own answer agrees for that cloth
  assert.deepEqual(p.getState().fabric.leftovers.canMake, canMake.map((m) => m.id));
  const shop = suggestOffcutMakes({ offcuts: left.find((c) => c.key === canMake.find((m) => m.id === "scarf").key).offcutsCm.map(([widthCm, lengthCm]) => ({ widthCm, lengthCm })), limit: 6 });
  assert.ok(shop.makes.some((m) => m.id === "scarf"));
});

test("yes makes it: the scarf goes on the look in the look's cloth, takes its cloth from the offcuts, and undo gives it back", () => {
  const p = page("atlas");
  const r = SiteActions.changeOutfit({ do: "attach", piece: "the scarf" }, p);
  assert.ok(r.ok, r.reason);
  assert.match(r.message, /^Neck scarf made from the .+ offcuts, and it's on the mannequin\. Cut /);
  assert.equal(r.make.id, "scarf");
  const [worn] = p.wornMakes();
  assert.equal(worn.id, "scarf"); assert.ok(worn.faces.side1);
  assert.equal(p.modules.length, r.outfit.modules.length, "no garment changes");
  assert.equal(SiteActions.changeOutfit({ do: "attach", piece: "scarf" }, p).reason, "Neck scarf is already made.");
  // another make must fit beside it
  const spare = p.offcutMakes().canMake; assert.ok(!spare.some((m) => m.id === "scarf"));
  const again = new StudioPage(); assert.ok(again.restore(JSON.parse(JSON.stringify(p.snapshot()))).ok);
  assert.deepEqual(again.makes.map((m) => m.id), ["scarf"]); assert.deepEqual(again.wornMakes(), p.wornMakes());
  assert.ok(p.assemble({ do: "undo" }).ok); assert.deepEqual(p.makes, []);
  // a bag is made but not worn
  assert.ok(p.assemble({ do: "attach", piece: "purse" }).ok); assert.deepEqual(p.wornMakes(), []);
  assert.match(p.assemble({ do: "remove", piece: "purse" }).message, /unmade/); assert.deepEqual(p.makes, []);
});

test("what does not fit is refused with what does, and a look in another colour keeps its make in that colour", () => {
  const p = page();
  const r = p.assemble({ do: "attach", piece: "tote" });
  assert.equal(r.ok, false); assert.match(r.reason, /^The offcuts are too small for a tote bag\. They are big enough for: /);
  const bare = new StudioPage(); bare.startBare(); assert.equal(bare.assemble({ do: "attach", piece: "scarf" }).ok, false); assert.deepEqual(bare.makes, []);
  const q = page("atlas"); assert.ok(q.assemble({ do: "attach", piece: "scarf" }).ok);
  const before = q.offcutMakes().made[0], at = q.modules.findIndex((m) => m.uid === q.makes[0].uid);
  for (let i = 0; i < q.modules.length; i++) if (q.modules[i].uid.startsWith("mk-atlas")) assert.ok(q.setCloth(i, { side1: { fabric: "cotton-drill", colour: "khaki" }, side2: { fabric: "cotton-drill", colour: "khaki" } }).ok);
  assert.ok(at >= 0);
  assert.notEqual(q.offcutMakes().made[0].cloth, before.cloth);
  // everything off: nothing is cut, so nothing is left to make from
  q.startBare(); assert.deepEqual(q.offcutMakes(), { made: [], canMake: [] });
});

test("the words people use find the make", () => {
  for (const [said, id] of [["the scarf", "scarf"], ["belt", "sash"], ["a tote", "tote"], ["zip purse", "purse"], ["Hair bow", "bow"], ["pocket square", "pocket-square"], ["scrunchies", "scrunchie"]]) assert.equal(findMake(said)?.id, id, said);
  assert.equal(findMake("long sleeves"), null);
});

test("the no-key chat: what is left, the shop is asked, and yes makes it", () => {
  const p = page("atlas"), names = ["website_get_studio_state", "website_change_outfit", "remnant_room", "render_cruse"];
  const tools = names.map((name) => ({ type: "function", function: { name } })), history = [];
  const say = (text) => {
    history.push({ role: "user", content: text }); const asked = []; let picks = null;
    for (let i = 0; i < 12; i++) {
      const step = scriptedStep({ messages: history, tools });
      if (!step.toolCalls) { history.push({ role: "assistant", content: step.content }); return { text: step.content, asked, picks }; }
      history.push({ role: "assistant", content: "", tool_calls: step.toolCalls });
      for (const c of step.toolCalls) {
        const args = JSON.parse(c.function.arguments || "{}"); asked.push(c.function.name); let out;
        if (c.function.name === "website_get_studio_state") out = p.getState();
        else if (c.function.name === "website_change_outfit") out = SiteActions.changeOutfit(args, p);
        else if (c.function.name === "render_cruse") { picks = args.presentation.components[0].options.map((o) => o.value); out = { ok: true }; }
        else out = "These fit your offcuts: Skinny neck scarf.";
        history.push({ role: "tool", tool_call_id: c.id, name: c.function.name, content: typeof out === "string" ? out : JSON.stringify(out) });
      }
    }
    return assert.fail("no answer");
  };
  const left = say("what can I make from the leftovers?");
  assert.ok(left.asked.includes("remnant_room"), "the shop is asked"); assert.ok(left.picks.includes("make:scarf"));
  assert.match(left.text, /Say “make the .+?” and I’ll make it/);
  const yes = say("yes please"); assert.equal(p.makes.length, 1, yes.text); assert.match(yes.text, /made from the .+ offcuts/);
  assert.match(say(`take the ${findMake(p.makes[0].id).short.toLowerCase()} off`).text, /off\. Its cloth is back/); assert.equal(p.makes.length, 0);
  assert.match(say("how do I sew the scarf?").text, /Cut .*12 × 110 cm.*narrow double hem on all four sides/s);
  assert.match(say("I want a handbag").text, /no handbags here\. From this outfit’s own offcuts/);
});
