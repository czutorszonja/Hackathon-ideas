// (D38) A sleeve is cut as a real sleeve: one piece with its own head, for the one armhole every top of a size has.
// Run from the repository root: node --test studio/tests/sleeve-head.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { draftOutfit } from "../js/garments/index.js";
import { StudioPage } from "../js/app.js";
import { savedModule } from "../js/assembly.js";
import { constructionOf, pieces as catalogue, tryPiece } from "../js/collective.js";
import { crownCm, edgeCm, headOf } from "../js/join-facts.js";
import { ARMHOLE } from "../js/standard.js";

const top = (fit = "fitted", style = "set") => ({ kind: "bodice", cut: { body: { fit }, shoulder: { style } }, drape: "medium", detachable: true, fit: { mode: "measure" } });
const sleeve = (profile = "bell", length = "wrist") => ({ kind: "sleeve", cut: { sleeve: { length, profile } }, drape: "medium", detachable: true, fit: { mode: "measure" } });
const wearer = (bust) => ({ height: 168, bust, waist: bust - 20, hip: bust + 8, hipDepth: 20, upperArm: Math.round(bust * 3.2) / 10 });
const gown = (shoulder, neck = "v") => [{ kind: "bodice", cut: { neck: { style: neck }, ...(shoulder ? { shoulder: { style: shoulder } } : {}) } }, { kind: "skirt-base", cut: {} }, { kind: "skirt-length", cut: { skirt: { length: "floor", silhouette: "pencil" } } }];
const bell = { kind: "sleeve", cut: { sleeve: { length: "wrist", profile: "bell" } } };
const faces = { side1: { print: "plain", colour: "oxblood" }, side2: { colour: "black" } };
const studio = () => { const p = new StudioPage(); p.startBare(); return p; };
const make = (page, pieces, keep) => page.makeDesign({ mode: "create", scope: "new", design: JSON.stringify({ name: "Gown", brief: { concept: "evening", silhouette: "column", mood: "calm" }, note: "A long gown.", lookbook: { detail: "auto", movement: "auto" }, pieces: pieces.map((p) => ({ ...p, faces })), ...(keep ? { keep } : {}) }) });
/** The top and the sleeve on the page meet at the armhole: both cut for it, the sleeve with its own head. */
function meet(page, what) {
  const top = page.derived.drafts.find((d) => d.kind === "bodice"), arm = page.derived.drafts.find((d) => d.kind === "sleeve");
  assert.ok(top && arm, `${what}: a top and sleeves`);
  assert.ok(top.shape3d.detachable && headOf(arm), `${what}: the sleeve has its own head`);
  assert.equal(top.joins[0]?.zipLengthCm, arm.joins[0].zipLengthCm, `${what}: one zip`);
}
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

test("a sleeve zips in to any designed gown: a shoulder named, not named, or asked for as sleeveless", () => {
  for (const shoulder of ["set", undefined, "none"]) {
    const once = studio(), r = make(once, [...gown(shoulder), bell]);
    assert.ok(r.ok, r.reason);
    meet(once, `${shoulder} in one go`);
    // "Design me a sleeveless gown", then "now zip on long bell sleeves": the gown is kept
    const later = studio();
    assert.ok(make(later, gown(shoulder)).ok);
    const skirt = JSON.stringify(later.modules[2].cut), s = make(later, [bell], [0, 1, 2]);
    assert.ok(s.ok, s.reason);
    meet(later, `${shoulder} then sleeves`);
    assert.equal(JSON.stringify(later.modules[2].cut), skirt, "the skirt is as it was");
    // and a pair from the marketplace
    const market = studio();
    assert.ok(make(market, gown(shoulder)).ok);
    const t = tryPiece(market, "vesper");
    assert.ok(t.ok, t.reason);
    meet(market, `${shoulder} then Vesper`);
    assert.equal(/gave it a shoulder/.test(t.message), shoulder === "none", t.message);
  }
});

test("a halter gown keeps its bare shoulders and carries sleeves on armlets; another designer's sleeveless top is not recut", () => {
  const halter = studio();
  assert.ok(make(halter, gown(undefined, "halter")).ok);
  const r = make(halter, [bell], [0, 1, 2]);
  assert.ok(r.ok, r.reason);
  assert.equal(halter.modules[0].cut.shoulder.armlets, true);
  assert.ok(!halter.derived.drafts[0].shape3d.detachable);
  const waistcoat = studio();
  waistcoat.assemble({ do: "attach", piece: "n-waistcoat" });
  const no = make(waistcoat, [bell], [0]);
  assert.equal(no.ok, false);
  assert.match(no.reason, /no sleeve zip/);
});

test("the sleeve's underarm opens with the laced sides of the top, and the tech pack says so", () => {
  for (const [profile, length] of [["bell", "wrist"], ["puff", "elbow"], ["straight", "mini"]]) for (const bust of [84, 100, 116]) {
    const [, s] = draft([top(), sleeve(profile, length)], bust), h = headOf(s), open = s.summary.underarmOpenCm;
    assert.ok(open > 1, `${profile} at ${bust}: ${open} cm open`);
    assert.equal(h.eyelets.length, 4);
    assert.ok(open < edgeCm(h, "underarm-front"), "and sewn below that");
    assert.ok(s.notes.some((n) => /stays open/.test(n) && /laced with the side/.test(n)), s.notes.join(" | "));
  }
});

test("an oversized top with a flat shoulder has a crown for its whole armhole", () => {
  const [b, s] = draft([top("oversized", "flat"), sleeve("straight")]);
  assert.ok(Math.abs(crownCm(headOf(s)) - b.summary.armholeSewnCm - ARMHOLE.crownEaseCm) < 0.3, `crown ${crownCm(headOf(s))} for ${b.summary.armholeSewnCm}`);
});

test("a listed sleeve says the zip it will really be cut with, on the top that is worn", () => {
  const vesper = "vesper";
  for (const [what, dress] of [["nothing", () => {}], ["UK 14 and a top", (p) => { p.describeBody("UK 14"); tryPiece(p, "axis"); }], ["a cap shoulder", (p) => make(p, [{ kind: "bodice", cut: { shoulder: { style: "cap" } } }])]]) {
    const p = studio(); dress(p);
    const said = constructionOf(catalogue.find((x) => x.id === vesper), p);
    assert.ok(tryPiece(p, vesper).ok);
    const cut = p.derived.drafts.find((d) => d.kind === "sleeve").joins[0].zipLengthCm;
    assert.ok(said.endsWith(`, ${cut} cm`), `${what}: "${said}", cut to ${cut} cm`);
  }
});

test("a full skirt stays full when sleeves are zipped on: with undo and redo, and in a saved copy", () => {
  const full = [gown("none")[0], { kind: "skirt-base", cut: {} }, { kind: "skirt-length", cut: { skirt: { length: "floor", silhouette: "flared" } } }];
  const p = studio(); assert.ok(make(p, full).ok);
  const hang = (page) => page.modules.filter((m) => /^skirt/.test(m.kind)).map((m) => page.hangOf(m)), was = hang(p);
  assert.ok(was.every((h) => h && h.silhouette === "flared"), JSON.stringify(was));
  assert.ok(make(p, [bell], [0, 1, 2]).ok);
  assert.deepEqual(hang(p), was, "the skirt hangs as it did");
  const kept = p.modules.find((m) => m.kind === "skirt-base");
  assert.equal(kept.look, null, "though it is no part of the new design");
  // the copy a visitor saves, or that the tab keeps, is checked piece by piece
  const copy = p.checkSavedModule(savedModule(kept));
  assert.deepEqual(p.hangOf(copy), was[0]);
  assert.equal(p.checkSavedModule({ ...savedModule(kept), cutWith: { look: "<b>", cut: { skirt: "x" } } }).cutWith, undefined, "and a broken note is dropped");
  for (const way of ["undo", "redo"]) { assert.ok(p.assemble({ do: way }).ok); assert.deepEqual(hang(p), was, way); }
  // another length: the base is cut for that one from then on
  const top = p.modules.findIndex((m) => m.kind === "bodice"), base = p.modules.findIndex((m) => m.kind === "skirt-base"), arm = p.modules.findIndex((m) => m.kind === "sleeve");
  const r = make(p, [{ kind: "skirt-length", cut: { skirt: { length: "midi", silhouette: "pencil" } } }], [top, base, arm]); assert.ok(r.ok, r.reason);
  assert.equal(p.modules.find((m) => m.kind === "skirt-base").cutWith, undefined);
});

test("the two copies of the standard are the same", async () => {
  const at = (p) => readFile(new URL(p, import.meta.url), "utf8");
  assert.equal(await at("../js/standard.js"), await at("../../standard/szugar-fit-standard.js"));
});
