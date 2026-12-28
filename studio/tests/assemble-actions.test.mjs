// The assistant's wearing changes (BUILD 3B, §1 #9, #12-#14, #22; BUILD-CAPSULE §1.8): on the capsule,
// website_change_outfit's attach, remove, swap, reverse, undo, save and open call page.assemble, the
// one rule path the Pieces buttons use, so the agent path and the UI path leave identical page state;
// each verb takes only its own fields; the schemas stay flat and strict; set_preview has no
// whole-outfit face; the demo's two assistant turns are styling ("Swap the skirt for trousers": remove the
// mini, attach the shorts and the slim legs; "Make these wide-leg trousers": remove the slim ankle legs,
// attach the wide legs: two calls, so the change shows) while a colour change is a design edit.
// The real network, runtime and page code, driven by a scripted model. No LLM provider is called.
// Run from the repository root: node --test "studio/tests/assemble-actions.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { ActionRegistry } from "../runtime/actions.js";
import { AgentNetwork } from "../runtime/kernel.js";
import { runAgent } from "../runtime/runner.js";
import { TraceBus } from "../runtime/trace.js";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";
import { ScriptedModel } from "./scripted_model.mjs";

const BASE = "http://127.0.0.1:8080";
const NETWORK_NAME = "szugar_studio";

globalThis.document = StubDocument.fromHtml(await readFile(new URL("../index.html", import.meta.url), "utf8"), `${BASE}/`);
globalThis.Option = StubOption;
globalThis.CSS = {escape: String};
class NeverIntersects {
  observe() {}
  disconnect() {}
}
globalThis.IntersectionObserver = NeverIntersects;
globalThis.window = {IntersectionObserver: NeverIntersects};
const { registerActions, SiteActions } = await import("../site-actions.js");
const { App, StudioPage } = await import("../js/app.js");
const { ReferenceStore } = await import("../js/references.js");
const { CODES } = await import("../js/assembly.js");
const C = await import("../js/copy.js");
const { SAMPLE_NOTES } = C;
delete globalThis.window;

function memoryStorage() {
  const m = new Map();
  return {getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k)};
}
const newPage = () => new StudioPage({references: new ReferenceStore({storage: null}), savedStores: [memoryStorage()]});

/** The page state without what differs between two pages by design: saved-look ids and times. */
function comparable(page) {
  const st = page.getState();
  st.assembly.saved = st.assembly.saved.map((x) => x.name);
  delete st.version;
  return st;
}

/** A page with the capsule's prepared example (Tee + mini). */
function sample() {
  const page = newPage();
  assert.equal(page.loadSample("capsule").ok, true);
  return page;
}

/** Two pages with the identical prepared example (the second restored from the first's snapshot). */
function twins() {
  const ui = sample();
  const agent = newPage();
  assert.equal(agent.restore(JSON.parse(JSON.stringify(ui.snapshot()))).ok, true);
  assert.deepEqual(agent.available.map((m) => m.uid), ui.available.map((m) => m.uid), "a restore keeps all ten pieces under Can attach");
  assert.deepEqual(comparable(agent), comparable(ui), "the twins start equal");
  return {ui, agent};
}

/** Run one visitor message through the real front agent on App.page. */
async function runFront(steps, message) {
  const config = JSON.parse(await readFile(new URL(`../${NETWORK_NAME}.network.json`, import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const network = new AgentNetwork(config, NETWORK_NAME);
  const registry = new ActionRegistry();
  await registerActions({register: registry.register.bind(registry, {base: BASE, network: NETWORK_NAME})});
  const model = new ScriptedModel(steps);
  const ctx = {
    network, manifest, actions: registry, baseOrigin: BASE, displayOrigin: new URL(BASE).host,
    trace: new TraceBus(), isTop: true, frontMan: network.findFrontMan(), history: [], llm: model,
    confirmWebsiteActions: async () => true,
  };
  const result = await runAgent(ctx, ctx.frontMan, message, null, []);
  return {model, result, prompt: model.calls[0].messages[0].content, tools: model.calls[0].tools};
}
const lastResult = (request) => ScriptedModel.resultsIn(request).at(-1);

test("each wearing verb through change_outfit leaves the same page state as the Pieces button (page.assemble)", () => {
  const {ui, agent} = twins();
  const change = SiteActions.tools(agent).change_outfit;
  const ops = [
    [{do: "attach", piece: "Long sleeves"}],
    [{do: "reverse", piece: "Long sleeves"}],
    [{do: "attach", piece: "Midi length"}],
    [{do: "swap", piece: "Midi length", with: "Knee length"}],
    [{do: "remove", piece: "Knee length"}],
    [{do: "attach", piece: "Midi length"}],
    [{do: "undo"}],
    [{do: "attach", piece: "Knee length"}],
    [{do: "save", name: "Weekend"}],
    [{do: "remove", piece: "Mini"}],
    [{do: "attach", piece: "Shorts"}],
    [{do: "attach", piece: "Slim ankle legs"}],
    [{do: "remove", piece: "Slim ankle legs"}],
    [{do: "attach", piece: "Wide legs"}],
    [{do: "open", name: "weekend"}],
    [{do: "reverse", index: 2}, {do: "reverse", piece: 2}],
    [{do: "remove", index: 0}, {do: "remove", piece: 0}],
  ];
  for (const [args, uiArgs = args] of ops) {
    const r1 = ui.assemble(uiArgs);
    const r2 = change.execute(args);
    assert.equal(r1.ok, true, `${JSON.stringify(uiArgs)}: ${r1.reason}`);
    assert.equal(r2.ok, true, `${JSON.stringify(args)}: ${r2.reason}`);
    assert.equal(r2.kind, "styling");
    assert.equal(r2.message, r1.message);
    assert.deepEqual(r2.changed, r1.changed);
    // the model sees what is on and what waits under Can attach
    assert.deepEqual(r2.assembly.pieces.map((p) => p.name), ui.piecesInLook().map((p) => p.name));
    assert.deepEqual(comparable(agent), comparable(ui), `state differs after ${JSON.stringify(args)}`);
  }
  // "open weekend" brought back the crew top, the sleeves (reversed), the mini and the knee length;
  // the sleeves turned back, then the crew top came off and took its sleeves with it
  assert.deepEqual(agent.modules.map((m) => m.uid), ["n-mini", "n-knee"]);
  assert.equal(agent.available.find((m) => m.uid === "n-sleeves").faceOut, "side1");
  assert.equal(agent.available.length, 10, "every other piece waits under Can attach");
});

test("refusals through change_outfit are page.assemble's own words and codes, and change nothing", () => {
  const {ui, agent} = twins();
  const change = SiteActions.tools(agent).change_outfit;
  const cases = [
    [{do: "attach", piece: "Wide legs"}, "place", C.REFUSE.place("trouser-leg", "skirt-base")],
    [{do: "attach", piece: "Shorts"}, "occupied", C.REFUSE.occupied("shorts-base", {on: "Mini"})],
    [{do: "attach", piece: "Waistcoat"}, "occupied", C.REFUSE.occupied("bodice", {on: "Crew top"})],
  ];
  for (const [args, code, reason] of cases) {
    const before = comparable(agent);
    const r = change.execute(args);
    const u = ui.assemble(args);
    assert.equal(r.ok, false);
    assert.equal(r.code, code);
    assert.equal(r.reason, reason);
    assert.deepEqual(r, u, "the same refusal from both paths");
    assert.deepEqual(comparable(agent), before, "a refusal changes nothing");
  }
  assert.equal(change.execute({do: "attach", piece: "Long sleeves"}).ok, true);
  const occ = change.execute({do: "attach", piece: "Bell sleeves"});
  assert.equal(occ.code, "occupied");
  assert.equal(occ.reason, C.REFUSE.occupied("sleeve", {base: "Crew top", on: "Long sleeves"}));
  assert.equal(occ.reason, "The crew top already has the long sleeves zipped on. Swap them instead.");
  assert.ok(CODES.includes("occupied") && CODES.includes("missing-join"));
  // sleeves with no top under them bring the crew top along, so an empty mannequin takes any piece
  change.execute({do: "remove", piece: "Crew top"});
  const both = change.execute({do: "attach", piece: "Long sleeves"});
  assert.equal(both.ok, true);
  assert.equal(both.message, C.ASSEMBLY.attachWithBase("Long sleeves", "Crew top", "sleeve"));
  assert.deepEqual(both.changed, ["n-tee", "n-sleeves"]);
  change.execute({do: "remove", piece: "Crew top"});
  // the waistcoat has no sleeve zip
  assert.equal(change.execute({do: "attach", piece: "Waistcoat"}).ok, true);
  const mj = change.execute({do: "attach", piece: "Elbow sleeves"});
  assert.equal(mj.code, "missing-join");
  assert.equal(mj.reason, C.REFUSE["missing-join"]);
});

test("each verb takes only its own fields (with is read without shadowing the reserved word)", () => {
  const page = sample();
  const change = SiteActions.tools(page).change_outfit;
  const before = comparable(page);
  for (const [args, field, re] of [
    [{do: "attach", piece: "Long sleeves", with: "Elbow sleeves"}, "with", /"with" does not go with do: attach/],
    [{do: "swap", piece: "Mini", name: "x"}, "name", /"name" does not go with do: swap/],
    [{do: "undo", piece: "Mini"}, "piece", /"piece" does not go with do: undo/],
    [{do: "save", piece: "Mini"}, "piece", /"piece" does not go with do: save/],
    [{do: "open", index: 1}, "index", /"index" does not go with do: open/],
    [{do: "reverse", piece: "Mini", index: 1}, "index", /piece or index, not both/],
    [{do: "attach", kind: "sleeve"}, "kind", /"kind" does not go with do: attach/],
    [{do: "update", piece: "Mini"}, "piece", /"piece" does not go with do: update/],
    [{do: "try", piece: "vesper", name: "x"}, "name", /"name" does not go with do: try/],
    [{do: "dance"}, "do", /do must be one of: add, update, preset, attach, remove, swap, reverse, undo, redo, save, open, try/],
  ]) {
    const r = change.execute(args);
    assert.equal(r.ok, false, JSON.stringify(args));
    assert.equal(r.field, field, JSON.stringify(args));
    assert.match(r.reason, re);
  }
  assert.deepEqual(comparable(page), before);
  // the source reads `with` as a destructured name, never as a variable called with
  const src = SiteActions.changeOutfit.toString();
  assert.match(src, /const \{ with: other \} = args/);
});

test("the schemas are flat and strict: no oneOf, anyOf or null; set_preview has shot and material, not face", () => {
  const tools = SiteActions.tools(newPage());
  const walk = (schema, path) => {
    assert.ok(!("oneOf" in schema) && !("anyOf" in schema) && !("allOf" in schema), `${path} uses a combinator`);
    if (Array.isArray(schema.type)) assert.fail(`${path} has a type list`);
    assert.notEqual(schema.type, "null", path);
    if (schema.type === "object") assert.equal(schema.additionalProperties, false, `${path} allows extra fields`);
    for (const [k, v] of Object.entries(schema.properties || {})) walk(v, `${path}.${k}`);
    if (schema.items) walk(schema.items, `${path}[]`);
  };
  for (const name of ["change_outfit", "set_preview"]) walk(tools[name].inputSchema, name);
  const co = tools.change_outfit.inputSchema.properties;
  assert.deepEqual(co.do.enum, ["add", "update", "preset", "attach", "remove", "swap", "reverse", "undo", "redo", "save", "open", "try"]);
  for (const k of ["piece", "with", "name"]) assert.deepEqual(co[k], {type: "string"});
  assert.ok(!("id" in co), "open takes name only");
  const sp = tools.set_preview.inputSchema.properties;
  assert.ok(!("face" in sp) && !("display" in sp));
  assert.deepEqual(sp.shot, {type: "string", enum: ["front", "three", "side", "back", "closeup"]});
  assert.deepEqual(sp.material, {type: "string", enum: ["finished", "matte"]});
  // restyle has no finish: a finish is set only through make_design
  assert.ok(!JSON.stringify(tools.restyle.inputSchema).includes("finish"));
});

test("set_preview's shot goes to the page; material reaches the stage the toolbar drives", () => {
  const page = sample();
  const seen = [];
  page.previewController = {setPreview: (p) => seen.push(p)};
  const preview = SiteActions.tools(page).set_preview;
  let r = preview.execute({shot: "three", material: "matte"});
  assert.equal(r.ok, true);
  assert.equal(r.preview.shot, "three");
  assert.equal(r.material, "matte");
  assert.deepEqual(seen, [{material: "matte"}]);
  r = preview.execute({material: "finished"});
  assert.equal(r.ok, true);
  assert.deepEqual(seen.at(-1), {material: "finished"});
  assert.equal(preview.execute({material: "shiny"}).field, "material");
});

test("through the live agent path: attach long sleeves, lengthen, reverse, remove, undo and save as the model calls them", async () => {
  const page = sample();
  App.page = page;
  const calls = [
    {do: "attach", piece: "n-sleeves"},
    {do: "attach", piece: "n-midi"},
    {do: "reverse", piece: "n-tee"},
    {do: "remove", piece: "n-midi"},
    {do: "undo"},
    {do: "save", name: "Weekend"},
  ];
  const steps = calls.map((args, i) => (req) => {
    if (i > 0) assert.equal(lastResult(req).result.ok, true, JSON.stringify(lastResult(req).result));
    return {tool: "website_change_outfit", arguments: args};
  });
  steps.push((req) => {
    const r = lastResult(req).result;
    assert.equal(r.ok, true);
    return {text: "Saved as Weekend."};
  });
  const {model, result, prompt} = await runFront(steps, "Zip on the long sleeves and the midi, reverse the top, take the midi off, undo that, and save this as Weekend.");
  assert.match(result.text, /Weekend/);
  assert.match(prompt, /Wearing changes \(attach, remove, swap, reverse, undo, redo, save\): change_outfit, never a redesign\./);
  const results = model.toolResults(calls.length).map((x) => x.result);
  assert.deepEqual(results.map((r) => r.message), [
    C.ASSEMBLY.attach("Long sleeves", {kind: "sleeve"}), C.ASSEMBLY.attach("Midi length", {kind: "skirt-length"}),
    SAMPLE_NOTES.firstReverse, C.ASSEMBLY.remove("Midi length", "skirt-length"), "Undone: the piece you took off is back on.", C.ASSEMBLY.save,
  ]);
  const faces = Object.fromEntries(page.piecesInLook().map((p) => [p.uid, p.faceOut]));
  assert.deepEqual(faces, {"n-tee": "side2", "n-mini": "side1", "n-sleeves": "side1", "n-midi": "side1"});
  assert.deepEqual(page.savedLooks().map((x) => x.name), ["Weekend"]);
});

test("the demo's two assistant turns: swap the skirt for trousers (4 calls), then make them wide-leg (3 calls), all styling", async () => {
  const page = sample();
  App.page = page;
  // the demo state before Ask (§1.8): long sleeves and the midi length on, top and sleeves reversed to Ink
  for (const op of [{do: "attach", piece: "n-sleeves"}, {do: "attach", piece: "n-midi"}, {do: "reverse", piece: "n-tee"}, {do: "reverse", piece: "n-sleeves"}]) assert.equal(page.assemble(op).ok, true);
  assert.equal(page.garmentLabel().label, "Long-sleeve midi dress");
  const look = page.lookId;

  // turn 1: "Swap the skirt for trousers." read, the mini off (its midi length goes with it), shorts and slim legs on
  let run = await runFront([
    {tool: "website_get_studio_state", arguments: {}},
    (req) => {
      const st = lastResult(req).result;
      assert.ok(JSON.stringify(st).includes("Midi length"), "the state lists what is zipped on");
      return {tool: "website_change_outfit", arguments: {do: "remove", piece: "n-mini"}};
    },
    (req) => {
      const r = lastResult(req).result;
      assert.equal(r.ok, true, r.reason);
      assert.deepEqual(r.changed, ["n-mini", "n-midi"], "the midi length comes off with the mini");
      return {tool: "website_change_outfit", arguments: {do: "attach", piece: "n-shorts"}};
    },
    (req) => {
      assert.equal(lastResult(req).result.ok, true);
      return {tool: "website_change_outfit", arguments: {do: "attach", piece: "n-trouser"}};
    },
    (req) => {
      const r = lastResult(req).result;
      assert.equal(r.ok, true, r.reason);
      return {text: "Same top: I unzipped the mini and its midi length and zipped on the shorts and the slim ankle legs."};
    },
  ], "Swap the skirt for trousers.");
  assert.equal(run.model.calls.length, 5, "four tool calls and the reply");
  assert.match(run.prompt, /Wearing changes \(attach, remove, swap, reverse, undo, redo, save\): change_outfit, never a redesign\./);
  assert.match(run.prompt, /New sleeves, length or legs: remove the old piece, then attach the new, so it shows\. Trousers = shorts \+ legs\./);
  assert.deepEqual(page.modules.map((m) => m.uid), ["n-tee", "n-sleeves", "n-shorts", "n-trouser"]);
  assert.equal(page.garmentLabel().label, "Long-sleeve jumpsuit");

  // turn 2: "Make these wide-leg trousers." read, the slim legs off, the wide legs on: two calls, so the change shows
  run = await runFront([
    {tool: "website_get_studio_state", arguments: {}},
    (req) => {
      const st = lastResult(req).result;
      assert.ok(JSON.stringify(st).includes("Slim ankle legs"), "the state lists the legs that are on");
      return {tool: "website_change_outfit", arguments: {do: "remove", piece: "n-trouser"}};
    },
    (req) => {
      const r = lastResult(req).result;
      assert.equal(r.ok, true, r.reason);
      assert.deepEqual(r.changed, ["n-trouser"]);
      return {tool: "website_change_outfit", arguments: {do: "attach", piece: "n-wide"}};
    },
    (req) => {
      const r = lastResult(req).result;
      assert.equal(r.ok, true, r.reason);
      return {text: "Same shorts, new legs: I unzipped the slim ankle legs and zipped on the wide legs."};
    },
  ], "Make these wide-leg trousers.");
  assert.equal(run.model.calls.length, 4, "three tool calls and the reply");
  assert.match(run.result.text, /Same shorts, new legs/);
  assert.deepEqual(page.modules.map((m) => m.uid), ["n-tee", "n-sleeves", "n-shorts", "n-wide"]);
  assert.equal(page.garmentLabel().label, "Long-sleeve wide-leg jumpsuit");
  for (const uid of ["n-trouser", "n-mini", "n-midi"]) assert.ok(page.available.some((m) => m.uid === uid), `${uid} waits under Can attach`);
  assert.equal(page.lookId, look, "styling makes no design version");
  // the agent path and the prepared example leave the same page (sample-walkthrough makes these calls)
  const typed = sample();
  const {createSample} = await import("../js/sample-walkthrough.js");
  const ex = createSample(typed);
  for (const t of ["add the long sleeves", "make it a midi", "reverse the top", "swap the skirt for trousers", "make these wide-leg trousers"]) assert.ok(ex.say(t).steps.every((x) => x.ok), t);
  assert.deepEqual(typed.modules.map((m) => [m.uid, m.faceOut || "side1"]), page.modules.map((m) => [m.uid, m.faceOut || "side1"]));
});

test("a colour change is a design edit through make_design: a new version, the same pieces", async () => {
  const page = sample();
  App.page = page;
  page.assemble({do: "attach", piece: "Long sleeves"});
  const look = page.lookId;
  const ids = page.modules.map((m) => m.uid);
  // styling: a swap keeps the look's cut (no new version)
  const swap = SiteActions.tools(page).change_outfit.execute({do: "swap", piece: "Long sleeves", with: "Bell sleeves"});
  assert.equal(swap.ok, true);
  assert.equal(swap.kind, "styling");
  assert.equal(page.lookId, look, "a swap makes no design version");
  page.assemble({do: "undo"});
  // design: start_design's guide carries the Puzzleware note, and make_design recolours as a new version
  const {model} = await runFront([
    {tool: "website_start_design", arguments: {mode: "edit", request: "Make the mini camel and keep the sleeves zipped on."}},
    (req) => {
      const r = lastResult(req).result;
      assert.equal(r.ok, true);
      assert.ok(r.guide.notes.some((n) => n.id === "puzzleware"), "the Puzzleware note travels with the request");
      const note = r.guide.notes.find((n) => n.id === "puzzleware").text;
      assert.match(note, /website_change_outfit, never a redesign/, "wearing changes are styling");
      assert.match(note, /make_design edit/, "a colour change is a design edit");
      const mini = r.selected.pieces.find((p) => p.kind === "skirt-base");
      return {tool: "website_make_design", arguments: {mode: "edit", scope: "colour", design: JSON.stringify({note: "Camel mini; the cut is unchanged.", patches: [{index: mini.index, faces: {side1: {colour: "caramel"}}}]})}};
    },
    (req) => {
      const r = lastResult(req).result;
      assert.equal(r.ok, true, r.reason);
      return {text: "The mini is camel now: a colour change, a new version. The sleeves stay zipped on."};
    },
  ], "Make the mini camel and keep the sleeves zipped on.");
  assert.equal(model.calls.length, 3);
  assert.notEqual(page.lookId, look, "a design edit is a new version");
  assert.deepEqual(page.modules.map((m) => m.uid), ids, "the same pieces");
  const mini = page.modules.find((m) => m.kind === "skirt-base");
  assert.equal(mini.faces.side1.colour, "caramel");
  assert.equal(mini.name, "Mini", "the same piece, recoloured");
});
