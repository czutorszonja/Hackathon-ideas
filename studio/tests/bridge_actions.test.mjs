// Checks what the studio shares with other agent sites through its action bridge
// (bridge/bridge-actions.js): one read, estimate_skirt, for every site. It runs the
// studio's own drafting code on a fresh page object and reads nothing from any page.
// Run from /home/user/pattern-studio: node --test "studio/tests/bridge*.test.mjs"
// These tests use the real studio code with no document, as in the bridge's hidden frame,
// which has no studio page. They call no LLM provider.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { registerActions } from "../bridge/bridge-actions.js";
import { App, StudioPage } from "../js/app.js";
import { draftSkirt, estimateFabric, normalizeStyle } from "../js/drafting.js";
import { SiteActions } from "../site-actions.js";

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
   * The bridge shares one read with every site, with the page action's name and input,
   * listed in the manifest's agentTools, and the bridge's manifest loads this module.
   */
  static async testSharesOneReadWithEverySite() {
    const shared = await BridgeActionsTest.shared();
    assert.deepEqual([...shared.keys()], ["estimate_skirt"]);
    const estimate = shared.get("estimate_skirt");
    assert.equal(estimate.effect, "read");
    assert.equal(estimate.availability, "bridge");
    // The owner confirmed it returns only what the public studio works out from the
    // figures given, so every site may call it.
    assert.deepEqual(estimate.callerOrigins, ["*"]);
    assert.ok(estimate.description.includes("Changes nothing."));
    // A caller has no website_* tools, so the description names none.
    assert.ok(!estimate.description.includes("website_"));
    assert.deepEqual(estimate.inputSchema, BridgeActionsTest.page().get("estimate_skirt").inputSchema);
    const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
    assert.ok(manifest.actions.agentTools.includes("estimate_skirt"));
    assert.equal(manifest.actions.bridge, "./bridge/action-bridge.html");
    const bridge = JSON.parse(await readFile(new URL("../bridge/agent-manifest.json", import.meta.url), "utf8"));
    assert.equal(bridge.actions.module, "./bridge-actions.js");
  }

  /**
   * The shared estimate gives what the drafting code gives on the studio's default fit,
   * worked out by hand where the rules are simple, and the page action's answer.
   */
  static async testEstimateMatchesTheDraftingCode() {
    const estimate = (await BridgeActionsTest.shared()).get("estimate_skirt");
    const cases = [
      {waist: 72, hip: 98, hipDepth: 20.5, skirtLength: 58},
      {waist: 84, hip: 110, hipDepth: 22, skirtLength: 62, silhouette: "a-line", fabricWidthCm: 112},
      {waist: 64, hip: 90, hipDepth: 19, skirtLength: 54, silhouette: "flared", lengthCm: 75, fabricWidthCm: 140},
    ];
    for (const args of cases) {
      const result = await estimate.execute(args);
      assert.equal(result.ok, true, result.reason);
      const style = {...normalizeStyle({silhouette: args.silhouette || "straight"}), lengthCm: args.lengthCm ?? args.skirtLength, hemFlareCm: null};
      const drafted = draftSkirt({waist: args.waist, hip: args.hip, hipDepth: args.hipDepth, skirtLength: args.skirtLength}, style);
      const fabric = estimateFabric(drafted.draft, {fabricWidthCm: args.fabricWidthCm || 150, directional: false});
      assert.deepEqual(result.finished, drafted.draft.summary);
      assert.equal(result.recommendedMetres, fabric.recommendedMetres);
      assert.deepEqual(result.notes, fabric.notes);
      assert.deepEqual(result.warnings, drafted.draft.warnings);
      assert.equal(result.fabricWidthCm, args.fabricWidthCm || 150);
      // By hand: 1 cm waist ease and 3 cm hip ease on the default fit.
      assert.equal(result.finished.waistFinishedCm, args.waist + 1);
      assert.equal(result.finished.hipFinishedCm, args.hip + 3);
      assert.equal(result.finished.lengthCm, args.lengthCm ?? args.skirtLength);
      assert.deepEqual(result.fit, {waistEaseCm: 1, hipEaseCm: 3, seamAllowanceCm: 1.5, hemAllowanceCm: 4, waistband: {on: true, widthCm: 3}});
      // The page's own action gives the same answer.
      assert.deepEqual(App.page.estimateSkirt(args), result);
    }
  }

  /**
   * The estimate uses a fresh page object: what one visitor did on a page never reaches
   * a caller, and the call changes no page.
   */
  static async testEstimateReadsNoPage() {
    const estimate = (await BridgeActionsTest.shared()).get("estimate_skirt");
    const args = {waist: 70, hip: 96, hipDepth: 20, skirtLength: 56};
    const first = await estimate.execute(args);
    // A visitor's page with other measurements, a looser fit and a scan.
    assert.equal(App.page.setMeasurements({waist: 90, hip: 116, bust: 101, height: 172}).ok, true);
    assert.equal(App.page.setStyle({silhouette: "flared", hipEaseCm: 8}).ok, true);
    App.page.holdScanResult({ok: true, confidence: "good", notes: ["Scanned in a hallway"], warnings: [], measurements: {waist: 90, hip: 116, hipDepth: 21, skirtLength: 60, waistHeight: 104, hipHeight: 83}});
    const page = App.page.getState();
    const second = await estimate.execute(args);
    assert.deepEqual(second, first);
    assert.deepEqual(App.page.getState(), page);
    const text = JSON.stringify(second);
    for (const visitorValue of ["hallway", "116", "172", "101", "measurementSource", "scan"]) {
      assert.ok(!text.includes(visitorValue), `The shared estimate contains "${visitorValue}" from a visitor's page.`);
    }
    assert.ok(new StudioPage().estimateSkirt(args).ok);
  }

  /**
   * Each studio rule refuses with its reason and field, as on the page.
   */
  static async testEstimateRefusesWithTheStudiosReason() {
    const estimate = (await BridgeActionsTest.shared()).get("estimate_skirt");
    const base = {waist: 72, hip: 98, hipDepth: 20, skirtLength: 58};
    for (const [args, field, reason] of [
      [{...base, waist: 45}, "waist", /outside the range this block supports \(50–150 cm\)/],
      [{...base, hip: 175}, "hip", /outside the range this block supports \(70–170 cm\)/],
      [{...base, hip: 140}, "hip", /more than 60 cm bigger than waist/],
      [{...base, hipDepth: 12}, "hipDepth", /outside the range this block supports \(14–30 cm\)/],
      [{...base, hipDepth: 28, skirtLength: 32}, "skirtLength", /at least 8 cm longer than the waist-to-hip depth/],
      [{...base, lengthCm: 121}, "lengthCm", /Skirt length of 121 cm is outside/],
      [{...base, lengthCm: 27}, "lengthCm", /outside the range|at least 8 cm longer/],
      [{...base, fabricWidthCm: 65}, "fabricWidthCm", /Fabric width of 65 cm is outside/],
      [{...base, silhouette: "pencil"}, "silhouette", /Silhouette must be one of: straight, a-line, flared/],
      [{...base, colour: "navy"}, "colour", /is not something this estimate uses/],
      [{...base, waist: "wide"}, "waist", /Waist needs a number in centimetres/],
    ]) {
      const result = await estimate.execute(args);
      assert.equal(result.ok, false, JSON.stringify(args));
      assert.equal(result.field, field, JSON.stringify(args));
      assert.match(result.reason, reason);
    }
    // Each limit is accepted.
    assert.equal((await estimate.execute({waist: 50, hip: 70, hipDepth: 14, skirtLength: 30, fabricWidthCm: 70})).ok, true);
    assert.equal((await estimate.execute({waist: 150, hip: 170, hipDepth: 30, skirtLength: 120, lengthCm: 120, fabricWidthCm: 300})).ok, true);
  }
}

test("the bridge shares one read, estimate_skirt, with every site", BridgeActionsTest.testSharesOneReadWithEverySite);
test("estimate_skirt matches the drafting code and the page's own action", BridgeActionsTest.testEstimateMatchesTheDraftingCode);
test("estimate_skirt reads no page and changes none", BridgeActionsTest.testEstimateReadsNoPage);
test("estimate_skirt refuses with the studio's reason", BridgeActionsTest.testEstimateRefusesWithTheStudiosReason);
