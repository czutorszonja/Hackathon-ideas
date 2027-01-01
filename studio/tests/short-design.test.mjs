// The short design form: offered only after refused tries, and drawn like any other design.
import test from "node:test";
import assert from "node:assert/strict";
import { StudioPage } from "../js/app.js";
import { DESIGN_KINDS, DESIGN_EXAMPLE } from "../js/design-spec.js";
import { SHORT_AFTER, wholeDesign } from "../js/short-design.js";

const SHORT = { pieces: [{ kind: "trouser-leg", shape: "straight", length: "ankle", colour: "white" }] };
const create = (page, design) => page.makeDesign({ mode: "create", scope: "new", design: typeof design === "string" ? design : JSON.stringify(design) });
const offered = async (request = "white jeans") => {
  const page = new StudioPage();
  await page.startDesign({ mode: "create", request });
  for (let i = 0; i < SHORT_AFTER; i++) create(page, "white jeans");
  return page;
};

test("the short form is offered after the refused tries, not before, and a new request starts again", async () => {
  const page = new StudioPage();
  await page.startDesign({ mode: "create", request: "white jeans" });
  for (let i = 1; i <= SHORT_AFTER; i++) {
    const r = create(page, i === 1 ? SHORT : "white jeans"); // too early: the whole form is still asked for
    assert.equal(r.ok, false);
    assert.equal(/short form/.test(r.reason), i >= SHORT_AFTER, `try ${i}`);
  }
  await page.startDesign({ mode: "create", request: "a black top" });
  assert.doesNotMatch(create(page, "a black top").reason, /short form/);
});

test("a short design is drawn in the colour asked for, and says it is simple", async () => {
  const page = await offered(), r = create(page, SHORT);
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(page.modules.map((m) => m.kind), ["shorts-base", "trouser-leg"]);
  const leg = page.modules[1];
  assert.equal(leg.cut.leg.silhouette, "straight");
  assert.equal(leg.faces.side1.colour, "white");
  assert.ok(leg.faces.side1.fabric);
  assert.ok(r.warnings.some((w) => /short form/.test(w)));
  // the next design is asked for in the whole form again
  assert.doesNotMatch(create(page, "x").reason, /short form/);
});

test("words the page does not know fall back to the defaults; a missing colour comes from the request", async () => {
  const page = await offered("something green"), r = create(page, { pieces: [{ kind: "bodice", shape: "turtle" }] });
  assert.equal(r.ok, true, r.reason);
  assert.ok(r.warnings.some((w) => /"turtle" is not one of its words/.test(w)));
  assert.doesNotMatch(JSON.stringify(page.modules[0].faces.side1), /pearl/);
  const wrong = create(await offered(), { pieces: [{ kind: "jeans", colour: "white" }] });
  assert.match(wrong.reason, /kind must be one of: bodice.*short form/);
});

test("every kind is accepted in the short form, and the whole form still works after the offer", async () => {
  for (const kind of DESIGN_KINDS) {
    const r = create(await offered(), { pieces: [{ kind, colour: "black" }] });
    assert.ok(r.ok || kind === "sleeve", `${kind}: ${r.reason}`);
  }
  assert.equal(create(await offered(), DESIGN_EXAMPLE).ok, true);
  assert.ok(JSON.parse(wholeDesign(JSON.stringify(SHORT), { request: "x".repeat(600), note: "n" }).design).brief.concept.length <= 140);
});
