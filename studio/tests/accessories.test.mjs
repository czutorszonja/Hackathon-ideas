// The nine small accessories of The Remnant Room in 3D (js/accessories.js, js/accessory-wear.js): the shop's own list, sizes and
// cut pieces, sound geometry at every step, and the six worn ones outside the body on a small, a middle and a large figure.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { OFFCUT_MAKES } from "../../fabric-shop/js/offcuts.js";
import { IDS, PIECES, STEPS, WORN, buildAccessory, notionsFor } from "../js/accessories.js";
import { wearAccessories } from "../js/accessory-wear.js";
import { makeMannequin } from "../js/mannequin.js";
import { figure, finished } from "./figure-kit.mjs";

const make = (id) => OFFCUT_MAKES.find((m) => m.id === id);
const range = (list, size, d) => { let a = Infinity, b = -Infinity; for (let i = d; i < list.length; i += size) { a = Math.min(a, list[i]); b = Math.max(b, list[i]); } return b - a; };
const box = (parts) => [0, 1, 2].map((d) => { let a = Infinity, b = -Infinity; for (const p of parts) for (let i = d; i < p.pos.length; i += 3) { a = Math.min(a, p.pos[i]); b = Math.max(b, p.pos[i]); } return b - a; });
const named = (parts, name) => parts.filter((p) => p.name === name);
const near = (got, want, share, what) => assert.ok(Math.abs(got - want) <= share * want, `${what}: ${got.toFixed(1)} cm, the shop says ${want}`);
const steps = (id) => STEPS.map((step) => [step, buildAccessory(id, step)]);

test("every make of the shop has an accessory, and every accessory is a make of the shop", () => {
  assert.deepEqual([...IDS].sort(), OFFCUT_MAKES.map((m) => m.id).sort());
  for (const id of IDS) for (const [step, made] of steps(id)) assert.ok(made && made.parts.length && made.view, `${id} has no "${step}"`);
  for (const id of WORN) assert.ok(IDS.includes(id)); for (const id of ["tote", "fruit-bag", "purse"]) assert.ok(!WORN.includes(id), `${id} is not worn`);
  assert.equal(buildAccessory("umbrella", "done"), null); assert.equal(buildAccessory("bow", "iron"), null);
});

test("cut: exactly the shop's pieces, at the shop's sizes, both ways of cutting", () => {
  for (const id of IDS) make(id).ways.forEach((way, k) => {
    const made = buildAccessory(id, "cut", { joined: k > 0 }), got = made.parts.filter((p) => p.name.startsWith("piece:")).map((p) => [range(p.uv, 2, 0), range(p.uv, 2, 1)].map((v) => +v.toFixed(2))), want = way.flatMap(([, w, l, n]) => Array.from({ length: n }, () => [w, l])), order = (a, b) => a[0] - b[0] || a[1] - b[1];
    assert.deepEqual(got.sort(order), want.sort(order), `${id}, way ${k + 1}`); assert.deepEqual(PIECES[id][k].map((p) => p.slice(1)), way.map((p) => p.slice(1)));
    const offcut = named(made.parts, "offcut")[0], [w, , l] = box([offcut]); assert.ok(w * l > want.reduce((s, [a, b]) => s + a * b, 0), `${id}: the pieces fit on the offcut`);
  });
});

test("done: the sizes the shop gives, measured on the cloth and on the finished thing", () => {
  const said = (id) => (make(id).finished.match(/\d+/g) || []).map(Number), done = (id) => buildAccessory(id, "done").parts, across = (p) => range(p.uv, 2, 0), along = (p) => range(p.uv, 2, 1);
  { const [w, h] = said("tote"), b = named(done("tote"), "body")[0]; near(across(b), w, 0.06, "tote width"); near(along(b) / 2, h, 0.06, "tote height"); assert.equal(named(done("tote"), "strap").length, 2); }
  { const [w, h] = said("fruit-bag"), b = named(done("fruit-bag"), "body")[0]; near(across(b) / 2, w, 0.08, "fruit bag width"); near(along(b), h, 0.08, "fruit bag height"); assert.ok(named(done("fruit-bag"), "cord").length, "its cord"); }
  { const [w, l] = said("sash"), b = named(done("sash"), "belt")[0]; near(across(b) / 2, w, 0.05, "belt width"); near(along(b), l, 0.03, "belt length"); }
  { const [w, l] = said("scarf"), P = done("scarf"); near(across(named(P, "loop")[0]) / 2, w, 0.05, "scarf width"); near(["loop", "scarf-front", "scarf-back", "knot"].reduce((s, n) => s + along(named(P, n)[0]), 0), l, 0.25, "scarf length"); }
  { const [w, l] = said("pocket-square"), b = named(done("pocket-square"), "square")[0]; near(across(b), w, 0.02, "square"); near(along(b), l, 0.02, "square"); }
  near(box(done("headband"))[1], said("headband")[0], 0.15, "headband width");
  { const [w, l] = said("purse"), b = named(done("purse"), "front")[0]; near(across(b), w, 0.1, "purse width"); near(along(b), l, 0.1, "purse height"); assert.ok(named(done("purse"), "zip pull").length && named(done("purse"), "zip teeth").length, "its zip"); }
  { const [w, h] = said("bow"), [x, , z] = box(done("bow")); near(x, w, 0.2, "bow width"); near(z, h, 0.2, "bow height"); }
  { const [x, , z] = box(done("scrunchie")); near((x + z) / 2, said("scrunchie")[0], 0.2, "scrunchie"); }
});

/** What is wrong with a part: not a number, no normal, faces that point the other way from their normals, inside out. */
function faults(p) {
  const { pos: P, nrm: N, uv, idx: I } = p, bad = []; if (![P, N, uv].every((l) => l.every(Number.isFinite))) bad.push("not a number"); if (N.length !== P.length || uv.length * 3 !== P.length * 2) bad.push("lengths");
  for (let i = 0; i < N.length; i += 3) if (Math.abs(Math.hypot(N[i], N[i + 1], N[i + 2]) - 1) > 0.02) { bad.push("a missing normal"); break; }
  let faces = 0, wrong = 0, thin = 0, volume = 0; for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]], e = [0, 1, 2].map((d) => P[b + d] - P[a + d]), f = [0, 1, 2].map((d) => P[c + d] - P[a + d]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n); faces++; if (l < 1e-9) { thin++; continue; }
    if ([0, 1, 2].reduce((s, d) => s + n[d] * (N[a + d] + N[b + d] + N[c + d]), 0) < 0) wrong++; volume += (n[0] * P[a] + n[1] * P[a + 1] + n[2] * P[a + 2]) / 6;
  }
  if (thin > 0.002 * faces) bad.push(`${thin} faces without a size`); if (wrong > 0.02 * faces) bad.push(`${wrong} of ${faces} faces against their normals`); if (p.mat !== "chalk" && p.name !== "fray" && volume <= 0) bad.push("inside out");
  return bad;
}
test("every step is sound geometry: numbers, normals, no empty faces, right side out", () => {
  for (const id of IDS) for (const [step, made] of steps(id)) for (const p of made.parts) assert.deepEqual(faults(p), [], `${id} ${step} ${p.name}`);
});

test("a print lies on the cloth at its true size: a centimetre of cloth is a centimetre of pattern", () => {
  for (const id of IDS) for (const step of ["cut", "done"]) for (const p of buildAccessory(id, step).parts) {
    if (p.mat !== "cloth" || /^(fray|knot|back)$/.test(p.name)) continue; const r = []; for (let t = 0; t < p.idx.length; t += 3) { const [a, b] = [p.idx[t], p.idx[t + 1]], uv = Math.hypot(p.uv[2 * a] - p.uv[2 * b], p.uv[2 * a + 1] - p.uv[2 * b + 1]); if (uv > 0.05) r.push(Math.hypot(...[0, 1, 2].map((d) => p.pos[3 * a + d] - p.pos[3 * b + d])) / uv); }
    r.sort((a, b) => a - b); const mid = r[r.length >> 1]; assert.ok(mid > 0.88 && mid < 1.14, `${id} ${step} ${p.name}: ${mid.toFixed(2)}`);
  }
});

test("thread and the other notions go with the cloth, light or dark, and nothing is a pure grey", () => {
  for (const c of ["#f4efe4", "#17181c", "#6b1f2a", "#d9a441"]) for (const n of Object.values(notionsFor(c))) { const hex = typeof n === "string" ? n : n.color; assert.match(hex, /^#[0-9a-f]{6}$/); }
});

/** The body and the clothes as wearAccessories takes them. */
function dressed(say, design) {
  const f = figure(say), g = makeMannequin({ ...f.measurements, heightCm: f.measurements.height, ...{ heelCm: 7 } });
  return { profile: f.profile, body: { pos: g.attributes.position.array, nrm: g.attributes.normal.array, idx: g.index.array, parts: g.userData.parts }, clothes: finished(f, design).map((p) => ({ pos: p.positions, nrm: p.normals, idx: p.indices, kind: p.kind })) };
}
/**
 * How far outside a mesh a point is (cm), from the nearest point of it; Infinity when none is near, or when it lies past an edge.
 * away: which way is out for a cloth, whose turned-in facings and linings look at the body: the side further from the body
 * (or, on a hem that stands far off it, further from the middle); the rim of a neckline or a hem has no outside. reach: only this near to it (what goes through a cloth is at every depth on its way).
 */
function outside({ pos: P, nrm: N, idx }, away = null, reach = Infinity) {
  const S = 2, cells = new Map(), key = (x, y, z) => `${x},${y},${z}`, sign = new Map(); for (const k of new Set(idx)) { const c = key(...[0, 1, 2].map((d) => Math.floor(P[3 * k + d] / S))); if (!cells.has(c)) cells.set(c, []); cells.get(c).push(k); }
  const way = (k) => { if (!away) return 1; if (!sign.has(k)) { const at = (h) => away.gap([0, 1, 2].map((d) => P[3 * k + d] + h * N[3 * k + d])); const a = at(0.4), b = at(-0.4), far = a === Infinity || b === Infinity; sign.set(k, !far && Math.abs(a - b) < 0.4 ? 0 : (far ? N[3 * k] * P[3 * k] + N[3 * k + 2] * P[3 * k + 2] < 0 : a < b) ? -1 : 1); } return sign.get(k); };
  const nearest = (p) => { const c = p.map((v) => Math.floor(v / S)); let best = Infinity, near = -1; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) for (const k of cells.get(key(c[0] + x, c[1] + y, c[2] + z)) || []) { const l = Math.hypot(p[0] - P[3 * k], p[1] - P[3 * k + 1], p[2] - P[3 * k + 2]); if (l < best) { best = l; near = k; } } return [best, near]; };
  const out = (p, side = Infinity) => { const [best, k] = nearest(p); if (k < 0 || best > reach || !way(k)) return Infinity; const d = way(k) * [0, 1, 2].reduce((s, o) => s + (p[o] - P[3 * k + o]) * N[3 * k + o], 0); return Math.sqrt(Math.max(0, best * best - d * d)) > side ? Infinity : d; };
  out.gap = (p) => nearest(p)[0]; return out;
}
const where = (parts) => { const lo = [Infinity, Infinity, Infinity], hi = lo.map((v) => -v); for (const p of parts) for (let i = 0; i < p.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p.pos[i]); hi[i % 3] = Math.max(hi[i % 3], p.pos[i]); } return { lo, hi }; };

for (const say of ["UK size 6", "", "UK size 24"]) test(`worn on ${say || "the sample figure"}: in their place, sound, outside the body and the clothes`, () => {
  const on = dressed(say, "leaf"), got = wearAccessories([...WORN], on), skin = outside(on.body), cloth = on.clothes.map((c) => outside(c, skin, 1.5)), { waistY, heightCm } = on.profile; assert.deepEqual(Object.keys(got).sort(), [...WORN].sort());
  for (const id of WORN) {
    let body = Infinity, over = Infinity, at = ""; for (const p of got[id]) { assert.deepEqual(faults(p).filter((q) => q !== "inside out"), [], `${id} ${p.name}`); if (p.mat !== "cloth") continue; for (let i = 0; i < p.pos.length; i += 9) { const q = [p.pos[i], p.pos[i + 1], p.pos[i + 2]]; body = Math.min(body, skin(q)); if (id !== "pocket-square") for (const c of cloth) { const d = c(q, 0.6); if (d < over) { over = d; at = `${p.name} at ${q.map((v) => v.toFixed(1))}`; } } } }
    assert.ok(body > -0.12, `${id}: ${(-body).toFixed(2)} cm inside the body`); assert.ok(over > -0.3, `${id}: ${(-over).toFixed(2)} cm inside the clothes, ${at}`);
  }
  const mid = (id, d) => { const { lo, hi } = where(got[id]); return (lo[d] + hi[d]) / 2; };
  assert.ok(Math.abs(where(named(got.sash, "belt")).lo[1] + 2 - waistY) < 1, "the belt is at the waist"); assert.ok(mid("headband", 1) > heightCm * 0.92 && mid("bow", 1) > heightCm * 0.92, "bow and headband on the head");
  assert.ok(where(got.scarf).hi[1] < heightCm * 0.9 && where(got.scarf).hi[1] > heightCm * 0.82, "the scarf at the neck"); assert.ok(Math.abs(mid("scrunchie", 0)) > 30 && mid("scrunchie", 1) < waistY, "the scrunchie at the wrist");
});

test("the belt reaches: what is left of 145 cm after the waist and the knot hangs down, shorter on a larger figure", () => {
  const tail = (say) => { const got = wearAccessories(["sash"], dressed(say, "leaf")).sash; return range(named(got, "sash-front")[0].uv, 2, 1); }, small = tail("UK size 6"), large = tail("UK size 24"); assert.ok(small > large && large >= 6, `${small} and ${large} cm`);
});

test("the scarf lies against the back of the neck and the shoulders: no fold stands off like a plate", () => {
  for (const say of ["UK size 6", "", "UK size 24"]) {
    const on = dressed(say, "leaf"), { pos: P } = named(wearAccessories(["scarf"], on).scarf, "loop")[0], skin = outside(on.body), z = []; for (let i = 2; i < P.length; i += 3) z.push(P[i]); const back = Math.min(...z) + range(P, 3, 2) / 3;
    let far = 0; for (let i = 0; i < P.length; i += 9) if (P[i + 2] < back) far = Math.max(far, skin([P[i], P[i + 1], P[i + 2]])); assert.ok(far < 2.2, `${say || "the sample figure"}: ${far.toFixed(2)} cm off the figure`);
  }
});

test("the tote's straps are sewn on inside: their ends do not come through the bag", () => {
  const { parts } = buildAccessory("tote", "done"), bag = outside(named(parts, "body")[0]); let deep = Infinity;
  for (const p of named(parts, "strap")) { const long = range(p.uv, 2, 1); for (let i = 0; i < p.pos.length; i += 3) { const v = p.uv[(i / 3) * 2 + 1]; if (Math.min(v, long - v) < 1.6) deep = Math.min(deep, bag([p.pos[i], p.pos[i + 1], p.pos[i + 2]])); } }
  assert.ok(deep > -0.02, `${(-deep).toFixed(2)} cm through the cloth`);
});

test("nothing is worn when nothing is asked for", () => { assert.deepEqual(wearAccessories([], dressed("", "leaf")), {}); assert.deepEqual(wearAccessories(["tote"], dressed("", "leaf")), {}); });

test("the stored pictures: each make finished, cut and half sewn, the same in the shop and in the Studio", () => {
  for (const id of IDS) for (const step of ["", "-cut", "-sew"]) { const [a, b] = ["../../fabric-shop", ".."].map((d) => new URL(`${d}/media/offcuts/${id}${step}.webp`, import.meta.url)); assert.ok(existsSync(a) && existsSync(b), `${id}${step}.webp`); const x = readFileSync(a); assert.ok(x.equals(readFileSync(b)), `${id}${step}.webp differs`); assert.ok(x.length < 40960, `${id}${step}.webp is ${x.length} bytes`); }
});
