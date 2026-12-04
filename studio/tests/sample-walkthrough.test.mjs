// The prepared example's conversation with no AI provider (BUILD C7, 3B): a typed sentence is
// matched to prepared steps (studio/samples/hero-walkthrough.json) that run through the site's own
// actions (SiteActions), exactly as the model calls them: change_outfit for wearing changes and
// make_design edits for design changes. Every reply is labelled "Prepared example"; anything else gets
// the help text. "Make it black" keeps the cut and the drape key; "Deepen the folds" is a design edit
// that mentions the deeper wrap, "Swap for the deeper wrap" is styling.
// Run from the repository root: node --test "studio/tests/sample-walkthrough.test.mjs"
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { ReferenceStore } from "../js/references.js";
import { SiteActions } from "../site-actions.js";
import { createSample, fill, sideFrom, WALKTHROUGH } from "../js/sample-walkthrough.js";
import { SAMPLE } from "../js/copy.js";
import { NOTES, drapeKey } from "../js/hero.js";
import { signature } from "../js/design-spec.js";

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const newPage = () => new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [memoryStorage()] });
const sample = () => {
  const page = newPage();
  assert.equal(page.loadSample("hero").ok, true);
  return page;
};
/** A sample whose tool calls are recorded on their way to SiteActions. */
function spied(page) {
  const calls = [];
  const real = SiteActions.tools(page);
  const actions = Object.fromEntries(Object.entries(real).map(([n, a]) => [n, { ...a, execute: (args) => { calls.push([n, args]); return a.execute(args); } }]));
  return { s: createSample(page, actions), calls };
}
const wrapOf = (page) => page.modules.find((m) => m.kind === "wrap-extension") || null;
const rows = (page) => page.piecesInLook().map((p) => `${p.name}: ${p.faceOutName}`);
const cuts = (page) => page.modules.map((m) => ({ kind: m.kind, cut: m.cut }));
const comparable = (page) => { const st = page.getState(); delete st.version; st.assembly.saved = st.assembly.saved.map((x) => x.name); return st; };

test("the walkthrough data: every prepared call is change_outfit or make_design, with a reply", () => {
  const src = JSON.parse(readFileSync(new URL("../samples/hero-walkthrough.json", import.meta.url), "utf8"));
  assert.deepEqual(WALKTHROUGH, src);
  assert.equal(src.label, "Prepared example");
  const verbs = SiteActions.tools(newPage()).change_outfit.inputSchema.properties.do.enum;
  for (const intent of src.intents) {
    assert.ok(["styling", "design"].includes(intent.kind), intent.id);
    assert.ok(intent.match.length && intent.match.every((re) => new RegExp(re)), intent.id);
    for (const c of intent.calls || []) {
      assert.ok(["change_outfit", "make_design"].includes(c.tool), `${intent.id}: ${c.tool}`);
      if (c.tool === "change_outfit") assert.ok(verbs.includes(c.args.do), `${intent.id}: ${c.args.do}`);
      if (c.tool === "make_design") assert.equal(c.args.mode, "edit");
    }
    if (intent.calls) assert.ok(intent.reply, intent.id);
  }
  // design intents are the cut and colour changes; wearing changes are styling
  const kinds = Object.fromEntries(src.intents.map((i) => [i.id, i.kind]));
  assert.deepEqual(kinds, { undo: "styling", save: "styling", open: "styling", "move-and-deepen": "design", "move-gather": "design", swap: "styling", deepen: "design", reverse: "styling", remove: "styling", attach: "styling", colour: "design" });
});

test("fill and sideFrom: whole placeholders keep their type; 'as I look at it' converts to the wearer's side", () => {
  assert.deepEqual(fill({ index: "{i}", note: "to the {side} hip", p: "{list}" }, { i: 2, side: "right", list: [1] }), { index: 2, note: "to the right hip", p: [1] });
  assert.deepEqual(sideFrom("move the gather to the other hip", "left"), { side: "right", converted: false });
  assert.deepEqual(sideFrom("move the gather to my right hip", "left"), { side: "right", converted: false });
  assert.deepEqual(sideFrom("move the gather to the left as i look at it", "left"), { side: "right", converted: true });
});

test("unknown sentences get the help text and change nothing; the dock's createSample(page, {}) uses the site's actions", () => {
  const page = sample();
  const before = comparable(page);
  const s = createSample(page, {});
  for (const t of ["", "what is this?", "tell me a joke"]) {
    const r = s.say(t);
    assert.equal(r.handled, false);
    assert.equal(r.reply, SAMPLE.help);
    assert.deepEqual(r.steps, []);
  }
  assert.deepEqual(comparable(page), before);
  assert.equal(typeof s.actions.change_outfit.execute, "function");
});

test("the demo route by typing: attach, reverse just the wrap, remove, put it back, swap, all styling", () => {
  const page = sample();
  const { s, calls } = spied(page);
  const look = page.lookId;
  let r = s.say("Reverse just the wrap.");
  assert.equal(r.handled, true);
  assert.equal(r.reply, `Prepared example: ${WALKTHROUGH.words.notWorn}`);
  assert.equal(calls.length, 0, "nothing to reverse: no call");

  r = s.say("Put the wrap on.");
  assert.equal(r.kind, "styling");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "attach", piece: "Lode wrap" }]);
  assert.match(r.reply, /^Prepared example: Lode wrap zipped on along the curved seam, gathered at your left hip \(wearer-left\)/);
  assert.equal(r.steps[0].message, NOTES.afterAttachSimplified);

  r = s.say("Reverse just the wrap.");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "reverse", piece: "Lode wrap" }]);
  assert.equal(r.reply, "Prepared example: Wrap reversed: graphite face out. Bodice and mini unchanged (silver). That's styling: the cut stays.");
  assert.equal(r.steps[0].message, NOTES.firstReverse);
  assert.deepEqual(rows(page), ["Lode bodice: Silver face", "Lode mini base: Silver face", "Lode wrap: Graphite face"]);

  r = s.say("Zip off the wrap");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "remove", piece: "Lode wrap" }]);
  assert.equal(r.steps[0].message, NOTES.remove);
  assert.equal(wrapOf(page), null);
  assert.ok(page.availableRows().some((q) => q.name === "Lode wrap"));

  r = s.say("Put the wrap back on");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "attach", piece: "Lode wrap" }]);
  assert.equal(wrapOf(page).faceOut, "side2", "it comes back as it went off");

  r = s.say("Swap for the deeper wrap");
  assert.equal(r.kind, "styling");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "swap", piece: "Lode wrap", with: "Lode wrap, deep" }]);
  assert.match(r.reply, /That's styling/);
  assert.equal(wrapOf(page).name, "Lode wrap, deep");
  assert.equal(page.lookId, look, "styling makes no new version");

  r = s.say("undo");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "undo" }]);
  assert.equal(r.reply, "Prepared example: Undone: the swap.");
  assert.equal(wrapOf(page).name, "Lode wrap");

  r = s.say("Attach the right hip wrap");
  assert.equal(r.handled, true);
  assert.equal(r.steps[0].ok, false);
  assert.match(r.reply, /^Prepared example: This wrap gathers on the wearer's right hip; your mini's wrap zip runs to the left hip\.$/);

  r = s.say("Reverse the bodice");
  assert.equal(r.reply, `Prepared example: ${NOTES.oneFace}`);
  for (const x of [r]) assert.ok(x.reply.startsWith("Prepared example"));
});

test("a typed step leaves the same page state as the button that does it", () => {
  const ui = sample();
  const typed = newPage();
  typed.restore(JSON.parse(JSON.stringify(ui.snapshot())));
  const s = createSample(typed);
  for (const [sentence, op] of [
    ["put the wrap on", { do: "attach", piece: "Lode wrap" }],
    ["reverse just the wrap", { do: "reverse", piece: "Lode wrap" }],
    ["swap for the deeper wrap", { do: "swap", piece: "Lode wrap", with: "Lode wrap, deep" }],
    ["take off the wrap", { do: "remove", piece: "Lode wrap, deep" }],
    ["undo", { do: "undo" }],
  ]) {
    assert.equal(s.say(sentence).steps.every((x) => x.ok), true, sentence);
    assert.equal(ui.assemble(op).ok, true, sentence);
    assert.deepEqual(comparable(typed), comparable(ui), sentence);
  }
});

test("Move the gather to the other hip and deepen the folds: one design edit, neckline and base length kept, undo puts it back", () => {
  const page = sample();
  const { s, calls } = spied(page);
  s.say("put the wrap on");
  const before = cuts(page);
  const look = page.lookId;
  const r = s.say("Move the gather to the other hip and deepen the folds.");
  assert.equal(r.kind, "design");
  assert.equal(r.reply, "Prepared example: Moved the gather to your right hip (wearer-right) and deepened the folds. That's a design change, a new version: the wrap is recut and the mini's wrap zip moves with it. Neckline and base length kept.");
  const [tool, args] = calls.at(-1);
  assert.equal(tool, "make_design");
  assert.equal(args.mode, "edit");
  assert.equal(args.scope, "silhouette");
  const design = JSON.parse(args.design);
  assert.deepEqual(design.patches, [{ index: 2, cut: { gather: { side: "right", fullness: "deep" } } }, { index: 1, cut: { wrapZip: "right" } }]);
  assert.notEqual(page.lookId, look, "a new version");
  const after = cuts(page);
  assert.deepEqual(after[0], before[0], "bodice (neckline) unchanged");
  assert.deepEqual({ ...after[1].cut, wrapZip: "left" }, before[1].cut, "base unchanged but for its wrap zip");
  assert.equal(after[1].cut.wrapZip, "right");
  assert.deepEqual(after[2].cut.gather, { side: "right", fullness: "deep" });
  assert.equal(wrapOf(page).name, "Lode wrap", "the same piece, recut");

  const u = s.say("undo");
  assert.equal(u.kind, "design");
  assert.equal(calls.at(-1)[0], "make_design");
  assert.match(u.reply, /^Prepared example: Undone: the gather side and fullness change\./);
  assert.deepEqual(cuts(page), before);
});

test("Deepen the folds recuts this wrap (design) and mentions the deeper wrap; the deepest says so", () => {
  const page = sample();
  const { s, calls } = spied(page);
  const r = s.say("Deepen the folds");
  // the wrap goes on first, as the model would, then the edit
  assert.deepEqual(r.steps.map((x) => x.do), ["attach", "edit (proportion)"]);
  assert.deepEqual(calls.map(([n, a]) => [n, a.do || a.scope]), [["change_outfit", "attach"], ["make_design", "proportion"]]);
  assert.equal(r.kind, "design");
  assert.match(r.reply, /That's a design change: the wrap is recut as a new version\. A ready-made deeper wrap also waits under Can attach; say "swap for the deeper wrap"/);
  assert.equal(wrapOf(page).cut.gather.fullness, "deep");
  assert.equal(s.say("deepen the folds").reply, `Prepared example: ${WALKTHROUGH.words.deepest}`);
});

test("Make it black keeps the cut, the signature and the drape key; make the wrap black changes the wrap only", () => {
  const page = sample();
  const s = createSample(page);
  s.say("put the wrap on");
  const before = cuts(page);
  const key = drapeKey("A", wrapOf(page).cut);
  const sig = page.getState().look.signature;
  let r = s.say("Make it black");
  assert.equal(r.kind, "design");
  assert.equal(r.reply, "Prepared example: Bodice, mini and wrap are now black outside. That's a colour change: the cut and the drape are unchanged.");
  assert.deepEqual(cuts(page), before, "the cut is unchanged");
  assert.equal(drapeKey("A", wrapOf(page).cut), key);
  assert.equal(page.getState().look.signature, sig);
  for (const m of page.modules) assert.equal(m.faces.side1.colour, "black", m.kind);
  // the finish stays: a colour change edits the colour only
  assert.deepEqual(page.modules.map((m) => m.faces.side1.finish), ["duchess", "duchess", "lame"]);
  r = s.say("undo");
  assert.deepEqual(page.modules.map((m) => m.faces.side1.colour), ["silver", "silver", "silver"]);
  r = s.say("Make the wrap black.");
  assert.equal(r.reply, "Prepared example: The wrap is now black outside. That's a colour change: the cut and the drape are unchanged.");
  assert.deepEqual(page.modules.map((m) => m.faces.side1.colour), ["silver", "silver", "black"]);
  assert.equal(signature(page.currentLook().look), sig);
  // a reversed wrap: what is out turns black (its graphite face), the silver face stays
  s.say("undo");
  s.say("reverse the wrap");
  r = s.say("make the wrap black");
  assert.equal(wrapOf(page).faces.side2.colour, "black");
  assert.equal(wrapOf(page).faces.side1.colour, "silver");
  assert.deepEqual(page.piecesInLook().map((p) => p.faceOutName), ["Silver face", "Silver face", "Black face"]);
});

test("save this as Night, then open Night, by typing", () => {
  const page = sample();
  const s = createSample(page);
  s.say("put the wrap on");
  s.say("reverse the wrap");
  let r = s.say("Save this as \"Night\".");
  assert.equal(r.reply, "Prepared example: Saved as Night. Reopen it from Your looks, or say \"open Night\".");
  assert.deepEqual(page.savedLooks().map((x) => x.name), ["Night"]);
  s.say("take off the wrap");
  assert.equal(wrapOf(page), null);
  r = s.say("open Night");
  assert.equal(r.handled, true);
  assert.equal(r.steps[0].message, "Opened Night.");
  assert.equal(wrapOf(page).faceOut, "side2");
  r = s.say("open Day");
  assert.equal(r.steps[0].ok, false);
  assert.match(r.reply, /^Prepared example: There is no saved look "Day"/);
});

test("Move the gather to the left as I look at it: says the conversion to wearer-right", () => {
  const page = sample();
  const s = createSample(page);
  const r = s.say("Move the gather to the left as I look at it");
  assert.match(r.reply, /^Prepared example: On the left as you look at the figure is the wearer's right, so: Moved the gather to your right hip \(wearer-right\)/);
  assert.equal(wrapOf(page).cut.gather.side, "right");
});
