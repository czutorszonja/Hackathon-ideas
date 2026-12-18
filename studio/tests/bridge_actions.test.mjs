// Checks what the studio shares with other agent sites through its action bridge
// (bridge/bridge-actions.js): one read, estimate_outfit, for the partner sites. It runs the
// studio's own drafting code on a fresh page object and reads nothing from any page.
// Run from the repository root: node --test "studio/tests/bridge*.test.mjs"
// These tests use the real studio code with no document, as in the bridge's hidden frame,
// which has no studio page. They call no LLM provider.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { registerActions } from "../bridge/bridge-actions.js";
import { App, StudioPage } from "../js/app.js";
import { draftModule } from "../js/garments/index.js";
import { joinCircumference } from "../js/standard.js";
import { SiteActions } from "../site-actions.js";

const BODY = {bust: 92, waist: 72, hip: 98, hipDepth: 20.5, height: 165};

/**
 * Checks the bridge's action against the page's own and the drafting code.
 */
class BridgeActionsTest {
  /**
   * List the bridge's actions by name.
   *
   * :return: A map of name to definition.
   */
  static async shared() {
    const definitions = [];
    await registerActions({register: definitions.push.bind(definitions)});
    return new Map(definitions.map((definition) => [definition.name, definition]));
  }

  /**
   * List the page's actions by name.
   *
   * :return: A map of name to definition.
   */
  static page() {
    const definitions = [];
    SiteActions.registerActions({register: definitions.push.bind(definitions)});
    return new Map(definitions.map((definition) => [definition.name, definition]));
  }

  /**
   * The bridge shares one read with the partner sites, with the studio's shared estimate schema,
   * listed in the manifest's agentTools, and the bridge's manifest loads this module. The page
   * itself no longer registers estimate_outfit (it would not fit the request budget), so only
   * the bridge does.
   */
  static async testSharesOneReadWithEverySite() {
    const shared = await BridgeActionsTest.shared();
    assert.deepEqual([...shared.keys()], ["estimate_outfit"]);
    const estimate = shared.get("estimate_outfit");
    assert.equal(estimate.effect, "read");
    assert.equal(estimate.availability, "bridge");
    // The owner confirmed it returns only what the public page works out for anyone.
    // the partner site in allowed_peers (The Remnant Room, the one partner since 13 Dec 2026), never
    // every site: the calling visitor's measurements go into it
    assert.deepEqual(estimate.callerOrigins, ["http://localhost:8081"]);
    assert.ok(estimate.description.includes("Changes nothing"));
    assert.deepEqual(estimate.inputSchema, SiteActions.estimateSchema());
    assert.ok(!BridgeActionsTest.page().has("estimate_outfit"), "The page registers estimate_outfit again; only the bridge should.");
    // the definition kept for the bridge has the same name and input
    assert.equal(SiteActions.estimateOutfitAction().name, "estimate_outfit");
    assert.deepEqual(SiteActions.estimateOutfitAction().inputSchema, estimate.inputSchema);
    const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
    assert.ok(manifest.actions.agentTools.includes("estimate_outfit"));
    const bridge = JSON.parse(await readFile(new URL("../bridge/agent-manifest.json", import.meta.url), "utf8"));
    assert.equal(bridge.actions.module, "./bridge-actions.js");
    assert.equal(bridge.networks[0].name, "szugar_studio");
  }

  /**
   * The estimate gives the drafting code's own sizes and the Fit Standard's joins, for a
   * band outfit and a made-to-measure one.
   */
  static async testEstimateMatchesTheDraftingCode() {
    const estimate = (await BridgeActionsTest.shared()).get("estimate_outfit");
    const modules = [{kind: "bodice", options: {neckline: "v"}}, {kind: "sleeve", options: {shape: "puff", length: "elbow"}}, {kind: "skirt-base"}, {kind: "skirt-length", options: {length: "maxi"}}];
    const result = await estimate.execute({measurements: BODY, modules, fabricWidthCm: 140});
    assert.equal(result.ok, true);
    assert.deepEqual(result.modules.map((m) => m.band), ["B", "B", "B", "B"]);
    for (let i = 0; i < modules.length; i++) {
      const own = draftModule(modules[i].kind, {measurements: BODY, fit: {mode: "band", band: "B"}, options: modules[i].options});
      assert.deepEqual(result.modules[i].finished, JSON.parse(JSON.stringify(own.draft.summary)));
    }
    assert.equal(result.modules[1].joins[0].circumferenceCm, joinCircumference("sleeve", "B"));
    assert.equal(result.modules[3].joins[0].circumferenceCm, joinCircumference("skirt-length", "B"));
    assert.ok(result.joinChecks.every((j) => j.ok));
    assert.equal(result.fabric.widthCm, 140);
    assert.ok(result.fabric.side1Metres > 0 && result.fabric.side2Metres > 0);
    assert.equal(result.fabric.totalMetres, Math.round((result.fabric.side1Metres + result.fabric.side2Metres) * 10) / 10);
    // The page's own estimate gives the same answer.
    assert.deepEqual(await SiteActions.estimateOutfitAction().execute({measurements: BODY, modules, fabricWidthCm: 140}), result);
    assert.deepEqual(App.page.estimateOutfit({measurements: BODY, modules, fabricWidthCm: 140}), result);
    // Made to measure: drafted at the waist + 5 cm, joins of the band the standard gives.
    const mtm = await estimate.execute({measurements: BODY, modules: [{kind: "shorts-base"}, {kind: "trouser-leg"}], fit: {mode: "measure"}});
    assert.equal(mtm.ok, true);
    assert.equal(mtm.modules[0].fitMode, "measure");
    assert.equal(mtm.modules[0].joins[0].circumferenceCm, mtm.modules[1].joins[0].circumferenceCm);
    assert.ok(mtm.joinChecks[0].ok);
    // A sleeve with no bodice is reported as missing, plainly.
    const lone = await estimate.execute({measurements: BODY, modules: [{kind: "sleeve"}]});
    assert.deepEqual(lone.missing, ["Sleeves need a bodice to zip onto."]);
  }

  /**
   * The estimate reads nothing from the visitor's page and changes nothing on it.
   */
  static async testEstimateReadsNoPage() {
    const estimate = (await BridgeActionsTest.shared()).get("estimate_outfit");
    const args = {measurements: BODY, modules: [{kind: "bodice"}]};
    const first = await estimate.execute(args);
    // Change the page a lot: other measurements, a band, another outfit and a scan.
    assert.equal(App.page.setMeasurements({bust: 120, waist: 100, hip: 125}).ok, true);
    assert.equal(App.page.setFitMode({mode: "band", band: "F"}).ok, true);
    assert.equal(App.page.usePreset("wide-legs").ok, true);
    App.page.holdScanResult({ok: true, confidence: "good", notes: ["Scanned in a hallway"], warnings: [], measurements: {bust: 120, waist: 100, hip: 125, hipDepth: 21, height: 170, waistHeight: 104, hipHeight: 83}});
    const before = App.page.getState();
    const again = await estimate.execute(args);
    assert.deepEqual(again, first);
    assert.deepEqual(App.page.getState(), before);
    assert.ok(!JSON.stringify(again).includes("hallway"));
    assert.deepEqual(new StudioPage().estimateOutfit(args), first);
  }

  /**
   * Bad figures come back with the studio's own reason and field, never a throw.
   */
  static async testEstimateRefusesWithTheStudiosReason() {
    const estimate = (await BridgeActionsTest.shared()).get("estimate_outfit");
    const cases = [
      [{measurements: {...BODY, bust: 20}, modules: [{kind: "bodice"}]}, "bust", /between 60 and 180/],
      [{measurements: {...BODY, hip: 60, waist: 90}, modules: [{kind: "bodice"}]}, "hip", /between 65 and 180|much smaller than waist/],
      [{measurements: {bust: 92, waist: 72, hip: 98, hipDepth: 20.5}, modules: [{kind: "bodice"}]}, "height", /Height is needed/],
      [{measurements: BODY, modules: []}, "modules", /at least one module/],
      [{measurements: BODY, modules: [{kind: "hat"}]}, "modules[0].kind", /Kind must be one of/],
      [{measurements: BODY, modules: [{kind: "bodice", options: {neckline: "sweetheart"}}]}, "modules[0].options.neckline", /neckline must be one of/],
      [{measurements: BODY, modules: [{kind: "bodice"}], fit: {mode: "band", band: "Z"}}, "band", /from A to F/],
      [{measurements: BODY, modules: [{kind: "bodice"}], fabricWidthCm: 20}, "fabricWidthCm", /between 70 and 300/],
      [{measurements: BODY, modules: [{kind: "bodice"}], colour: "red"}, "colour", /not something this estimate uses/],
      [null, "input", /Give measurements and modules/],
    ];
    for (const [args, field, reason] of cases) {
      const result = await estimate.execute(args);
      assert.equal(result.ok, false, JSON.stringify(args));
      assert.equal(result.field, field, JSON.stringify(args));
      assert.match(result.reason, reason);
    }
    // The edges of the ranges work.
    assert.equal((await estimate.execute({measurements: {bust: 76, waist: 58, hip: 84, hipDepth: 18, height: 150}, modules: [{kind: "skirt-base"}], fabricWidthCm: 70})).ok, true);
    assert.equal((await estimate.execute({measurements: {bust: 136, waist: 118, hip: 144, hipDepth: 24, height: 180}, modules: [{kind: "bodice"}, {kind: "sleeve"}], fabricWidthCm: 300})).ok, true);
  }
}

test("the bridge shares one read, estimate_outfit, with every site", BridgeActionsTest.testSharesOneReadWithEverySite);
test("estimate_outfit matches the drafting code and the page's own action", BridgeActionsTest.testEstimateMatchesTheDraftingCode);
test("estimate_outfit reads no page and changes none", BridgeActionsTest.testEstimateReadsNoPage);
test("estimate_outfit refuses with the studio's reason", BridgeActionsTest.testEstimateRefusesWithTheStudiosReason);
