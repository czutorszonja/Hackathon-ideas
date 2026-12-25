// What a design costs (24 Dec 2026, the founder's prices): a pattern licence from £20, and the garment made
// to order at about £150 for a top. The total is worked out from the design's own cutting layout, the cloth
// it is shown in and the hours of making, and every page and the chat say the same one.
// Run from the repository root: node --test studio/tests/prices.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { SiteActions } from "../site-actions.js";
import { METRES } from "../js/cloth-needs.js";
import { basePart, catalogue, lookup, matchBrief, browse, tryPiece, zipOn } from "../js/collective.js";
import { pieces } from "../js/collective-data.js";
import { HOURLY, HOURS, HOUSE_LICENCE, INSIDE, madeToOrder, outfitMade } from "../js/prices.js";
import { cloth } from "../js/swatches.js";
import { OWN_CLOTH } from "../fallback/answers.mjs";

const by = (id) => pieces.find((p) => p.id === id);
const total = (p) => madeToOrder(p, cloth(p.fabric)).total;

test("a pattern licence starts at £20, and every design has its cloth measured", () => {
  const licences = pieces.map((p) => p.price);
  assert.equal(Math.min(...licences), 20);
  assert.ok(Math.max(...licences) <= 40);
  const ids = pieces.flatMap((p) => [p.id, ...[basePart(p), zipOn(p)].filter(Boolean).map((x) => x.id)]);
  assert.deepEqual(Object.keys(METRES).sort(), ids.sort(), "run node scripts/build-cloth-needs.mjs after adding a design");
  for (const id of ids) for (const m of METRES[id]) assert.ok(m >= 0.4 && m < 4, `${id}: ${m} m`);
});

test("made to order, a top comes to about £150", () => {
  const tops = pieces.filter((p) => p.parts[0].kind === "bodice").map(total).sort((a, b) => a - b);
  assert.ok(tops[0] >= 120 && tops.at(-1) <= 190, `tops run from £${tops[0]} to £${tops.at(-1)}`);
  assert.ok(Math.abs(tops[tops.length >> 1] - 150) <= 15, `the middle one is £${tops[tops.length >> 1]}`);
});

test("a design costs the same on its card and once it is on the figure", () => {
  for (const id of ["manta", "match", "noir", "opera", "curtain", "encore"].filter((x) => by(x)).concat("ray")) {
    const page = new StudioPage({ savedStores: [] });
    page.commitAssembly("clear", { modules: [], available: [] }, {});
    const item = by(id);
    assert.equal(tryPiece(page, id, item.fabric).ok, true);
    const worn = page.getState().fabric;
    assert.equal(page.modules.length, item.parts.length, `${id} alone`);
    assert.ok(Math.abs(worn.madeToOrder.totalGBP - total(item)) <= 5, `${id}: £${total(item)} on its card, £${worn.madeToOrder.totalGBP} on the figure`);
  }
});

test("each piece of a design in two can be bought by itself: its own pattern price and total, below the whole design's, and both together cost less than the two apart", () => {
  for (const p of pieces.filter(zipOn)) {
    const apart = ["base", "zip"].map((which) => lookup(`${p.id}-${which}`));
    for (const [i, part] of apart.entries()) {
      const t = total(part);
      assert.ok(t > part.price && t < total(p), `${p.id}: £${t} for the part, £${total(p)} for the whole`);
      assert.equal(part.set, p);
      assert.deepEqual(part.parts, [p.parts[i]]);
      assert.ok(part.price >= 20 && part.price < p.price, `${part.id}: £${part.price} of £${p.price}`);
    }
    assert.ok(apart[0].price + apart[1].price > p.price, p.id);
  }
});

test("one piece of a design worn by itself is licensed by itself; with its other half the set is one licence", () => {
  const page = new StudioPage({ savedStores: [] });
  page.loadSample("capsule", { fitting: true });
  const opera = by("opera"), licence = () => page.modules.filter((m) => m.uid.startsWith("mk-opera")).map((m) => page.makerOf(m).licence);
  assert.ok(tryPiece(page, "opera-base").ok);
  assert.deepEqual(page.modules.filter((m) => m.uid.startsWith("mk-")).map((m) => m.uid), ["mk-opera-0"]);
  assert.deepEqual(licence(), [lookup("opera-base").price]);
  assert.ok(tryPiece(page, "opera-zip").ok);
  assert.deepEqual(licence(), [opera.price, opera.price]);
});

test("the total is the licence, both sides of the cloth and the hours, to the nearest £5", () => {
  const opera = by("opera"), velvet = cloth(opera.fabric), m = madeToOrder(opera, velvet);
  assert.deepEqual([m.metres, m.inside], METRES.opera);
  assert.equal(m.cloth, Math.round((m.metres * velvet.price + m.inside * cloth(INSIDE).price) * 100) / 100);
  assert.equal(m.hours, HOURS["skirt-base"] + HOURS["skirt-length"]);
  assert.ok(Math.abs(m.total - (opera.price + m.cloth + m.hours * HOURLY)) <= 2.5 && m.total % 5 === 0);
  // in a cheaper, wider cloth: fewer metres and a lower total; the licence and the making stay
  const poplin = madeToOrder(opera, cloth("cotton-poplin/white"), velvet);
  assert.ok(poplin.metres < m.metres && poplin.total < m.total);
  assert.deepEqual([poplin.licence, poplin.making], [m.licence, m.making]);
  assert.equal(madeToOrder(opera, undefined), null, "a colour the shop does not sell has no total");
  assert.equal(madeToOrder({ id: "mine", price: 24, parts: opera.parts }, velvet), null, "nor a listing whose cloth is not measured");
});

test("the outfit on the figure: one licence for a design in two pieces, £20 for each of the studio's own", () => {
  const page = new StudioPage({ savedStores: [] });
  page.loadSample("capsule");
  const f = page.getState().fabric, own = page.modules.length;
  assert.deepEqual(f.madeToOrder, outfitMade(page.modules.map((m) => ({ kind: m.kind, design: null, licence: null })), f.totalPriceGBP));
  assert.equal(f.madeToOrder.patternsGBP, own * HOUSE_LICENCE);
  assert.equal(outfitMade([{ kind: "skirt-base", design: "Opera maxi", licence: 35 }, { kind: "skirt-length", design: "Opera maxi", licence: 35 }], 50).patternsGBP, 35);
  assert.equal(outfitMade([{ kind: "bodice" }], null), null, "no total while a colour is not sold");
  assert.match(page.pageFacts().prices, /£20 to £40.*£15 an hour.*about £150/);
});

test("the assistant's search gives both prices, and a limit is on the one it can mean", () => {
  const page = new StudioPage({ savedStores: [] });
  const row = browse(page, "opera maxi").matches[0];
  assert.equal(row.patternGBP, by("opera").price);
  assert.equal(row.madeGBP, madeToOrder(by("opera"), cloth(row.swatch), cloth(by("opera").fabric)).total);
  const under = (q) => matchBrief(q, catalogue()).ranked.map((r) => r.item);
  assert.ok(under("skirts under £25").length && under("skirts under £25").every((p) => p.price <= 25));
  assert.ok(under("tops under £150").length && under("tops under £150").every((p) => total(p) < 150), "no licence is near £150, so it is the garment made");
  assert.ok(under("tops under £150").length < under("tops").length);
});

test("\"under £30\" leaves out what costs exactly £30; \"up to £30\" keeps it", () => {
  const found = (q) => matchBrief(q, catalogue()).ranked.map((r) => r.item);
  const cost = found("tops").map((p) => p.price).sort((a, b) => a - b).find((n, i, all) => n > all[0]);
  assert.ok(found(`tops under £${cost}`).length && found(`tops under £${cost}`).every((p) => p.price < cost));
  assert.ok(found(`tops up to £${cost}`).some((p) => p.price === cost));
});

test("the chat's prices for the studio's own pieces use the cloth the page lays out for them", () => {
  const clothOf = (...uids) => {
    const page = new StudioPage({ savedStores: [] });
    page.startBare();
    const api = SiteActions.tools(page);
    for (const piece of uids) assert.ok(api.change_outfit.execute({ do: "attach", piece }).ok, piece);
    return page.getState().fabric.totalPriceGBP;
  };
  const base = { "n-knee": "n-mini", "n-midi": "n-mini", "n-bermuda": "n-shorts", "n-trouser": "n-shorts", "n-wide": "n-shorts", "n-sleeves": "n-tee", "n-elbow": "n-tee", "n-bell": "n-tee", "fit-mini-sleeves": "n-tee" };
  const now = Object.fromEntries(Object.keys(OWN_CLOTH).map((uid) => [uid, Math.round((base[uid] ? clothOf(base[uid], uid) - clothOf(base[uid]) : clothOf(uid)) * 100) / 100]));
  assert.deepEqual(OWN_CLOTH, now);
});
