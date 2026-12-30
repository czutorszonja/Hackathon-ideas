// (D38) A sleeve is cut as a real sleeve: one piece with its own head, for the one armhole every top of a size has.
// Run from the repository root: node --test studio/tests/sleeve-head.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { draftOutfit } from "../js/garments/index.js";
import { crownCm, headOf } from "../js/join-facts.js";
import { ARMHOLE } from "../js/standard.js";

const top = (fit = "fitted", style = "set") => ({ kind: "bodice", cut: { body: { fit }, shoulder: { style } }, drape: "medium", detachable: true, fit: { mode: "measure" } });
const sleeve = (profile = "bell", length = "wrist") => ({ kind: "sleeve", cut: { sleeve: { length, profile } }, drape: "medium", detachable: true, fit: { mode: "measure" } });
const wearer = (bust) => ({ height: 168, bust, waist: bust - 20, hip: bust + 8, hipDepth: 20, upperArm: Math.round(bust * 3.2) / 10 });
const draft = (pieces, bust = 88) => { const r = draftOutfit(pieces, { measurements: wearer(bust), fabric: false }); assert.ok(r.ok, r.reason); return r.drafts; };

test("a long sleeve is one piece: a crown, two underarm edges and a hem, and no seam round the upper arm", () => {
  for (const profile of ["straight", "bell"]) {
    const [, s] = draft([top(), sleeve(profile)]);
    const body = s.pieces.filter((p) => /sleeve/.test(p.id));
    assert.deepEqual(body.map((p) => p.id), ["sleeve"], profile);
    const e = body[0].edges;
    for (const name of ["crown-back-lower", "crown-back-upper", "crown-front-upper", "crown-front-lower", "underarm-front", "hem", "underarm-back"]) assert.ok(name in e, `${profile} ${name}`);
    // the crown rises over the shoulder: its top lies well above the underarm points
    const ys = body[0].outline.map((p) => p[1]);
    assert.ok(Math.max(...ys) - Math.min(...ys) > 55, `${profile}: a long piece`);
    assert.equal(headOf(s), body[0]);
  }
});

test("the crown is the armhole and its ease, on every wearer", () => {
  for (const bust of [80, 88, 96, 106, 116]) {
    const [b, s] = draft([top(), sleeve()], bust);
    const hole = b.summary.armholeSewnCm, crown = crownCm(headOf(s));
    assert.ok(Math.abs(crown - hole - ARMHOLE.crownEaseCm) < 0.15, `bust ${bust}: crown ${crown} for an armhole of ${hole}`);
    assert.equal(hole * 2, Math.round(hole * 2), `bust ${bust}: the armhole is a half centimetre (${hole})`);
  }
});

test("one wearer's tops share one armhole, so a sleeve goes from one to another; an oversized top keeps its own", () => {
  for (const bust of [84, 96, 110]) {
    const holes = [["bodycon", "set"], ["fitted", "set"], ["fitted", "flat"], ["relaxed", "set"], ["relaxed", "flat"]].map(([f, st]) => draft([top(f, st)], bust)[0].summary.armholeSewnCm);
    assert.equal(new Set(holes).size, 1, `bust ${bust}: ${holes}`);
    assert.ok(draft([top("oversized")], bust)[0].summary.armholeSewnCm > holes[0] + 2, `bust ${bust}: oversized`);
  }
});

test("a sleeve bought on its own has the same head as one drafted with its top", () => {
  const [, both] = draft([top(), sleeve()]), [alone] = draft([sleeve()]);
  assert.ok(headOf(alone), "it has a head");
  assert.ok(Math.abs(crownCm(headOf(alone)) - crownCm(headOf(both))) < 0.05);
});

test("a gathered puff is a sleeve head and the gathered sleeve under it", () => {
  const [, s] = draft([top(), sleeve("puff", "elbow")]);
  const ids = s.pieces.map((p) => p.id);
  if (ids.some((id) => /^sleeve-head/.test(id))) assert.ok(ids.includes("sleeve"), ids.join()); else assert.equal(ids.filter((id) => id === "sleeve").length, 1, ids.join());
  assert.ok(Math.abs(crownCm(headOf(s)) - draft([top()])[0].summary.armholeSewnCm - ARMHOLE.crownEaseCm) < 0.15);
});

test("the two copies of the standard are the same", async () => {
  const at = (p) => readFile(new URL(p, import.meta.url), "utf8");
  assert.equal(await at("../js/standard.js"), await at("../../standard/szugar-fit-standard.js"));
});
