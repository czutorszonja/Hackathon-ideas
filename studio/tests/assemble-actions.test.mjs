// The assistant's wearing changes (BUILD 3B, §1 #9, #12-#14, #22): website_change_outfit's attach,
// remove, swap, reverse, undo, save and open call page.assemble, the one rule path the Pieces buttons
// use, so the agent path and the UI path leave identical page state; each verb takes only its own
// fields; the schemas stay flat and strict; set_preview has no whole-outfit face; "Swap for the deeper
// wrap" is styling while "Deepen the folds" is a design edit that mentions the deeper wrap.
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
const { LODE_SHELF, NOTES } = await import("../js/hero.js");
const C = await import("../js/copy.js");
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

/** Two pages with the identical prepared example (the second restored from the first's snapshot). */
function twins() {
  const ui = newPage();
  assert.equal(ui.loadSample("hero").ok, true);
  const agent = newPage();
  assert.equal(agent.restore(JSON.parse(JSON.stringify(ui.snapshot()))).ok, true);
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
    [{do: "attach", piece: "Lode wrap"}],
    [{do: "reverse", piece: "Lode wrap"}],
    [{do: "swap", piece: "Lode wrap", with: "Lode wrap, deep"}],
    [{do: "remove", piece: "Lode wrap, deep"}],
    [{do: "attach", piece: "Lode wrap, deep"}],
    [{do: "undo"}],
    [{do: "attach", piece: "Lode wrap"}],
    [{do: "save", name: "Night"}],
    [{do: "remove", piece: "Lode mini base"}],
    [{do: "open", name: "night"}],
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
});

test("refusals through change_outfit are page.assemble's own words and codes, and change nothing", () => {
  const {ui, agent} = twins();
  const change = SiteActions.tools(agent).change_outfit;
  const cases = [
    [{do: "attach", piece: "Lode wrap, right hip"}, "side", LODE_SHELF[2].reason],
    [{do: "reverse", piece: "Lode bodice"}, "one-face", NOTES.oneFace],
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
  assert.equal(change.execute({do: "attach", piece: "Lode wrap"}).ok, true);
  const occ = change.execute({do: "attach", piece: "Lode wrap, deep"});
  assert.equal(occ.code, "occupied");
  assert.equal(occ.reason, C.REFUSE.occupied("wrap-extension"));
  assert.ok(CODES.includes("occupied") && CODES.includes("side"));
  // a wrap with no skirt base under it
  change.execute({do: "remove", piece: "Lode mini base"});
  const slot = change.execute({do: "attach", piece: "Lode wrap"});
  assert.equal(slot.code, "slot");
  assert.equal(slot.reason, C.REFUSE.slot("wrap-extension"));
});

test("each verb takes only its own fields (with is read without shadowing the reserved word)", () => {
  const page = newPage();
  page.loadSample("hero");
  const change = SiteActions.tools(page).change_outfit;
  const before = comparable(page);
  for (const [args, field, re] of [
    [{do: "attach", piece: "Lode wrap", with: "Lode wrap, deep"}, "with", /"with" does not go with do: attach/],
    [{do: "swap", piece: "Lode wrap", name: "x"}, "name", /"name" does not go with do: swap/],
    [{do: "undo", piece: "Lode wrap"}, "piece", /"piece" does not go with do: undo/],
    [{do: "save", piece: "Lode wrap"}, "piece", /"piece" does not go with do: save/],
    [{do: "open", index: 1}, "index", /"index" does not go with do: open/],
    [{do: "reverse", piece: "Lode wrap", index: 2}, "index", /piece or index, not both/],
    [{do: "attach", kind: "sleeve"}, "kind", /"kind" does not go with do: attach/],
    [{do: "update", piece: "Lode wrap"}, "piece", /"piece" does not go with do: update/],
    [{do: "dance"}, "do", /do must be one of: add, update, preset, attach, remove, swap, reverse, undo, save, open/],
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
  assert.deepEqual(co.do.enum, ["add", "update", "preset", "attach", "remove", "swap", "reverse", "undo", "save", "open"]);
  for (const k of ["piece", "with", "name"]) assert.deepEqual(co[k], {type: "string"});
  assert.ok(!("id" in co), "open takes name only");
  const sp = tools.set_preview.inputSchema.properties;
  assert.ok(!("face" in sp) && !("display" in sp));
  assert.deepEqual(sp.shot, {type: "string", enum: ["front", "three", "side", "back", "closeup"]});
  assert.deepEqual(sp.material, {type: "string", enum: ["finished", "matte"]});
  // set_cloth has no finish: a finish is set only through make_design
  assert.ok(!JSON.stringify(tools.set_cloth.inputSchema).includes("finish"));
});

test("set_preview's shot goes to the page; material reaches the stage the toolbar drives", () => {
  const page = newPage();
  page.loadSample("hero");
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

test("through the live agent path: attach, reverse, remove, undo and save as the model calls them", async () => {
  const page = newPage();
  page.loadSample("hero");
  App.page = page;
  const calls = [
    {do: "attach", piece: "Lode wrap"},
    {do: "reverse", piece: "Lode wrap"},
    {do: "remove", piece: "Lode wrap"},
    {do: "undo"},
    {do: "save", name: "Night"},
  ];
  const steps = calls.map((args, i) => (req) => {
    if (i > 0) assert.equal(lastResult(req).result.ok, true, JSON.stringify(lastResult(req).result));
    return {tool: "website_change_outfit", arguments: args};
  });
  steps.push((req) => {
    const r = lastResult(req).result;
    assert.equal(r.ok, true);
    return {text: "Saved as Night."};
  });
  const {model, result, prompt} = await runFront(steps, "Put the wrap on, reverse it, take it off, undo that, and save this as Night.");
  assert.match(result.text, /Night/);
  assert.match(prompt, /Wearing changes \(attach, remove, swap, reverse, undo, save\): change_outfit, never a redesign\./);
  const results = model.toolResults(calls.length).map((x) => x.result);
  assert.deepEqual(results.map((r) => r.message), [NOTES.afterAttachSimplified, NOTES.firstReverse, NOTES.remove, "Undone: the remove.", NOTES.save]);
  assert.deepEqual(page.piecesInLook().map((p) => `${p.name}: ${p.faceOutName}`), ["Lode bodice: Silver face", "Lode mini base: Silver face", "Lode wrap: Graphite face"]);
  assert.deepEqual(page.savedLooks().map((x) => x.name), ["Night"]);
});

test("Swap for the deeper wrap is styling; Deepen the folds is a design edit that names the deeper wrap", async () => {
  const page = newPage();
  page.loadSample("hero");
  App.page = page;
  page.assemble({do: "attach", piece: "Lode wrap"});
  const look = page.lookId;
  // styling: the swap keeps the look's cut (no new version)
  const swap = SiteActions.tools(page).change_outfit.execute({do: "swap", piece: "Lode wrap", with: "Lode wrap, deep"});
  assert.equal(swap.ok, true);
  assert.equal(swap.kind, "styling");
  assert.equal(page.lookId, look, "a swap makes no design version");
  page.assemble({do: "undo"});
  // design: start_design's guide says so, and make_design recuts the wrap as a new version
  const {model} = await runFront([
    {tool: "website_start_design", arguments: {mode: "edit", request: "Deepen the folds."}},
    (req) => {
      const r = lastResult(req).result;
      assert.equal(r.ok, true);
      assert.match(r.guide.method, /deepening the folds \(gather\.fullness deep on this wrap; mention the deeper wrap under Can attach\) are design edits/);
      assert.ok(r.guide.notes.some((n) => n.id === "puzzleware"), "the Puzzleware note travels with the request");
      const note = r.guide.notes.find((n) => n.id === "puzzleware").text;
      assert.match(note, /"deepen the folds" = gather\.fullness deep on this wrap/);
      assert.match(note, /"Swap for the deeper wrap" = swap/);
      const wrap = r.selected.pieces.find((p) => p.kind === "wrap-extension");
      return {tool: "website_make_design", arguments: {mode: "edit", scope: "proportion", design: JSON.stringify({note: "Deeper folds; the deeper wrap also waits under Can attach.", patches: [{index: wrap.index, cut: {gather: {fullness: "deep"}}}]})}};
    },
    (req) => {
      const r = lastResult(req).result;
      assert.equal(r.ok, true, r.reason);
      return {text: "Deepened the folds: the wrap is recut. The deeper wrap is also under Can attach."};
    },
  ], "Deepen the folds.");
  assert.equal(model.calls.length, 3);
  assert.notEqual(page.lookId, look, "a design edit is a new version");
  const wrap = page.modules.find((m) => m.kind === "wrap-extension");
  assert.equal(wrap.cut.gather.fullness, "deep");
  assert.equal(wrap.name, "Lode wrap", "the same piece, recut");
});
