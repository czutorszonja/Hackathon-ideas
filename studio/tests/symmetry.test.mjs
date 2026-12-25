// Symmetry at this stage of SZUGAR (docs/brand.md §15, principle 1): left and right mirror each other in
// every design the studio shows, generates or recommends. The makers' own records stay as written; the
// catalogue levels them non-destructively (collective-data LEVELLED), and validateDesign levels every new
// or edited piece (design-spec symmetricCut), while saved looks keep their cuts.
import test from "node:test";
import assert from "node:assert/strict";
import * as D from "../js/design-spec.js";
import { pieces, LEVELLED, EXCLUDED, entries } from "../js/collective-data.js";
import { editions } from "../js/editions.js";
import { StudioPage } from "../js/app.js";
import { tryPiece, lookup } from "../js/collective.js";

const oneSided = (kind, cut) => D.symmetricCut(kind, cut).levelled;
const design = (pieces, extra = {}) => JSON.stringify({ name: "Check", note: "Symmetry check.", brief: { concept: "c", silhouette: "s" }, pieces, ...extra });
const faces = { side1: { colour: "black" }, side2: { colour: "pearl" } };
// the makers' records as written: the collective's first plates (rows) and the editions (objects)
const source = new Map([...entries.map(([id, name, maker, price, parts, fabric]) => [id, { id, maker, price, parts, fabric }]), ...editions.map((e) => [e.id, e])]);

test("symmetricCut levels every one-sided field and leaves balanced shaping alone", () => {
  // one bare shoulder → strapless (both bare); a diagonal hem → level; a lower neck on one side → even
  let r = D.symmetricCut("bodice", { asym: { side: "left", strapless: true, hemCm: 6, neckDropCm: 4 }, neck: { style: "boat" } });
  assert.equal(r.cut.neck.style, "strapless");
  assert.equal(r.cut.asym, undefined);
  assert.deepEqual(r.groups.sort(), ["diagonal", "neckdrop", "shoulder"]);
  // a high-low hem → level; an off-centre point → centre front; a deep curved tail → a shirt-tail curve
  assert.equal(D.symmetricCut("skirt-length", { hem: { shape: "high-low", backCm: 20 } }).cut.hem.shape, "level");
  assert.equal(D.symmetricCut("skirt-length", { hem: { shape: "point", dropCm: 17, pointDeg: 35 } }).cut.hem.pointDeg, 0);
  assert.equal(D.symmetricCut("bodice", { hem: { shape: "curve", backCm: 45 } }).cut.hem.backCm, D.CURVE_TAIL_CM);
  // one sleeve → both; a wrap → a centre closure; a slit over one leg → a mirrored pair, a front one → centre front
  assert.equal(D.symmetricCut("sleeve", { sleeve: { sides: "left" } }).cut.sleeve.sides, "both");
  assert.equal(D.symmetricCut("bodice", { body: { closure: "wrap" } }).cut.body.closure, "cf-zip");
  assert.deepEqual(D.symmetricCut("skirt-length", { slits: [{ at: "left", heightCm: 30 }] }).cut.slits.map((s) => s.at).sort(), ["left", "right"]);
  assert.deepEqual(D.symmetricCut("skirt-length", { slits: [{ at: "left-front", heightCm: 50 }] }).cut.slits, [{ at: "cf", heightCm: 50 }]);
  // volume, gathers, pleats, a centred point, a pair of slits at one height, a shirt-tail curve: untouched
  for (const [kind, cut] of [["skirt-length", { skirt: { silhouette: "tiered", length: "midi" }, shape: { folds: "gathered", extraCm: 6 } }], ["skirt-length", { hem: { shape: "point", dropCm: 12, pointDeg: 0 } }],
    ["skirt-length", { slits: [{ at: "left", heightCm: 20 }, { at: "right", heightCm: 20 }] }], ["bodice", { hem: { shape: "curve", backCm: D.CURVE_TAIL_CM } }], ["sleeve", { sleeve: { profile: "puff", sides: "both" } }]]) {
    assert.deepEqual(oneSided(kind, cut), [], JSON.stringify(cut));
  }
  // opts.keep: a group an edit did not introduce stays
  assert.equal(D.symmetricCut("skirt-length", { hem: { shape: "high-low", backCm: 20 } }, { keep: ["hem"] }).cut.hem.shape, "high-low");
});

test("the catalogue is level: every one-sided maker's record is adapted in LEVELLED, its source untouched", () => {
  const raw = [...source.values()].filter((e) => e.parts.some((p) => oneSided(p.kind, p.cut).length));
  assert.ok(raw.length >= 5, "the makers' own records keep their one-sided cuts (nothing is rewritten at its source)");
  for (const e of raw) assert.ok(LEVELLED[e.id] || EXCLUDED.includes(e.id), `${e.id} needs an entry in LEVELLED or EXCLUDED`);
  for (const p of pieces) for (const part of p.parts) assert.deepEqual(oneSided(part.kind, part.cut), [], `${p.id}: ${JSON.stringify(part.cut)}`);
  // each adapted design says so, keeps its maker and price, and still drafts into a full pattern
  const page = new StudioPage();
  assert.ok(page.loadSample("capsule", { fitting: true }).ok);
  for (const id of Object.keys(LEVELLED)) {
    const item = lookup(id), was = source.get(id);
    assert.ok(item && was, id);
    assert.match(item.levelled, /^Levelled for SZUGAR’s symmetric stage|^Levelled for SZUGAR's symmetric stage/);
    assert.equal(item.maker, was.maker);
    assert.equal(item.price, was.price);
    assert.equal(item.fabric, was.fabric, "the maker's own cloth is the presentation");
    const r = tryPiece(page, id);
    assert.equal(r.ok, true, `${id}: ${r.reason}`);
    assert.ok(page.derived.drafts.every((d) => d.patternStatus === "drafted"), `${id} drafts into a pattern`);
  }
  assert.equal(lookup("opera").parts[1].cut.slits[0].at, "cf");
  assert.deepEqual({ ...lookup("sirocco").parts[1].cut.hem }, { shape: "high-low", backCm: 13 }, "longer at the back, the same on both sides");
  assert.equal(lookup("wake").parts[1].cut.hem.shape, "level");
});

test("a new design is levelled by validateDesign and says so; a saved look keeps its cut", () => {
  const pieces = [{ kind: "bodice", cut: { neck: { style: "boat" }, asym: { side: "right", strapless: true, hemCm: 8 }, hem: { shape: "high-low", backCm: 20 } }, faces, drape: "medium", reversible: true }];
  const v = D.validateDesign("create", "new", design(pieces), {});
  assert.equal(v.ok, true, v.reason);
  const cut = v.look.pieces[0].cut;
  assert.equal(cut.asym, undefined);
  assert.equal(cut.neck.style, "strapless");
  assert.equal(cut.hem.shape, "level");
  assert.ok(v.warnings.some((w) => /^levelled: /.test(w) && w.includes(D.SYMMETRY_RULE)), v.warnings.join(" | "));
  // the same look opened from a save (level false) is left as it was made
  const kept = D.validateDesign("create", "new", design(pieces), { level: false });
  assert.equal(kept.ok, true, kept.reason);
  assert.equal(kept.look.pieces[0].cut.asym.side, "right");
  assert.equal(kept.look.pieces[0].cut.hem.shape, "high-low");
  assert.ok(!kept.warnings.some((w) => /^levelled: /.test(w)));
  // deliberate asymmetry stays a creative option: asked for by name, the design keeps its cut, without a warning
  const asked = D.validateDesign("create", "new", design(pieces, { asymmetric: true }), {});
  assert.equal(asked.ok, true, asked.reason);
  assert.equal(asked.look.pieces[0].cut.asym.side, "right");
  assert.equal(asked.look.pieces[0].cut.hem.shape, "high-low");
  assert.ok(!asked.warnings.some((w) => /^levelled: |not a design field/.test(w)), asked.warnings.join(" | "));
  // the guidance the design agent reads carries the rule and the opt-in, and no longer teaches one-shoulder cuts
  assert.match(D.VOCAB_TEXT, /Symmetric by default: .*design\.asymmetric true keeps a one-sided cut asked for by name/);
  assert.doesNotMatch(D.VOCAB_TEXT, /one shoulder=asym\.side/);
  assert.match(D.JOIN_RULES_TEXT, /levelled unless design\.asymmetric is true/);
  assert.match(D.SYMMETRY_RULE, /symmetric by default/);
});
