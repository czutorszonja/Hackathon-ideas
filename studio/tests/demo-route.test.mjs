// The 90-second demo with no AI provider (BUILD-CAPSULE §1.8): Try the sample opens the capsule as
// Tee + mini, and the prepared example (js/sample-walkthrough.js, studio/samples/capsule-walkthrough.json)
// takes the whole route by typing, through the site's own actions: long sleeves on, the midi length on,
// the top and sleeves reversed to Ink (the dress), pieces apart, the skirt swapped for trousers, the
// slim legs swapped for wide legs, saved as "Weekend", changed, and Weekend reopened with the same
// pieces and faces. At each step the garment's name (page.garmentLabel, copy.js lookName, §1.5) is
// the one §1.8 lists, every reply begins "Without an AI key", and each turn stays within 8 calls.
// Run from the repository root: node --test "studio/tests/demo-route.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { ReferenceStore } from "../js/references.js";
import { SiteActions } from "../site-actions.js";
import { createSample, WALKTHROUGH } from "../js/sample-walkthrough.js";
import { APART, COUNTER } from "../js/copy.js";
import { CAPSULE_START, garmentCount } from "../js/capsule.js";

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const newPage = () => new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [memoryStorage()] });
const worn = (page) => page.modules.map((m) => `${m.uid}:${m.faceOut === "side2" ? "side2" : "side1"}`);
const label = (page) => page.garmentLabel().label;

/** The prepared example on a page, with every tool call recorded on its way to SiteActions. */
function route() {
  const page = newPage();
  const opened = page.loadSample("capsule");
  assert.equal(opened.ok, true, opened.reason);
  const calls = [];
  const real = SiteActions.tools(page);
  const actions = Object.fromEntries(Object.entries(real).map(([n, a]) => [n, { ...a, execute: (args) => { calls.push([n, args]); return a.execute(args); } }]));
  return { page, calls, s: createSample(page, actions) };
}

test("Try the sample opens Tee + mini: the Pearl crew top over the Ink mini, the other pieces waiting", () => {
  for (const id of ["capsule", "hero", "1"]) {
    const page = newPage();
    assert.equal(page.loadSample(id).ok, true, id);
    assert.deepEqual(page.modules.map((m) => m.uid), [...CAPSULE_START], id);
    assert.equal(label(page), "Tee + mini", id);
  }
  const { page } = route();
  assert.deepEqual(worn(page), ["n-tee:side1", "n-mini:side1"]);
  assert.equal(page.availableRows().length, 10, "the other ten pieces wait under Can attach");
  assert.equal(garmentCount(), 47);
  assert.equal(COUNTER.line(page.counter()), "2 of 12 pieces worn · 1 of 47 found");
});

test("the no-key demo route, Tee + mini to Long-sleeve wide-leg jumpsuit, saved as Weekend and reopened", () => {
  const { page, calls, s } = route();
  const look = page.lookId;
  // [sentence, garment name after it, pieces worn (uid:face), the calls the turn makes]
  const steps = [
    ["add the long sleeves", "Long-sleeve top + mini", ["n-tee:side1", "n-mini:side1", "n-sleeves:side1"],
      [["change_outfit", { do: "attach", piece: "n-sleeves" }]]],
    ["make it a midi", "Long-sleeve top + midi skirt", ["n-tee:side1", "n-mini:side1", "n-sleeves:side1", "n-midi:side1"],
      [["change_outfit", { do: "attach", piece: "n-midi" }]]],
    ["reverse the top", "Long-sleeve midi dress", ["n-tee:side2", "n-mini:side1", "n-sleeves:side2", "n-midi:side1"],
      [["change_outfit", { do: "reverse", piece: "n-tee" }], ["change_outfit", { do: "reverse", piece: "n-sleeves" }]]],
    ["swap the skirt for trousers", "Long-sleeve jumpsuit", ["n-tee:side2", "n-sleeves:side2", "n-shorts:side1", "n-trouser:side1"],
      [["get_studio_state", {}], ["change_outfit", { do: "remove", piece: "n-mini" }], ["change_outfit", { do: "attach", piece: "n-shorts" }], ["change_outfit", { do: "attach", piece: "n-trouser" }]]],
    ["make these wide-leg trousers", "Long-sleeve wide-leg jumpsuit", ["n-tee:side2", "n-sleeves:side2", "n-shorts:side1", "n-wide:side1"],
      [["get_studio_state", {}], ["change_outfit", { do: "remove", piece: "n-trouser" }], ["change_outfit", { do: "attach", piece: "n-wide" }]]],
  ];
  assert.equal(label(page), "Tee + mini");
  for (const [sentence, name, pieces, made] of steps) {
    const n = calls.length;
    const r = s.say(sentence);
    assert.equal(r.handled, true, sentence);
    assert.equal(r.label, "Prepared example", sentence);
    assert.ok(r.reply.startsWith("Without an AI key: "), `${sentence}: ${r.reply}`);
    assert.ok(r.steps.length && r.steps.every((x) => x.ok), `${sentence}: ${JSON.stringify(r.steps)}`);
    assert.deepEqual(calls.slice(n), made, sentence);
    assert.ok(made.length <= 8, sentence);
    assert.deepEqual(worn(page), pieces, sentence);
    assert.equal(label(page), name, sentence);
    assert.equal(r.look, name, `${sentence}: the turn reports the garment it made`);
    assert.equal(page.lookId, look, `${sentence}: styling makes no design version`);
    if (sentence === "reverse the top") {
      // Pieces apart (the stage's own button) shows the four pieces of the dress
      assert.equal(APART.label(page.counter().worn), "4 pieces");
    }
  }
  assert.equal(s.say("make these wide-leg trousers").reply, "Without an AI key: The Wide legs are already on.");
  // the slim legs, the mini and its length wait under Can attach, ready to go back on
  for (const uid of ["n-trouser", "n-mini", "n-midi"]) assert.ok(page.availableRows().some((q) => q.uid === uid), uid);
  // the §1.8 reply for the assistant's new-shape beat
  const wide = s.say("undo");
  assert.equal(wide.steps.length, 2, "undo takes back both calls of the new shape");
  assert.equal(label(page), "Long-sleeve jumpsuit");
  const again = s.say("make these wide-leg trousers");
  assert.equal(again.reply, "Without an AI key: Same shorts, new legs: I unzipped the slim ankle legs and zipped on the wide legs.");
  assert.equal(label(page), "Long-sleeve wide-leg jumpsuit");
  const final = worn(page);

  // save as Weekend, wear something else, reopen Weekend: the same pieces and faces return
  let r = s.say("save it as Weekend");
  assert.equal(r.reply, "Without an AI key: Saved as Weekend. Open it again from History, or say \"open Weekend\".");
  assert.deepEqual(page.savedLooks().map((x) => x.name), ["Weekend"]);
  r = s.say("make it a midi");
  assert.equal(label(page), "Long-sleeve midi dress", "the shorts and legs off, the mini and midi length on");
  r = s.say("open Weekend");
  assert.equal(r.reply, "Without an AI key: Opened Weekend: its pieces, faces and what is zipped on, as saved.");
  assert.deepEqual(worn(page), final);
  assert.equal(label(page), "Long-sleeve wide-leg jumpsuit");
  assert.equal(r.look, "Long-sleeve wide-leg jumpsuit");
  // seven distinct garments were made on the way (the counter's "found")
  const c = page.counter();
  assert.equal(c.worn, 4);
  assert.ok(c.found >= 6, `found ${c.found}`);
  assert.match(COUNTER.line(c), /^4 of 12 pieces worn · \d+ of 47 found$/);
});

test("the walkthrough lists the route's sentences, and each one is answered without a provider", () => {
  assert.deepEqual(WALKTHROUGH.sentences.slice(0, 5), ["add the long sleeves", "make it a midi", "reverse the top", "swap the skirt for trousers", "make these wide-leg trousers"]);
  const { s } = route();
  for (const t of WALKTHROUGH.sentences) {
    const r = s.say(t);
    assert.equal(r.handled, true, t);
    assert.ok(r.reply.startsWith("Without an AI key: "), t);
  }
});
