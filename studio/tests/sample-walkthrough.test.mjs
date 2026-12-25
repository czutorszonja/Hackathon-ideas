// The prepared example's conversation with no AI provider (BUILD C7, BUILD-CAPSULE §1.8): a typed
// sentence is matched to prepared steps (studio/samples/capsule-walkthrough.json) that run through
// the site's own actions (SiteActions), exactly as the model calls them: change_outfit for wearing
// changes and a make_design edit for a colour change. Every reply begins "Without an AI key";
// anything else gets the help text. The capsule starts as Tee + mini: long sleeves zip onto the
// crew top, a length onto the mini, legs onto the shorts; taking a base off takes what is zipped on.
// Each §1.8 sentence makes exactly the calls §1.8 lists; a new shape is remove, then attach.
// Run from the repository root: node --test "studio/tests/sample-walkthrough.test.mjs"
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { ReferenceStore } from "../js/references.js";
import { SiteActions } from "../site-actions.js";
import { createSample, fill, guardsHold, nameWords, pieceNamed, sampleFor, WALKTHROUGH } from "../js/sample-walkthrough.js";
import { REFUSE, SAMPLE, SAMPLE_NOTES } from "../js/copy.js";
import { signature } from "../js/design-spec.js";

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const newPage = () => new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [memoryStorage()] });
const sample = () => {
  const page = newPage();
  assert.equal(page.loadSample("capsule").ok, true);
  return page;
};
/** A sample whose tool calls are recorded on their way to SiteActions. */
function spied(page) {
  const calls = [];
  const real = SiteActions.tools(page);
  const actions = Object.fromEntries(Object.entries(real).map(([n, a]) => [n, { ...a, execute: (args) => { calls.push([n, args]); return a.execute(args); } }]));
  return { s: createSample(page, actions), calls };
}
const worn = (page) => page.modules.map((m) => m.uid);
const wornOne = (page, uid) => page.modules.find((m) => m.uid === uid) || null;
const shelf = (page) => page.availableRows().map((q) => q.uid);
const rows = (page) => page.piecesInLook().map((p) => `${p.name}: ${p.faceOutName}`);
const cuts = (page) => page.modules.map((m) => ({ kind: m.kind, cut: m.cut }));
const comparable = (page) => { const st = page.getState(); delete st.version; st.assembly.saved = st.assembly.saved.map((x) => x.name); return st; };
const P = (s) => `Without an AI key: ${s}`;
// The retired hero look's words, split so the retired-name grep of BUILD-CAPSULE §5 does not match this guard itself.
const RETIRED = new RegExp(["lo" + "de", "wrap", "gather", "fold", "hip", "cl" + "asp", "drape"].join("|"), "i");

const SENTENCES = [
  "add the long sleeves", "make it a midi", "reverse the top", "swap the skirt for trousers", "make these wide-leg trousers",
  "save it as Weekend", "open Weekend", "undo", "put the sleeves on the waistcoat",
];

test("the walkthrough data: every prepared call is change_outfit, get_studio_state or make_design, with a reply and a handler", () => {
  const src = JSON.parse(readFileSync(new URL("../samples/capsule-walkthrough.json", import.meta.url), "utf8"));
  assert.deepEqual(WALKTHROUGH, src);
  assert.equal(src.label, "Prepared example");
  const verbs = SiteActions.tools(newPage()).change_outfit.inputSchema.properties.do.enum;
  for (const intent of src.intents) {
    assert.ok(["styling", "design", "cloth"].includes(intent.kind), intent.id);
    assert.ok(intent.match.length && intent.match.every((re) => new RegExp(re)), intent.id);
    for (const c of intent.calls || []) {
      assert.ok(["change_outfit", "make_design", "get_studio_state"].includes(c.tool), `${intent.id}: ${c.tool}`);
      if (c.tool === "change_outfit") assert.ok(verbs.includes(c.args.do), `${intent.id}: ${c.args.do}`);
      if (c.tool === "make_design") assert.equal(c.args.mode, "edit");
    }
    if (intent.calls) assert.ok(intent.reply, intent.id);
  }
  // the colour change is the one design intent; every wearing change is styling, in this order
  const kinds = Object.fromEntries(src.intents.map((i) => [i.id, i.kind]));
  assert.deepEqual(Object.keys(kinds), ["undo", "save", "open", "leftovers", "waistcoatSleeves", "reverseTop", "matchColours", "reverse", "remove", "colour", "skirtToTrousers", "legStyle", "sleeveStyle", "lengthStyle", "attach"]);
  assert.deepEqual(Object.entries(kinds).filter(([, k]) => k === "design").map(([id]) => id), ["colour"]);
  // the capsule handlers and the generic named-piece ones; nothing names a side, a gather or a fold
  assert.deepEqual(src.intents.map((i) => [i.id, i.handler || i.id]).filter(([id, h]) => id !== h || ["skirtToTrousers", "legStyle", "sleeveStyle", "lengthStyle"].includes(id)), [
    ["waistcoatSleeves", "sleeveStyle"], ["reverseTop", "matchFaces"], ["matchColours", "matchFaces"], ["reverse", "reverseNamed"], ["remove", "removeNamed"],
    ["skirtToTrousers", "skirtToTrousers"], ["legStyle", "legStyle"], ["sleeveStyle", "sleeveStyle"], ["lengthStyle", "lengthStyle"], ["attach", "attachNamed"],
  ]);
  // guards: the refusal only while the waistcoat is on; trousers from the mini, legs on the shorts
  const guard = Object.fromEntries(src.intents.filter((i) => i.if).map((i) => [i.id, i.if]));
  assert.deepEqual(guard, { waistcoatSleeves: "worn:n-waistcoat", reverseTop: "worn:n-tee", skirtToTrousers: "worn:n-mini", legStyle: "worn:n-shorts" });
  // the §1.8 sentences are listed (the Home "Try" hints and the evidence script read them, K11)
  assert.deepEqual(src.sentences, SENTENCES);
  // a new shape is two calls: the old piece off (when there is one), then the new one on
  for (const id of ["legStyle", "sleeveStyle"]) {
    const verbs = src.intents.find((i) => i.id === id).calls.filter((c) => c.tool === "change_outfit").map((c) => c.args.do);
    assert.deepEqual(verbs, ["remove", "attach"], id);
  }
  assert.doesNotMatch(JSON.stringify(src), RETIRED);
  for (const k of ["notWorn", "noneToAttach", "which", "whichPiece", "whichToAttach", "alreadyOn", "swapped", "alsoOff", "othersKept", "undoDesign", "undoStyling", "sameColour", "sameColourOne"]) {
    assert.equal(typeof src.words[k], "string", k);
  }
});

test("fill, nameWords and pieceNamed: placeholders keep their type; a sentence names one piece, a tie, or none", () => {
  assert.deepEqual(fill({ index: "{i}", note: "the {name} is on", p: "{list}", keep: "{nope}" }, { i: 2, name: "mini", list: [1] }), { index: 2, note: "the mini is on", p: [1], keep: "{nope}" });
  assert.deepEqual(nameWords("Add the Long Sleeves"), ["add", "the", "long", "sleeve"]);
  assert.deepEqual(nameWords("Slim ankle-legs, please"), ["slim", "ankle", "leg", "please"]);
  assert.deepEqual(nameWords("the dress"), ["the", "dress"], "a double s stays");
  const shelfRows = [
    { uid: "n-sleeves", name: "Long sleeves", kind: "sleeve" },
    { uid: "n-elbow", name: "Elbow sleeves", kind: "sleeve" },
    { uid: "n-knee", name: "Knee length", kind: "skirt-length" },
    { uid: "n-bermuda", name: "Knee legs", kind: "trouser-leg" },
    { uid: "n-wide", name: "Wide legs", kind: "trouser-leg" },
  ];
  assert.equal(pieceNamed("add the long sleeves", shelfRows).row.uid, "n-sleeves");
  assert.equal(pieceNamed("zip on the knee length", shelfRows).row.uid, "n-knee", "two name words beat one");
  assert.equal(pieceNamed("attach n-wide", shelfRows).row.uid, "n-wide", "the uid said outright wins");
  assert.deepEqual(pieceNamed("add the sleeves", shelfRows).tied.map((r) => r.uid), ["n-sleeves", "n-elbow"]);
  assert.deepEqual(pieceNamed("add the legs", shelfRows).tied.map((r) => r.uid), ["n-bermuda", "n-wide"]);
  assert.deepEqual(pieceNamed("tell me a joke", shelfRows), {});
  // a kind word counts when the name is not said ("the top" is the crew top, "the skirt" the mini)
  const wornRows = [{ uid: "n-tee", name: "Crew top", kind: "bodice" }, { uid: "n-mini", name: "Mini", kind: "skirt-base" }];
  assert.equal(pieceNamed("reverse the top", wornRows).row.uid, "n-tee");
  assert.equal(pieceNamed("remove the skirt", wornRows).row.uid, "n-mini");
});

test("guardsHold reads the figure: worn:<uid>, face:<uid>=side1|side2, ! negates, unknown guards never hold", () => {
  const page = sample();
  assert.equal(guardsHold(page, {}), true, "no guard holds");
  assert.equal(guardsHold(page, { if: "worn:n-tee" }), true);
  assert.equal(guardsHold(page, { if: "worn:n-sleeves" }), false);
  assert.equal(guardsHold(page, { if: "!worn:n-sleeves" }), true);
  assert.equal(guardsHold(page, { if: ["worn:n-tee", "worn:n-mini"] }), true);
  assert.equal(guardsHold(page, { if: ["worn:n-tee", "worn:n-wide"] }), false, "every guard must hold");
  assert.equal(guardsHold(page, { if: "face:n-tee=side1" }), true);
  assert.equal(guardsHold(page, { if: "face:n-tee=side2" }), false);
  assert.equal(guardsHold(page, { if: "face:n-sleeves=side1" }), false, "a face guard needs the piece on");
  assert.equal(guardsHold(page, { if: "side:left" }), false);
  assert.equal(page.assemble({ do: "reverse", piece: "n-tee" }).ok, true);
  assert.equal(guardsHold(page, { if: "face:n-tee=side2" }), true);
  assert.equal(guardsHold(page, { if: "!face:n-tee=side1" }), true);

  // an intent with a guard is skipped while it fails: the next intent that matches runs instead
  const data = {
    label: "Prepared example",
    words: WALKTHROUGH.words,
    intents: [
      { id: "first", kind: "styling", handler: "reverseNamed", if: "worn:n-sleeves", match: ["\\bflip\\b"], calls: [{ tool: "change_outfit", args: { do: "reverse", piece: "{piece}" } }], reply: "first {pieceName}.{others}" },
      { id: "second", kind: "styling", handler: "reverseNamed", match: ["\\bflip\\b"], calls: [{ tool: "change_outfit", args: { do: "reverse", piece: "{piece}" } }], reply: "second {pieceName}.{others}" },
    ],
  };
  const fresh = sample();
  const s = createSample(fresh, null, data);
  let r = s.say("flip the mini");
  assert.equal(r.intent, "second");
  assert.match(r.reply, /^Without an AI key: second Mini\./);
  assert.equal(fresh.assemble({ do: "attach", piece: "n-sleeves" }).ok, true);
  r = s.say("flip the mini");
  assert.equal(r.intent, "first");
  assert.equal(wornOne(fresh, "n-mini").faceOut, "side1", "flipped twice");
});

test("unknown sentences get the help text and change nothing; the dock's createSample(page, {}) uses the site's actions", () => {
  const page = sample();
  const before = comparable(page);
  const s = createSample(page, {});
  for (const t of ["", "what is this?", "tell me a joke", "deepen the folds"]) {
    const r = s.say(t);
    assert.equal(r.handled, false, t);
    assert.equal(r.reply, SAMPLE.help);
    assert.deepEqual(r.steps, []);
  }
  assert.deepEqual(comparable(page), before);
  assert.equal(typeof s.actions.change_outfit.execute, "function");
  assert.match(SAMPLE.help, /sleeves/);
  // with no data every sentence gets the help text
  assert.equal(createSample(page, null, null).say("add the long sleeves").reply, SAMPLE.help);
});

test("the demo route by typing: long sleeves on, a length on and swapped, reverse, the mini off takes its length, all styling", () => {
  const page = sample();
  const { s, calls } = spied(page);
  const look = page.lookId;
  assert.deepEqual(worn(page), ["n-tee", "n-mini"]);

  let r = s.say("Add the long sleeves.");
  assert.equal(r.handled, true);
  assert.equal(r.kind, "styling");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "attach", piece: "n-sleeves" }]);
  assert.equal(r.reply, P("Long sleeves zipped on. That's styling: nothing was recut."));
  assert.equal(r.steps[0].message, "Long sleeves zipped on.");
  assert.deepEqual(worn(page), ["n-tee", "n-mini", "n-sleeves"]);

  r = s.say("Zip on the midi length");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "attach", piece: "n-midi" }]);
  assert.equal(r.reply, P("Midi length zipped onto the mini. That's styling: nothing was recut."));
  assert.ok(worn(page).includes("n-midi"));

  // a new length: the midi length comes off, then the knee length goes on (two calls, so it shows)
  let n = calls.length;
  r = s.say("add the knee length");
  assert.deepEqual(calls.slice(n), [["change_outfit", { do: "remove", piece: "n-midi" }], ["change_outfit", { do: "attach", piece: "n-knee" }]]);
  assert.equal(r.reply, P("Same mini, new length: I unzipped the midi length and zipped on the knee length."));
  assert.ok(worn(page).includes("n-knee") && !worn(page).includes("n-midi"));
  assert.ok(shelf(page).includes("n-midi"));

  // "reverse the top" turns the crew top and the sleeves that show its face (§1.8)
  n = calls.length;
  r = s.say("Reverse the top");
  assert.deepEqual(calls.slice(n), [["change_outfit", { do: "reverse", piece: "n-tee" }], ["change_outfit", { do: "reverse", piece: "n-sleeves" }]]);
  assert.deepEqual(r.steps.map((x) => x.message), [`Crew top: ${SAMPLE_NOTES.firstReverse.toLowerCase()}`, `Long sleeves: ${SAMPLE_NOTES.firstReverse.toLowerCase()}`]);
  assert.equal(r.reply, P("Crew top and long sleeves reversed: Ink face out. That's styling: the cut stays."));
  assert.equal(wornOne(page, "n-tee").faceOut, "side2");
  assert.equal(wornOne(page, "n-sleeves").faceOut, "side2", "the sleeves turned with the top");

  r = s.say("reverse the sleeves");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "reverse", piece: "Long sleeves" }]);
  assert.match(r.reply, /^Without an AI key: Long sleeves reversed: Pearl face out\. The other pieces are unchanged \(.+\)\. That's styling: the cut stays\.$/);
  assert.equal(wornOne(page, "n-sleeves").faceOut, "side1");
  assert.equal(page.lookId, look, "styling makes no new version");

  r = s.say("undo");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "undo" }]);
  assert.equal(r.reply, P("Undone: the last turn inside out."));
  assert.equal(wornOne(page, "n-sleeves").faceOut, "side2");

  // the mini is a base: the knee length zipped onto it comes off with it
  r = s.say("Remove the skirt");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "remove", piece: "Mini" }]);
  assert.equal(r.reply, P("Mini is off and waits under Can attach. The knee length came off with it. That's styling: nothing was recut."));
  assert.deepEqual(worn(page), ["n-tee", "n-sleeves"]);
  assert.ok(shelf(page).includes("n-mini") && shelf(page).includes("n-knee"));

  r = s.say("add the shorts");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "attach", piece: "Shorts" }]);
  r = s.say("add the legs");
  assert.equal(r.reply, P("Which one: Knee legs, Slim ankle legs or Wide legs?"));
  assert.deepEqual(r.steps, [], "a question makes no call");
  n = calls.length;
  r = s.say("attach the wide legs");
  assert.deepEqual(calls.slice(n), [["get_studio_state", {}], ["change_outfit", { do: "attach", piece: "n-wide" }]]);
  assert.equal(r.reply, P("Same shorts, now with legs: I zipped on the wide legs."));
  assert.deepEqual(worn(page), ["n-tee", "n-sleeves", "n-shorts", "n-wide"]);
  assert.deepEqual(rows(page), ["Crew top: Black face", "Long sleeves: Black face", "Shorts: Black face", "Wide legs: Black face"]);
  assert.equal(r.look, "Long-sleeve wide-leg jumpsuit", "every worn face is Ink: one garment");

  // the crew top takes its sleeves with it
  r = s.say("take off the crew top");
  assert.match(r.reply, /^Without an AI key: Crew top is off and waits under Can attach\. The long sleeves came off with it\./);
  assert.deepEqual(worn(page), ["n-shorts", "n-wide"]);
  for (const x of [r]) assert.ok(x.reply.startsWith("Without an AI key"));
  assert.equal(page.lookId, look, "still no new version");
});

test("questions and refusals: nothing named, already on, two of a kind, no sleeve zip on the waistcoat, nothing worn", () => {
  const page = sample();
  const { s, calls } = spied(page);
  let r = s.say("add the crew top");
  assert.equal(r.reply, P("The Crew top is already on."));
  assert.equal(calls.length, 0);
  r = s.say("add something");
  assert.match(r.reply, /^Without an AI key: Which piece\? Under Can attach: /);
  assert.match(r.reply, /Long sleeves/);
  r = s.say("reverse it");
  assert.equal(r.reply, P("Which piece: Crew top or Mini?"));
  r = s.say("add the sleeves");
  assert.equal(r.reply, P("Which one: Long sleeves, Elbow sleeves or Bell sleeves?"));
  assert.equal(calls.length, 0, "questions make no call");

  // the waistcoat goes on in place of the crew top; sleeves then have no zip to go on
  r = s.say("put on the waistcoat");
  assert.deepEqual(calls.at(-1), ["change_outfit", { do: "swap", piece: "Crew top", with: "Waistcoat" }]);
  assert.deepEqual(worn(page), ["n-waistcoat", "n-mini"]);
  r = s.say("add the long sleeves");
  assert.equal(r.handled, true);
  assert.equal(r.steps[0].ok, false);
  assert.equal(r.reply, P(REFUSE["missing-join"]));
  assert.ok(!worn(page).includes("n-sleeves"));
  r = s.say("put the sleeves on the waistcoat");
  assert.equal(r.reply, P(REFUSE["missing-join"]), "a tie the waistcoat refuses gets the page's reason, not a question");

  // trouser legs need the shorts: the page says so
  r = s.say("add the wide legs");
  assert.equal(r.steps[0].ok, false);
  assert.match(r.reply, /^Without an AI key: .*shorts/);

  for (const t of ["remove the waistcoat", "remove the mini"]) assert.equal(s.say(t).steps[0].ok, true, t);
  assert.deepEqual(worn(page), []);
  assert.equal(s.say("reverse the mini").reply, P(WALKTHROUGH.words.notWorn));
  assert.equal(s.say("remove the mini").reply, P(WALKTHROUGH.words.notWorn));
});

test("a typed step leaves the same page state as the button that does it", () => {
  const ui = sample();
  const typed = newPage();
  typed.restore(JSON.parse(JSON.stringify(ui.snapshot())));
  const s = createSample(typed);
  for (const [sentence, ...ops] of [
    ["add the long sleeves", { do: "attach", piece: "Long sleeves" }],
    ["reverse the sleeves", { do: "reverse", piece: "Long sleeves" }],
    ["zip on the midi length", { do: "attach", piece: "Midi length" }],
    ["add the knee length", { do: "remove", piece: "Midi length" }, { do: "attach", piece: "Knee length" }],
    ["remove the mini", { do: "remove", piece: "Mini" }],
    ["add the shorts", { do: "attach", piece: "Shorts" }],
    ["attach the slim ankle legs", { do: "attach", piece: "Slim ankle legs" }],
    ["make them wide-leg trousers", { do: "remove", piece: "Slim ankle legs" }, { do: "attach", piece: "Wide legs" }],
    ["undo", { do: "undo" }, { do: "undo" }],
  ]) {
    assert.equal(s.say(sentence).steps.every((x) => x.ok), true, sentence);
    for (const op of ops) assert.equal(ui.assemble(op).ok, true, sentence);
    assert.deepEqual(comparable(typed), comparable(ui), sentence);
  }
});

test("Make it camel is a colour change: one make_design edit, the cut and signature kept, undo puts it back", () => {
  const page = sample();
  const { s, calls } = spied(page);
  s.say("add the long sleeves");
  const before = cuts(page);
  const sig = page.getState().look.signature;
  const look = page.lookId;
  let r = s.say("Make it camel");
  assert.equal(r.kind, "design");
  assert.equal(r.reply, P("Crew top, mini and long sleeves are now Camel outside. That's a colour change: the cut is unchanged."));
  const [tool, args] = calls.at(-1);
  assert.equal(tool, "make_design");
  assert.equal(args.mode, "edit");
  assert.equal(args.scope, "colour");
  const design = JSON.parse(args.design);
  assert.equal(design.patches.length, 3);
  for (const p of design.patches) assert.deepEqual(p.faces, { side1: { colour: "caramel" } });
  assert.notEqual(page.lookId, look, "a design change is a new version");
  assert.deepEqual(cuts(page), before, "the cut is unchanged");
  assert.equal(page.getState().look.signature, sig);
  assert.deepEqual(worn(page), ["n-tee", "n-mini", "n-sleeves"], "the same pieces, recoloured");
  for (const m of page.modules) assert.equal(m.faces.side1.colour, "caramel", m.uid);

  r = s.say("undo");
  assert.equal(r.kind, "design");
  assert.equal(calls.at(-1)[0], "make_design");
  assert.equal(r.reply, P("Undone: the colour change. The cut is back as it was before, as a new version."));
  assert.deepEqual(page.modules.map((m) => m.faces.side1.colour), ["pearl", "black", "pearl"]);
  assert.deepEqual(cuts(page), before);

  // one named piece: only it changes
  r = s.say("Make the mini camel.");
  assert.equal(r.reply, P("Mini is now Camel outside. That's a colour change: the cut is unchanged."));
  assert.equal(wornOne(page, "n-mini").faces.side1.colour, "caramel");
  assert.notEqual(wornOne(page, "n-tee").faces.side1.colour, "caramel");
  assert.equal(signature(page.currentLook().look), sig);
  r = s.say("make the mini camel");
  assert.equal(r.reply, P("The mini is already Camel outside."));
  assert.deepEqual(r.steps, []);

  // a reversed piece: what is out takes the colour, its first face stays
  s.say("undo");
  s.say("reverse the sleeves");
  const side1 = wornOne(page, "n-sleeves").faces.side1.colour;
  r = s.say("make the sleeves camel");
  assert.equal(wornOne(page, "n-sleeves").faces.side2.colour, "caramel");
  assert.equal(wornOne(page, "n-sleeves").faces.side1.colour, side1);
  assert.match(r.reply, /^Without an AI key: Long sleeves is now Camel outside\./);
  assert.match(page.piecesInLook().find((p) => p.uid === "n-sleeves").faceOutName, /^Ca(mel|ramel) face$/);
});

test("save this as Weekend, then open Weekend, by typing", () => {
  const page = sample();
  const s = createSample(page);
  s.say("add the long sleeves");
  s.say("reverse the sleeves");
  let r = s.say("Save this as \"Weekend\".");
  assert.equal(r.reply, P("Saved as Weekend. Open it again from History, or say \"open Weekend\"."));
  assert.deepEqual(page.savedLooks().map((x) => x.name), ["Weekend"]);
  s.say("take off the crew top");
  assert.equal(wornOne(page, "n-sleeves"), null, "the sleeves came off with the top");
  r = s.say("open Weekend");
  assert.equal(r.handled, true);
  assert.equal(r.reply, P("Opened Weekend: its pieces, faces and what is zipped on, as saved."));
  assert.equal(wornOne(page, "n-sleeves").faceOut, "side2", "as saved");
  assert.deepEqual(worn(page), ["n-tee", "n-mini", "n-sleeves"]);
  r = s.say("open Day");
  assert.equal(r.steps[0].ok, false);
  assert.match(r.reply, /^Without an AI key: There is no saved look "Day"/);
  r = s.say("undo");
  assert.equal(r.reply, P("Undone: opening the look."));
  assert.deepEqual(worn(page), ["n-mini"]);
});

test("each §1.8 sentence hits its intent and makes exactly the calls §1.8 lists, at most 8 per turn", () => {
  const page = sample();
  const { s, calls } = spied(page);
  const want = [
    ["add the long sleeves", "sleeveStyle", [["change_outfit", { do: "attach", piece: "n-sleeves" }]]],
    ["make it a midi", "lengthStyle", [["change_outfit", { do: "attach", piece: "n-midi" }]]],
    ["reverse the top", "reverseTop", [["change_outfit", { do: "reverse", piece: "n-tee" }], ["change_outfit", { do: "reverse", piece: "n-sleeves" }]]],
    ["swap the skirt for trousers", "skirtToTrousers", [["get_studio_state", {}], ["change_outfit", { do: "remove", piece: "n-mini" }], ["change_outfit", { do: "attach", piece: "n-shorts" }], ["change_outfit", { do: "attach", piece: "n-trouser" }]]],
    ["make these wide-leg trousers", "legStyle", [["get_studio_state", {}], ["change_outfit", { do: "remove", piece: "n-trouser" }], ["change_outfit", { do: "attach", piece: "n-wide" }]]],
    ["save it as Weekend", "save", [["change_outfit", { do: "save", name: "Weekend" }]]],
    ["open Weekend", "open", [["change_outfit", { do: "open", name: "Weekend" }]]],
    ["undo", "undo", [["change_outfit", { do: "undo" }]]],
  ];
  for (const [sentence, intent, made] of want) {
    const n = calls.length;
    const r = s.say(sentence);
    assert.equal(r.handled, true, sentence);
    assert.equal(r.intent, intent, sentence);
    assert.equal(r.kind, "styling", sentence);
    assert.ok(r.reply.startsWith("Without an AI key: "), sentence);
    assert.deepEqual(calls.slice(n), made, sentence);
    assert.ok(made.length <= 8, `${sentence}: at most 8 tool calls`);
    assert.ok(r.steps.every((x) => x.ok), `${sentence}: ${JSON.stringify(r.steps)}`);
  }
  assert.equal(s.say("make these wide-leg trousers").reply, P("The Wide legs are already on."), "after undoing the open, Weekend's wide legs are on");
  // the refusal, while the waistcoat is on: one attach, refused by the page with missing-join
  const vest = sample();
  const v = spied(vest);
  assert.equal(vest.assemble({ do: "swap", piece: "n-tee", with: "n-waistcoat" }).ok, true);
  const r = v.s.say(SENTENCES.at(-1));
  assert.equal(r.intent, "waistcoatSleeves");
  assert.deepEqual(v.calls, [["change_outfit", { do: "attach", piece: "n-sleeves" }]]);
  assert.equal(r.steps[0].ok, false);
  assert.equal(r.reply, P(REFUSE["missing-join"]));
  assert.equal(SiteActions.tools(vest).change_outfit.execute({ do: "attach", piece: "n-sleeves" }).code, "missing-join");
  assert.ok(!worn(vest).includes("n-sleeves"));
  // with the crew top on, the same words are an ordinary sleeve request, not the refusal
  const tee = sample();
  assert.notEqual(createSample(tee).say(SENTENCES.at(-1)).intent, "waistcoatSleeves");
});

test("undo takes back a whole typed request: both calls of a new shape, then the step before", () => {
  const page = sample();
  const { s, calls } = spied(page);
  for (const t of ["swap the skirt for trousers", "make these wide-leg trousers"]) assert.ok(s.say(t).steps.every((x) => x.ok), t);
  assert.deepEqual(worn(page), ["n-tee", "n-shorts", "n-wide"]);
  let n = calls.length;
  let r = s.say("undo");
  assert.deepEqual(calls.slice(n), [["change_outfit", { do: "undo" }], ["change_outfit", { do: "undo" }]]);
  assert.equal(r.reply, P("Undone: your last request, 2 changes, so the figure is back as it was."));
  assert.deepEqual(worn(page), ["n-tee", "n-shorts", "n-trouser"], "the slim legs are back");
  n = calls.length;
  r = s.say("undo");
  assert.equal(calls.length - n, 3, "the skirt-to-trousers turn made three changes");
  assert.deepEqual(worn(page), ["n-tee", "n-mini"]);
  // a button press in between makes the typed history stale: undo is then one step
  s.say("add the long sleeves");
  assert.equal(page.assemble({ do: "reverse", piece: "n-tee" }).ok, true);
  n = calls.length;
  s.say("undo");
  assert.equal(calls.length - n, 1);
  assert.equal(wornOne(page, "n-tee").faceOut, "side1");
  assert.ok(worn(page).includes("n-sleeves"));
});

test("new shapes by typing: sleeves longer or shorter, lengths on and off, shorts to a skirt, matched faces", () => {
  const page = sample();
  const { s, calls } = spied(page);
  const turn = (t) => { const n = calls.length; const r = s.say(t); return { r, made: calls.slice(n) }; };
  let { r, made } = turn("add the elbow sleeves");
  assert.deepEqual(made, [["change_outfit", { do: "attach", piece: "n-elbow" }]]);
  ({ r, made } = turn("make the sleeves longer"));
  assert.deepEqual(made, [["change_outfit", { do: "remove", piece: "n-elbow" }], ["change_outfit", { do: "attach", piece: "n-bell" }]]);
  assert.equal(r.reply, P("Same top, new sleeves: I unzipped the elbow sleeves and zipped on the bell sleeves."));
  assert.equal(r.look, "Bell-sleeve top + mini");
  ({ r, made } = turn("longer sleeves please"));
  assert.deepEqual(made.map(([, a]) => `${a.do} ${a.piece}`), ["remove n-bell", "attach n-sleeves"]);
  ({ r, made } = turn("make the sleeves longer"));
  assert.equal(r.reply, P("The long sleeves are the longest sleeves."));
  assert.deepEqual(made, []);
  ({ r } = turn("add the long sleeves"));
  assert.equal(r.reply, P("The Long sleeves are already on."));
  // lengths: on, longer, back to the mini
  ({ made } = turn("knee length"));
  assert.deepEqual(made, [["change_outfit", { do: "attach", piece: "n-knee" }]]);
  ({ r, made } = turn("make it longer"));
  assert.deepEqual(made.map(([, a]) => `${a.do} ${a.piece}`), ["remove n-knee", "attach n-midi"]);
  ({ r } = turn("longer"));
  assert.equal(r.reply, P("The midi length is the longest length."));
  ({ r, made } = turn("back to the mini"));
  assert.deepEqual(made, [["change_outfit", { do: "remove", piece: "n-midi" }]]);
  assert.equal(r.reply, P("Back to the mini: I unzipped the midi length."));
  assert.equal(r.look, "Long-sleeve top + mini");
  // from trousers back to a skirt: the shorts come off with their legs, the mini and the length go on
  turn("swap the skirt for bermudas");
  assert.deepEqual(worn(page), ["n-tee", "n-sleeves", "n-shorts", "n-bermuda"]);
  ({ r, made } = turn("make it a midi"));
  assert.deepEqual(made.map(([, a]) => `${a.do} ${a.piece}`), ["remove n-shorts", "attach n-mini", "attach n-midi"]);
  assert.equal(r.reply, P("Shorts off, skirt on: I unzipped the shorts and the knee legs and zipped on the mini and the midi length. That's styling: nothing was recut."));
  // match the colours: the waistcoat row matches on Camel, so the mini and its length turn
  turn("put on the waistcoat");
  assert.deepEqual(worn(page), ["n-waistcoat", "n-mini", "n-midi"], "the sleeves came off with the crew top");
  ({ r, made } = turn("match the colours"));
  assert.deepEqual(made.map(([, a]) => `${a.do} ${a.piece}`), ["reverse n-mini", "reverse n-midi"]);
  assert.equal(r.reply, P("Mini and midi length reversed: every piece is Camel outside now. That's styling: the cut stays."));
  assert.equal(r.look, "Waistcoat midi dress");
  ({ r, made } = turn("match the colours"));
  assert.equal(r.reply, P("Every piece is already Camel outside."));
  assert.deepEqual(made, []);
  // legs need the shorts; with the mini on, "add the wide legs" is the page's refusal, not a lower swap
  ({ r } = turn("add the wide legs"));
  assert.equal(r.steps[0].ok, false);
  assert.match(r.reply, /^Without an AI key: .*shorts/);
  for (const x of [r]) assert.ok(x.reply.startsWith("Without an AI key"));
});

test("a colour change that leaves every face Ink names the one-piece garment (judge UX: make it black kept '+ wide-leg trousers')", () => {
  const page = sample();
  const { s } = spied(page);
  for (const t of ["add the long sleeves", "reverse the top", "make it a midi", "swap the skirt for trousers", "make these wide-leg trousers", "reverse the shorts"]) assert.equal(s.say(t).handled, true, t);
  assert.equal(page.garmentLabel().label, "Long-sleeve top + wide-leg trousers", "Camel shorts and legs under an Ink top: separates");
  const r = s.say("make it black");
  assert.equal(r.handled, true);
  assert.match(r.reply, /now Ink outside/);
  assert.equal(page.garmentLabel().label, "Long-sleeve wide-leg jumpsuit", "every out face Ink: the jumpsuit");
  assert.equal(page.getState().look.name, "Long-sleeve wide-leg jumpsuit");
});

test("sampleFor: one walkthrough per page, shared by the brief box and the Ask chat; knows() reads only the words", () => {
  const page = sample();
  const a = sampleFor(page);
  assert.equal(sampleFor(page), a, "the same walkthrough for the same page");
  assert.notEqual(sampleFor(sample()), a, "another page gets its own");
  assert.equal(a.knows("Make these wide-leg trousers"), true);
  assert.equal(a.knows("add the long sleeves"), true);
  assert.equal(a.knows("Is it machine washable? Tell me about the fabric."), false);
  assert.equal(a.knows(""), false);
  // "undo" after a turn typed in either place takes back that whole turn (two calls for a new shape)
  assert.equal(a.say("swap the skirt for trousers").handled, true);
  assert.equal(sampleFor(page).say("make these wide-leg trousers").handled, true);
  assert.ok(worn(page).includes("n-wide"));
  assert.equal(a.say("undo").handled, true);
  assert.ok(worn(page).includes("n-trouser") && !worn(page).includes("n-wide"), worn(page).join());
});

test("\"What can I make from the leftovers?\" reads the cloth estimate and names an offcut idea, changing nothing", () => {
  const page = sample();
  const { s, calls } = spied(page);
  const before = worn(page);
  const r = s.say("What can I make from the leftovers?");
  assert.equal(r.handled, true);
  assert.equal(r.intent, "leftovers");
  assert.equal(r.kind, "cloth");
  assert.deepEqual(calls, [["get_studio_state", {}]]);
  const state = SiteActions.tools(page).get_studio_state.execute({});
  assert.ok(r.reply.includes(state.fabric.leftovers.charityIdea), "the reply is the cloth estimate's own offcut idea");
  assert.doesNotMatch(r.reply, /\[object Object\]/);
  assert.match(r.reply, /The Remnant Room/);
  assert.deepEqual(worn(page), before, "nothing changed");
});
