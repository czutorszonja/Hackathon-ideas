// What goes with what (js/goes-with.js): every design and every fabric the shop has gets a look, and no look mixes
// what does not belong together. The pairs themselves were chosen by eye on the mannequin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PAIRED, goesWith } from "../js/goes-with.js";
import { pieces } from "../js/collective-data.js";
import { cloth, everyFabric, fabrics } from "../js/swatches.js";
import { harmonious } from "../js/stylist.js";

const placeOf = (p) => ({ bodice: "top", sleeve: "sleeves" }[p.parts[0].kind] || "lower");
const legs = (p) => /^(?:shorts-base|trouser-leg)$/.test(p.parts[0].kind);
const alone = (p) => ({ lower: null, top: null, sleeves: null, [placeOf(p)]: { id: p.id, key: p.fabric, legs: legs(p) } });
const outer = fabrics.filter((f) => f.fabric !== "cupro-lining");
const keysOf = (l) => [l.lower, l.top, l.sleeves].filter(Boolean).map((x) => x.key);

test("every design of the marketplace has its own pair, and all of it is in the shop", () => {
  const tables = { lower: PAIRED.WITH_LOWER, top: PAIRED.WITH_TOP, sleeves: PAIRED.WITH_SLEEVES };
  for (const p of pieces) {
    const on = alone(p), place = placeOf(p);
    assert.ok(tables[place][p.id], `${p.name} is paired by hand`);
    const looks = goesWith(on);
    assert.ok(looks.length >= 2, `${p.name}: a second look for “another one”`);
    for (const l of looks) {
      assert.equal(l[place], null, `${p.name} stays`);
      for (const [where, x] of Object.entries(l)) if (x) { assert.equal(placeOf(x.item), where, `${p.name}: ${x.item.name}`); assert.ok(cloth(x.key) && cloth(x.key).stock > 0, `${p.name}: ${x.item.name} in ${x.key}`); }
      assert.ok(place === "top" || l.top, `${p.name}: a top`); assert.ok(place === "lower" || l.lower, `${p.name}: a skirt or trousers`);
    }
  }
  for (const [place, table] of Object.entries(tables)) for (const id of Object.keys(table)) assert.equal(placeOf(pieces.find((p) => p.id === id)), place, id);
});

test("a piece designed here gets a look by its fabric, whatever the fabric", () => {
  for (const f of outer) {
    assert.ok(PAIRED.FABRIC[f.key], `${f.key} is paired by hand`);
    for (const [place, leg] of [["lower", false], ["lower", true], ["top", false], ["sleeves", false]]) {
      const looks = goesWith({ lower: null, top: null, sleeves: null, [place]: { id: null, key: f.key, legs: leg } });
      assert.ok(looks.length >= 2, `${f.key} ${place}`);
      for (const l of looks) for (const k of keysOf(l)) { assert.ok(cloth(k), k); assert.ok(harmonious(k, f.key) || place !== "lower", `${f.key} with ${k}`); }
    }
  }
  for (const key of Object.keys(PAIRED.FABRIC)) assert.ok(everyFabric.some((f) => f.key === key), key);
});

test("sleeves are in the fabric of their top, unless the two were paired as they are", () => {
  const apart = new Set();
  for (const p of pieces) for (const l of goesWith(alone(p))) if (l.top && l.sleeves && l.top.key !== l.sleeves.key) apart.add(`${l.top.item.id}+${l.sleeves.item.id}`);
  // the Breton sleeves, ice sleeves on graphite, patchwork with plain denim, racing black jersey: seen, and right
  assert.deepEqual([...apart].filter((x) => !/buoy|glacier|remnant\+rose|slipstream\+quill|meadow/.test(x)), []);
});

test("gold embroidery gets the gold vine, any other ornament a plain top, and an evening skirt no wool and no padding", () => {
  const evening = outer.filter((f) => /velvet|silk/.test(f.key));
  for (const f of evening) for (const colour of ["gold", "silver", null]) {
    const [first] = goesWith({ lower: { id: null, key: f.key, legs: false, decor: colour ? [{ work: "embroidery", colour }] : [] }, top: null, sleeves: null });
    assert.ok(!["fold", "icebreak"].includes(first.top.item.id) && !["shell", "flarepath"].includes(first.sleeves.item.id), `${f.key} ${colour}`);
    assert.match(first.top.key, /velvet|silk/, `${f.key} ${colour}`);
    if (colour === "silver") assert.equal(first.top.item.id, "noir", f.key);
    if (colour === "gold" && /velvet|black/.test(f.key)) assert.equal(first.top.item.id, "vow", f.key);
  }
});

test("what the visitor ruled out stays out, and a look their figure's tips steer away from comes last", () => {
  const camel = { lower: { id: null, key: "wool-crepe/camel", legs: false }, top: null, sleeves: null };
  assert.ok(goesWith(camel, { never: ["sleeve"] }).every((l) => l.sleeves === null));
  const top = { lower: null, top: { id: null, key: "cotton-velvet/emerald" }, sleeves: null };
  assert.ok(goesWith(top, { never: ["skirt"] }).every((l) => legs(l.lower.item))); assert.ok(goesWith(top, { never: ["legs"] }).every((l) => !legs(l.lower.item)));
  const velvet = { lower: { id: null, key: "cotton-velvet/emerald", legs: false }, top: null, sleeves: null };
  assert.equal(goesWith(velvet)[0].top.item.id, "vow"); assert.equal(goesWith(velvet, { figure: ["pear"] })[0].top.item.id, "vow");
  assert.equal(goesWith(velvet, { figure: ["apple"] })[0].top.item.id, "noir", "nothing tight over a round tummy");
});
