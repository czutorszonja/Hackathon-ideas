// The shopping list on the Create page (#kit-list, app.js kitFor) and the tech pack's bill of materials are two wordings of
// one list (join-facts.js fasteningsIn). Both are read back here as a shopper would read them, and held against each other
// and against the drafted pieces, for every marketplace piece and for outfits, sizes and cuts that need more.
import { test } from "node:test";
import assert from "node:assert/strict";
import { StudioPage } from "../js/app.js";
import { pieces, tryPiece } from "../js/collective.js";
import { fasteningsOf, partsList } from "../js/tech-pack.js";

const wear = (ids, size = null) => {
  const p = new StudioPage({ savedStores: [] }); p.startBare();
  if (size) { const r = p.setMeasurements(size), f = p.setFitMode({ mode: "measure" }); assert.ok(r.ok && f.ok, r.reason || f.reason); }
  for (const id of ids) { const r = tryPiece(p, id); assert.ok(r.ok, `${id}: ${r.reason || ""}`); }
  return p;
};
const faces = { side1: { print: "plain", colour: "lilac" }, side2: { colour: "ice" } };
const design = (list, size = null) => {
  const p = new StudioPage({ savedStores: [] });
  if (size) { const r = p.setMeasurements(size), f = p.setFitMode({ mode: "measure" }); assert.ok(r.ok && f.ok, r.reason || f.reason); }
  const r = p.makeDesign({ mode: "create", scope: "new", design: JSON.stringify({ name: "Test", brief: { concept: "", silhouette: "" }, note: "A test.", asymmetric: true, pieces: list.map((x) => ({ faces, ...x })) }) });
  assert.ok(r.ok, r.reason); return p;
};

const kitOf = (page) => page.getState().diyKit;
/** What each list says to buy, as sorted lines: "zip 45.4 cm: 1", "zip half 41.5 cm: 2", "eyelets: 40", "button 18 mm: 4", ... */
const tally = (rows) => { const m = new Map(); for (const [what, n] of rows) m.set(what, (m.get(what) || 0) + n); return [...m].map(([k, n]) => `${k}: ${n}`).sort(); };
const cmIn = (s) => Number(/([\d.]+) cm/.exec(s)[1]);
function onPage(page) {
  return tally(kitOf(page).flatMap(({ item }) => {
    if (/^thread/i.test(item)) return [];
    if (/\bzip\b/.test(item)) return [[`zip ${/one half/.test(item) ? "half " : ""}${cmIn(item)} cm`, Number(/^(\d+) × /.exec(item)?.[1] || 1)]];
    const eyes = /^(\d+) eyelets and (\d+) laces, about (\d+) cm each$/.exec(item); if (eyes) return [["eyelets", Number(eyes[1])], [`lace ${eyes[3]} cm`, Number(eyes[2])]];
    const button = /^(\d+) buttons, about (\d+) mm$/.exec(item); if (button) return [[`button ${button[2]} mm`, Number(button[1])]];
    const snaps = /^(\d+) (hidden )?snaps/.exec(item); if (snaps) return [[`${snaps[2] || ""}snap`, Number(snaps[1])]];
    if (/^ring/.test(item)) return [[`ring ${cmIn(item)} cm`, 1]]; if (/hook/.test(item)) return [["hook", 1]]; if (/^boning/.test(item)) return [[`boning ${/([\d.]+) cm/.exec(item)[1]} cm`, 1]];
    throw new Error(`the list has an item this test does not know: ${item}`);
  }));
}
function inPack(page) {
  return tally(fasteningsOf(partsList(page)).map(({ item, size, count, where }) => {
    const n = Number(count);
    // a base alone gets a whole zip on the page, with its other half named; the armhole of a top alone, and a piece without its base, use one half
    if (/zip/i.test(item)) return [`zip ${/bodice half|one half/.test(item) ? "half " : ""}${cmIn(size)} cm`, n];
    if (/^Eyelets/.test(item)) return ["eyelets", n]; if (/^Lacing/.test(item)) return [`lace ${cmIn(size)} cm`, n]; if (/buttons/.test(item)) return [`button ${/(\d+) mm/.exec(size)[1]} mm`, n];
    if (/^Snaps/.test(item)) return [/hidden/.test(item) ? "hidden snap" : "snap", n]; if (item === "Ring") return [`ring ${cmIn(size)} cm`, n]; if (/^Hook/.test(item)) return ["hook", n]; if (/^Boning/.test(item)) return [`boning ${cmIn(size)} cm`, n];
    throw new Error(`the pack has a row this test does not know: ${item}, ${where}`);
  }));
}

// one edge of a drafted piece, walked along its outline here and not by the module's own helper
const edge = (p, name) => { const o = p.outline, [a, b0] = p.edges[name], b = b0 || o.length; let l = 0; for (let i = a; i < b; i++) l += Math.hypot(o[i % o.length][0] - o[(i + 1) % o.length][0], o[i % o.length][1] - o[(i + 1) % o.length][1]); return l; };
const plain = (p) => p.id.split("/").pop();
const marked = (list, type) => list.reduce((t, p) => t + (p.marks || []).filter((m) => m.type === type).length * (p.onFold ? 2 : p.copies || 1), 0);
/** Both lists say the same; the opening is on the side and as long as the edge that is drafted for it; every eyelet and link button marked is bought. */
function agree(page, name) {
  const kit = kitOf(page), drafts = page.makeDrafts(), all = drafts.flatMap((d) => d.pieces); assert.deepEqual(onPage(page), inPack(page), name);
  assert.ok(kit.every((k) => k.item && k.why && !/undefined|NaN|null|cloth/.test(`${k.item} ${k.why}`)), `${name}: ${JSON.stringify(kit)}`);
  const top = drafts.find((d) => d.kind === "bodice"), says = kit.filter((k) => /opening$/.test(k.why)), rows = fasteningsOf(partsList(page)).filter((f) => /opening$/.test(f.where));
  assert.equal(says.length, top ? 1 : 0, name); assert.equal(rows.length, says.length, name);
  if (top) {
    const back = top.pieces.find((p) => /^back/.test(p.id)), at = back.onFold || (back.guides || []).every((g) => g.kind !== "zip") ? "front" : "back", open = top.pieces.find((p) => p.id.startsWith(at)), collar = top.pieces.find((p) => p.id === "collar");
    const long = edge(open, "centre") + (collar ? edge(collar, "opening") : 0), noted = top.notes.map((n) => /^(?:Back zip|CF opening): a ([\d.]+) cm/.exec(n)).find(Boolean);
    assert.ok(says[0].why.endsWith(`: centre ${at} opening`) && rows[0].where.endsWith(`centre ${at} opening`), `${name}: ${says[0].why}, ${rows[0].where}`);
    assert.ok(Math.abs(cmIn(says[0].item) - long) < 0.06, `${name}: ${says[0].item}, drafted ${long}`); if (noted) assert.ok(Math.abs(noted[1] - long) < 0.06, `${name}: the pattern's own note says ${noted[1]}, drafted ${long}`);
  }
  const eyelets = onPage(page).find((x) => /^eyelets/.test(x)); assert.equal(eyelets ? Number(eyelets.split(": ")[1]) : 0, marked(all, "eyelet"), `${name}: eyelets`);
  const buttons = onPage(page).filter((x) => /^button/.test(x)).reduce((t, x) => t + Number(x.split(": ")[1]), 0); assert.equal(buttons, 2 * marked(all, "button"), `${name}: two buttons to a link button`);
}
const line = (page, re) => kitOf(page).filter((k) => re.test(`${k.item} | ${k.why}`)).map((k) => k.item);

for (const half of [0, 1]) test(`every marketplace piece: the page and the tech pack list the same fastenings (${half + 1} of 2)`, () => {
  let backs = 0; const mine = pieces.filter((_, i) => i % 2 === half); assert.ok(mine.length > 30);
  for (const x of mine) { const page = wear([x.id]); agree(page, x.id); if (line(page, /centre back opening/).length) backs++; }
  assert.ok(backs > 10, `${backs} open at the back`);
});

test("the tops that were listed with the wrong zip", () => {
  for (const [id, item, at] of [["aisle", "45.4", "back"], ["fold", "45.4", "back"], ["vow", "44.4", "back"], ["locket", "17.7", "front"]]) assert.deepEqual(line(wear([id]), new RegExp(`centre ${at} opening`)), [`reversible separating zip, ${item} cm`], id);
});

test("a top with sleeves: one zip at each armhole, and no zip or eyelets on the sleeves, which have their own heads", () => {
  for (const ids of [["vow", "vesper"], ["noir", "rose"], ["quill", "halo"]]) { const page = wear(ids); agree(page, ids.join(" + ")); assert.match(line(page, /armhole/)[0], /^2 × reversible separating zip, [\d.]+ cm, custom cut$/); assert.equal(line(page, /joins its head/).length, 0); assert.equal(line(page, /armhole/).length, 1); assert.match(line(page, /eyelets/)[0], /^(36|40) eyelets and 2 laces/); }
  assert.deepEqual(line(wear(["vow", "vesper"]), /armhole/), ["2 × reversible separating zip, 41.5 cm, custom cut"]);
});

test("legs with ankle bands: four buttons more", () => {
  for (const id of ["orb", "yard", "gantry", "boro"]) assert.deepEqual(line(wear([id]), /button/), ["4 buttons, about 18 mm", "4 buttons, about 15 mm"], id);
  agree(wear(["yard", "remnant"]), "yard + remnant");
});

test("made to measure: the same list, at the lengths of that body", () => {
  const size = { bust: 104, waist: 84, hip: 110, height: 180 };
  for (const ids of [["aisle", "opera"], ["vesper", "gantry"], ["locket"]]) { const page = wear(ids, size); assert.ok(page.makeDrafts().every((d) => d.fitMode === "measure")); agree(page, `made to measure ${ids.join(" + ")}`); }
  assert.notDeepEqual(line(wear(["aisle"], size), /opening/), line(wear(["aisle"]), /opening/));
});

test("cuts that need more: long backs, one shoulder, an uneven hem, a wrap, a split hem, a narrow ankle, a zip at centre back", () => {
  const legs = (leg) => [{ kind: "shorts-base" }, { kind: "trouser-leg", cut: { leg } }], tops = (cut) => [{ kind: "bodice", cut }];
  // a hem that is longer at the back: a back zip runs to the lower hem, a front zip does not
  const long = { shape: "high-low", backCm: 20 }, back = design(tops({ body: { closure: "back-zip" }, hem: long })), front = design(tops({ hem: long })), level = design(tops({ body: { closure: "back-zip" } })); agree(back, "long back, back zip"); agree(front, "long back, front zip");
  assert.ok(Math.abs(cmIn(line(back, /opening/)[0]) - cmIn(line(level, /opening/)[0]) - 20) < 0.11); assert.ok(cmIn(line(front, /opening/)[0]) < 45);
  agree(design([...tops({ asym: { side: "right", strapless: true } }), { kind: "sleeve", cut: { sleeve: { sides: "left" } } }]), "one shoulder");
  const uneven = design(tops({ asym: { side: "left", hemCm: 12 } })); agree(uneven, "uneven hem"); assert.doesNotMatch(kitOf(uneven).find((k) => /eyelets/.test(k.item)).why, /each side/, "the two sides have different numbers of eyelets");
  const wrap = design([{ kind: "skirt-base" }, { kind: "skirt-length", cut: { wrap: { side: "left" } } }]); agree(wrap, "wrap"); assert.deepEqual(line(wrap, /wrap:? ?|flap|corner/).filter((x) => /snap|ring/.test(x)), ["2 snaps", "ring, 3 cm"]);
  const split = design(legs({ silhouette: "column", hemSplit: 8, cuff: "band" })); agree(split, "split hem"); assert.deepEqual(line(split, /snaps/), ["2 snaps"]);
  const slim = new StudioPage({ savedStores: [] }); assert.ok(slim.usePreset("trousers").ok); agree(slim, "slim trousers"); assert.deepEqual(line(slim, /above the hem/), ["2 × reversible zip, 14 cm"]); assert.deepEqual(line(slim, /snaps/), ["4 hidden snaps, no. 2"]);
  const seat = design([{ kind: "shorts-base" }], { bust: 84, waist: 66, hip: 122, hipDepth: 28 }); agree(seat, "zip at centre back"); assert.deepEqual(line(seat, /centre back seam/), ["reversible zip, 18 cm"]);
});

test("legs without their shorts take one half of each zip, in both lists", () => {
  const page = wear(["halo"]); for (let i = page.modules.length - 1; i >= 0; i--) if (page.modules[i].kind !== "trouser-leg") page.removeModule(i);
  assert.deepEqual(page.modules.map((m) => m.kind), ["trouser-leg"]); agree(page, "legs alone"); assert.deepEqual(line(page, /zips onto its base/), ["2 × reversible separating zip, 69 cm (one half of each used)"]);
});
