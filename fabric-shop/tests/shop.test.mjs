// Tests for the Remnant Room page object, without a browser.
// Run: node --test "fabric-shop/tests/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ShopPage, App, BasketStore, basketLinkProblem, formatPence, parseBasketHash, validateMetres, UK_POSTCODE_RE } from "../js/shop.js";
import { FABRICS, SHOP, REVERSIBLE_PAIRS, GOOD_FOR_LABELS, CAPSULE_CUTS } from "../js/catalog.js";

const fixedNow = () => new Date(2026, 10, 28, 11, 15); // Sat 28 Nov 2026, 11:15 local
const newPage = () => new ShopPage({ now: fixedNow });
const ORDER = { name: "Ada Lovelace", email: "ada@example.com", fulfilment: "pickup" };

function snapshot(page) {
  const s = page.getState();
  return JSON.stringify({ basket: s.basket, version: s.version, catalogue: s.catalogue, latestOrder: s.latestOrder });
}

test("imports without a DOM and exposes App.page", () => {
  assert.equal(typeof document, "undefined");
  assert.ok(App.page instanceof ShopPage);
  assert.equal(App.view, null);
});

test("catalogue data is well formed", () => {
  assert.equal(FABRICS.length, 18); // the capsule's two wool crepes, 13 everyday fabrics, then three that come embroidered or printed
  const ids = new Set();
  for (const f of FABRICS) {
    assert.ok(!ids.has(f.id), `duplicate id ${f.id}`);
    ids.add(f.id);
    assert.ok([112, 140, 150].includes(f.widthCm));
    assert.ok(["crisp", "medium", "fluid"].includes(f.drape));
    assert.ok(["plain", "twill", "crepe", "sheen", "ripstop"].includes(f.swatch), `${f.id}: ${f.swatch} is a swatch the page draws`);
    assert.equal(typeof f.stretch, "boolean");
    assert.equal(typeof f.directional, "boolean");
    assert.ok(f.colours.length > 0);
    assert.ok(typeof f.origin === "string" && f.origin.length > 20, `${f.id} needs a deadstock origin note`);
    for (const c of f.colours) {
      assert.match(c.hex, /^#[0-9a-f]{6}$/i);
      assert.ok(Number.isInteger(Math.round(c.stockMetres * 10)));
    }
    for (const cut of f.cuts || []) {
      assert.ok(cut.metres > 0 && Math.abs(cut.metres * 10 - Math.round(cut.metres * 10)) < 1e-9, `${f.id}: ${cut.metres}`);
      assert.ok(typeof cut.what === "string" && cut.what.length > 5);
      assert.ok(Array.isArray(cut.pieces) && cut.pieces.length > 0);
    }
  }
});

// The SZUGAR capsule's colours (BUILD-CAPSULE §1.2): the shop's colour ids and the Studio's.
const CAPSULE_HEX = { ink: "#16181c", pearl: "#e6e3de", camel: "#a47b52", oxblood: "#581213" };
const STUDIO_COLOUR = { black: "ink", pearl: "pearl", caramel: "camel", oxblood: "oxblood" };
// The Studio's capsule, when the repository has it (the shop runs without it).
async function studio(t) {
  try {
    const capsule = await import("../../studio/js/capsule.js");
    const garments = await import("../../studio/js/garments/index.js");
    return { ...capsule, ...garments };
  } catch {
    t.skip("studio/ is not next to the shop");
    return null;
  }
}

test("deadstock: reversible pairs are the two faces of SZUGAR capsule pieces, in crepes of one weight and care", async (t) => {
  assert.equal(REVERSIBLE_PAIRS.length, 3);
  const ids = new Set();
  const colourOf = (side) => FABRICS.find((f) => f.id === side.fabricId).colours.find((c) => c.id === side.colourId);
  for (const pair of REVERSIBLE_PAIRS) {
    assert.ok(!ids.has(pair.id));
    ids.add(pair.id);
    const one = FABRICS.find((f) => f.id === pair.side1.fabricId);
    const two = FABRICS.find((f) => f.id === pair.side2.fabricId);
    assert.ok(one && two, pair.id);
    assert.ok(colourOf(pair.side1) && colourOf(pair.side2), pair.id);
    assert.ok(one.swatch === "crepe" && two.swatch === "crepe", `${pair.id}: both faces are crepe`);
    assert.ok(one.goodFor.includes("reversible") && two.goodFor.includes("reversible"));
    assert.equal(one.weightGsm, two.weightGsm, `${pair.id}: one weight`);
    assert.equal(one.care, two.care, `${pair.id}: washed the same way`);
    for (const side of [pair.side1, pair.side2]) assert.equal(colourOf(side).hex.toLowerCase(), CAPSULE_HEX[side.colourId], `${pair.id}: ${side.colourId} is a capsule colour`);
  }
  // Every fabric tagged reversible belongs to a pair.
  for (const f of FABRICS.filter((x) => x.goodFor.includes("reversible"))) {
    assert.ok(REVERSIBLE_PAIRS.some((pr) => pr.side1.fabricId === f.id || pr.side2.fabricId === f.id), f.id);
  }
  assert.match(SHOP.tagline, /deadstock/i);
  assert.match(SHOP.deadstock.summary, /not restocked/);
  assert.match(SHOP.charityTrims, /charity/i);
  // The pairs are exactly the capsule's face pairs, side 1 out and side 2 in.
  const s = await studio(t);
  if (!s) return;
  const want = new Set(s.CAPSULE_PIECES.map((p) => `${STUDIO_COLOUR[p.faces.side1.colour]}/${STUDIO_COLOUR[p.faces.side2.colour]}`));
  assert.deepEqual(new Set(REVERSIBLE_PAIRS.map((pr) => `${pr.side1.colourId}/${pr.side2.colourId}`)), want);
});

test("the capsule crepes: Ink, Pearl and Camel wool crepe, and the Oxblood remnant for the waistcoat's reverse", () => {
  const p = newPage();
  const crepe = FABRICS.find((f) => f.id === "wool-crepe");
  assert.deepEqual(crepe.colours.map((c) => [c.id, c.name, c.hex]), [["ink", "Ink", "#16181c"], ["pearl", "Pearl", "#e6e3de"], ["camel", "Camel", "#a47b52"]]);
  assert.deepEqual([crepe.fibre, crepe.composition, crepe.swatch, crepe.directional, crepe.stretch], ["Wool", "100% wool", "crepe", false, false]);
  const oxblood = FABRICS.find((f) => f.id === "oxblood-crepe");
  assert.deepEqual(oxblood.colours.map((c) => [c.id, c.hex, c.family]), [["oxblood", "#581213", "red"]]);
  assert.match(oxblood.description, /waistcoat/);
  assert.deepEqual(FABRICS.slice(0, 2).map((f) => f.id), ["wool-crepe", "oxblood-crepe"], "the grid opens on the capsule's cloth");
  // the other warm remnants stay single lots, not pairs
  for (const [id, colour, hex, family] of [["ember-twill", "ember", "#e8962e", "orange"], ["caramel-cotton", "caramel", "#e4bf8e", "brown"]]) {
    const f = FABRICS.find((x) => x.id === id);
    assert.deepEqual(f.colours.map((c) => [c.id, c.hex, c.family]), [[colour, hex, family]]);
    assert.ok(!f.goodFor.includes("reversible"), id);
    for (const tag of f.goodFor) assert.ok(GOOD_FOR_LABELS[tag], `${id}: ${tag} is a shop tag`);
    assert.equal(p.checkStock({ fabricId: id, colourId: colour, metres: 1 }).available, true);
  }
  const ids = (criteria) => p.searchFabrics(criteria).fabrics.map((f) => f.id);
  assert.deepEqual(ids({ query: "ember" }), ["ember-twill"]);
  assert.ok(ids({ colour: "red" }).includes("oxblood-crepe"));
  assert.ok(ids({ colour: "oxblood" }).includes("oxblood-crepe"));
  assert.deepEqual(ids({ colour: "camel" }), ["wool-crepe"]);
  assert.ok(ids({ colour: "brown" }).includes("caramel-cotton") && ids({ colour: "brown" }).includes("wool-crepe"));
  for (const f of p.searchFabrics({ colour: "red" }).fabrics) assert.ok(f.colours.every((c) => c.family === "red" || /red/i.test(c.name)));
  for (const fam of ["red", "orange", "brown", "black"]) assert.ok(p.options().colourFamilies.includes(fam), fam);
  assert.equal(p.setFilters({ colourFamily: "orange" }).ok, true);
});

test("each capsule crepe says what it cuts, from metres worked out from the Studio's drafted patterns", async (t) => {
  const p = newPage();
  const byUid = Object.fromEntries(CAPSULE_CUTS.pieces.map((x) => [x.uid, x.metres]));
  assert.equal(CAPSULE_CUTS.widthCm, 150);
  assert.equal(CAPSULE_CUTS.pieces.length, 12);
  for (const f of FABRICS) {
    for (const cut of f.cuts || []) {
      assert.equal(cut.metres, Math.max(...cut.pieces.map((uid) => byUid[uid])), `${f.id}: ${cut.what}`);
      assert.equal(f.widthCm, CAPSULE_CUTS.widthCm);
    }
  }
  assert.deepEqual(FABRICS.filter((f) => f.cuts).map((f) => f.id), ["wool-crepe", "oxblood-crepe"]);
  // what the card and the assistant read
  const crepe = p.searchFabrics({ query: "wool crepe" }).fabrics.find((f) => f.id === "wool-crepe");
  assert.equal(crepe.cuts[0].text, "0.9 m: one crew top");
  assert.deepEqual(crepe.cuts.map((c) => c.text), ["0.9 m: one crew top", "0.7 m: a pair of long sleeves", "1 m: one mini, or one pair of shorts", "1.1 m: a midi length", "1.5 m: a pair of slim or wide legs"]);
  assert.deepEqual(p.searchFabrics({ query: "poplin" }).fabrics[0].cuts, []);
  assert.deepEqual(p.searchFabrics({ query: "crew top" }).fabrics.map((f) => f.id), ["wool-crepe"]);
  assert.deepEqual(p.searchFabrics({ query: "waistcoat" }).fabrics.map((f) => f.id), ["oxblood-crepe"]);
  // one face of the whole capsule is in stock in every colour, and the remnant covers its waistcoat
  for (const c of CAPSULE_CUTS.colours) {
    const lot = FABRICS.flatMap((f) => f.colours).find((x) => x.id === c.colourId);
    assert.ok(lot.stockMetres >= c.metres, `${c.name}: ${lot.stockMetres} m in stock for ${c.metres} m`);
  }
  // The pasted numbers are the drafted patterns' lays: worked out again here, every band A–F,
  // the largest kept (a face per piece, and one face of every piece in each colour laid together).
  const s = await studio(t);
  if (!s) return;
  const M = { bust: 87, waist: 65, hip: 93, hipDepth: 20, height: 175, upperArm: 30 };
  const drafts = (uids, band) => uids.map((uid) => {
    const piece = s.pieceByUid(uid);
    const r = s.draftModule(piece.kind, { measurements: M, fit: { mode: "band", band }, cut: piece.cut, drape: "medium" });
    assert.ok(r.ok, `${uid}: ${r.reason}`);
    return r.draft;
  });
  const most = (uids) => Math.max(...["A", "B", "C", "D", "E", "F"].map((band) =>
    s.estimateFabric({ drafts: drafts(uids, band) }, { fabricWidthCm: 150, directional: false }).recommendedMetres));
  assert.deepEqual(CAPSULE_CUTS.pieces.map((x) => x.uid), s.CAPSULE_PIECES.map((x) => x.uid));
  for (const x of CAPSULE_CUTS.pieces) assert.equal(x.metres, most([x.uid]), x.uid);
  for (const c of CAPSULE_CUTS.colours) {
    const uids = s.CAPSULE_PIECES.filter((x) => ["side1", "side2"].some((side) => STUDIO_COLOUR[x.faces[side].colour] === c.colourId)).map((x) => x.uid);
    assert.equal(c.metres, most(uids), c.name);
  }
});

test("search finds reversible pairs and origins", () => {
  const p = newPage();
  const rev = p.searchFabrics({ goodFor: "reversible" });
  assert.equal(rev.ok, true);
  assert.deepEqual(rev.fabrics.map((f) => f.id), ["wool-crepe", "oxblood-crepe"]);
  for (const f of rev.fabrics) {
    assert.equal(f.reversiblePair, true);
    assert.equal(f.deadstock, true);
    assert.ok(f.reversiblePairs.length > 0);
  }
  const crepe = rev.fabrics.find((f) => f.id === "wool-crepe");
  assert.deepEqual(crepe.reversiblePairs[0], {
    pairId: "pearl-ink", side: "side1", colourId: "pearl",
    pairsWith: { fabricId: "wool-crepe", fabricName: "Wool crepe", colourId: "ink", colourName: "Ink" },
    note: REVERSIBLE_PAIRS[0].note,
  });
  assert.deepEqual(crepe.reversiblePairs.map((x) => `${x.pairId}:${x.side}:${x.colourId}`),
    ["pearl-ink:side1:pearl", "pearl-ink:side2:ink", "ink-camel:side1:ink", "ink-camel:side2:camel", "camel-oxblood:side1:camel"]);
  const oxblood = rev.fabrics.find((f) => f.id === "oxblood-crepe");
  assert.deepEqual(oxblood.reversiblePairs.map((x) => x.side), ["side2"]);
  const poplin = p.searchFabrics({ query: "poplin" }).fabrics[0];
  assert.equal(poplin.reversiblePair, false);
  assert.deepEqual(poplin.reversiblePairs, []);
  assert.match(poplin.origin, /Lancashire/);
  assert.deepEqual(p.searchFabrics({ query: "reversible pair" }).fabrics.map((f) => f.id), rev.fabrics.map((f) => f.id));
  assert.deepEqual(p.searchFabrics({ query: "lancashire" }).fabrics.map((f) => f.id), ["cotton-poplin", "caramel-cotton"]);
  // Buying a pair is two ordinary basket lines.
  assert.equal(p.addToBasket({ fabricId: "wool-crepe", colourId: "camel", metres: 1 }).ok, true);
  assert.equal(p.addToBasket({ fabricId: "oxblood-crepe", colourId: "oxblood", metres: 1 }).ok, true);
  assert.equal(p.getState().basket.lines.length, 2);
  // Limited stock: no more than the lot.
  const over = p.checkStock({ fabricId: "oxblood-crepe", colourId: "oxblood", metres: 5 });
  assert.equal(over.ok, true);
  assert.equal(over.available, false);
});

test("getState is plain JSON with dates from the clock", () => {
  const s = newPage().getState();
  assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
  assert.equal(s.today.iso, "2026-11-28");
  assert.equal(s.today.label, "Saturday 28 November 2026"); // British order
  assert.equal(s.today.openingHours, "09:30–17:00");
  assert.equal(s.today.shopOpenNow, true);
  assert.equal(s.version, 0);
  assert.equal(s.basket.subtotal, "£0.00");
  assert.equal(s.shop.name, SHOP.name);
  assert.equal(s.latestOrder, null);
});

test("formatPence", () => {
  assert.equal(formatPence(0), "£0.00");
  assert.equal(formatPence(1250), "£12.50");
  assert.equal(formatPence(5), "£0.05");
  assert.equal(formatPence(123456), "£1,234.56");
});

test("searchFabrics filters", () => {
  const p = newPage();
  const all = p.searchFabrics();
  assert.equal(all.count, FABRICS.length);

  const nylon = p.searchFabrics({ fibre: "nylon" });
  assert.deepEqual(nylon.fabrics.map((f) => f.id), ["nylon-ripstop"]);

  // Free text ignores accents and case: shoppers and models type "crêpe" or "CREPE" for "crepe".
  const ids = (q) => p.searchFabrics({ query: q }).fabrics.map((f) => f.id);
  assert.ok(ids("crêpe").includes("wool-crepe"));
  assert.deepEqual(ids("crêpe"), ids("crepe"));
  assert.deepEqual(ids("MATTE WOOL CREPE"), ids("matte wool crêpe"));
  // The Studio's capsule words find the capsule's cloth.
  assert.deepEqual(ids("szugar capsule"), ["wool-crepe", "oxblood-crepe"]);

  const stretchy = p.searchFabrics({ stretch: true });
  assert.ok(stretchy.count >= 2 && stretchy.fabrics.every((f) => f.stretch));

  const dir = p.searchFabrics({ directional: true });
  assert.deepEqual(dir.fabrics.map((f) => f.id), ["cotton-velvet", "embroidered-crepe", "embroidered-silk", "printed-viscose"]); // a pile, or a pattern that has a right way up
  assert.ok(dir.fabrics.every((f) => f.directional));

  const wide = p.searchFabrics({ minWidthCm: 150 });
  assert.ok(wide.count > 0 && wide.fabrics.every((f) => f.widthCm >= 150));

  const cheap = p.searchFabrics({ maxPricePerMetre: 10 });
  assert.ok(cheap.count > 0 && cheap.fabrics.every((f) => f.pricePerMetre <= 10));

  const lining = p.searchFabrics({ goodFor: "lining" });
  assert.ok(lining.fabrics.some((f) => f.id === "cupro-lining"));
  assert.ok(lining.fabrics.every((f) => f.goodFor.includes("lining")));

  const green = p.searchFabrics({ colour: "green" });
  assert.ok(green.count > 0);
  for (const f of green.fabrics) assert.ok(f.colours.every((c) => c.family === "green" || /green/i.test(c.name)));

  const velvet = p.searchFabrics({ query: "velvet" });
  assert.deepEqual(velvet.fabrics.map((f) => f.id), ["cotton-velvet"]);

  const combo = p.searchFabrics({ query: "cotton", goodFor: "a-line", maxPricePerMetre: 12, stretch: false });
  assert.ok(combo.fabrics.every((f) => f.fibre === "Cotton" && f.goodFor.includes("a-line") && f.pricePerMetre <= 12));

  const plenty = p.searchFabrics({ fabricId: "x" });
  assert.equal(plenty.ok, false);
  assert.equal(plenty.field, "fabricId");

  const enough = p.searchFabrics({ minMetres: 20 });
  for (const f of enough.fabrics) assert.ok(f.colours.every((c) => c.stockMetres >= 20));

  const badTag = p.searchFabrics({ goodFor: "spacesuits" });
  assert.equal(badTag.ok, false);
  assert.equal(badTag.field, "goodFor");

  const badBool = p.searchFabrics({ stretch: "yes" });
  assert.equal(badBool.ok, false);
  assert.equal(badBool.field, "stretch");
});

test("cut-step and minimum-cut refusals", () => {
  const p = newPage();
  const before = snapshot(p);
  for (const metres of [1.25, 0.55, "2.05"]) {
    const r = p.addToBasket({ fabricId: "nylon-ripstop", colourId: "pearl", metres });
    assert.equal(r.ok, false);
    assert.equal(r.field, "metres");
    assert.match(r.reason, /0\.1 m steps/);
  }
  for (const metres of [0.4, 0.1, 0]) {
    const r = p.addToBasket({ fabricId: "nylon-ripstop", colourId: "pearl", metres });
    assert.equal(r.ok, false);
    assert.equal(r.field, "metres");
    assert.match(r.reason, /smallest cut is 0\.5 m/);
  }
  for (const metres of [-1, "lots", NaN, undefined]) {
    const r = p.addToBasket({ fabricId: "nylon-ripstop", colourId: "pearl", metres });
    assert.equal(r.ok, false);
    assert.equal(r.field, "metres");
  }
  const c = p.checkStock({ fabricId: "nylon-ripstop", colourId: "pearl", metres: 1.33 });
  assert.equal(c.ok, false);
  assert.equal(snapshot(p), before);
  // valid edge values
  assert.equal(validateMetres(0.5).ok, true);
  assert.equal(validateMetres("1.7").metres, 1.7);
  assert.equal(validateMetres(0.3 + 0.4).metres, 0.7); // float noise tolerated
});

test("unknown fabric and colour refusals", () => {
  const p = newPage();
  const before = snapshot(p);
  const a = p.addToBasket({ fabricId: "tweed", colourId: "x", metres: 1 });
  assert.deepEqual([a.ok, a.field], [false, "fabricId"]);
  const b = p.addToBasket({ fabricId: "nylon-ripstop", colourId: "purple", metres: 1 });
  assert.deepEqual([b.ok, b.field], [false, "colourId"]);
  assert.match(b.reason, /pearl/);
  assert.equal(snapshot(p), before);
});

test("checkStock is read-only and prices the cut", () => {
  const p = newPage();
  const before = snapshot(p);
  const ok = p.checkStock({ fabricId: "nylon-ripstop", colourId: "ice", metres: 1.5 });
  assert.equal(ok.ok, true);
  assert.equal(ok.available, true);
  assert.equal(ok.inStockMetres, 3.2);
  assert.equal(ok.price, "£24.00");
  assert.equal(ok.pricePence, 2400);
  const short = p.checkStock({ fabricId: "nylon-ripstop", colourId: "ice", metres: 3.3 });
  assert.equal(short.ok, true);
  assert.equal(short.available, false);
  assert.match(short.reason, /Only 3\.2 m/);
  assert.equal(snapshot(p), before);
});

test("stock limit refusal, including what is already in the basket", () => {
  const p = newPage();
  const over = p.addToBasket({ fabricId: "oxblood-crepe", colourId: "oxblood", metres: 1.3 }); // 1.2 m in stock
  assert.equal(over.ok, false);
  assert.equal(over.field, "metres");
  assert.match(over.reason, /Only 1\.2 m/);

  const out = p.addToBasket({ fabricId: "cotton-poplin", colourId: "coral", metres: 0.5 }); // 0 in stock
  assert.equal(out.ok, false);
  assert.match(out.reason, /out of stock/);

  assert.equal(p.addToBasket({ fabricId: "oxblood-crepe", colourId: "oxblood", metres: 0.7 }).ok, true);
  const before = snapshot(p);
  const more = p.addToBasket({ fabricId: "oxblood-crepe", colourId: "oxblood", metres: 0.6 });
  assert.equal(more.ok, false);
  assert.match(more.reason, /up to 0\.5 m more/);
  assert.equal(snapshot(p), before);
  assert.equal(p.addToBasket({ fabricId: "oxblood-crepe", colourId: "oxblood", metres: 0.5 }).ok, true);
  assert.equal(p.getState().basket.lines[0].metres, 1.2);
});

// SZUGAR Studio offers every fabric and colour here for any capsule piece (founder, 13 Dec 2026), and
// its assistant asks for them by these ids: every stocked colour can go in a bag, and a colour with
// none left is said to be on request, never added.
test("every stocked fabric and colour can go in the bag; out of stock is on request", () => {
  let stocked = 0;
  for (const f of FABRICS) {
    for (const c of f.colours) {
      const p = newPage();
      const args = { fabricId: f.id, colourId: c.id, metres: 0.5 };
      const check = p.checkStock(args);
      assert.equal(check.ok, true, `${f.id} ${c.id}`);
      if (c.stockMetres >= SHOP.cutting.minCutMetres) {
        stocked += 1;
        assert.equal(check.available, true, `${f.id} ${c.id}`);
        assert.ok(!("onRequest" in check));
        const added = p.addToBasket(args);
        assert.equal(added.ok, true, `${f.id} ${c.id}: ${added.reason}`);
        assert.deepEqual([added.line.fabricId, added.line.colourId, added.line.metres], [f.id, c.id, 0.5]);
      } else {
        const before = snapshot(p);
        assert.deepEqual([check.available, check.onRequest], [false, true]);
        assert.match(check.reason, /out of stock: on request, so ask the shop for it \(hello@remnantroom\.example\)\. It cannot go in a bag\./);
        const out = p.addToBasket(args);
        assert.equal(out.ok, false);
        assert.equal(out.reason, check.reason);
        assert.equal(snapshot(p), before, "an on-request colour changed the bag");
      }
    }
  }
  assert.equal(stocked, 59); // 60 colours, only Coral cotton poplin is out
  // the catalogue a search returns marks it too, so an assistant can say so before asking
  const poplin = newPage().searchFabrics({ query: "poplin" }).fabrics[0];
  assert.deepEqual(poplin.colours.filter((c) => c.onRequest).map((c) => c.id), ["coral"]);
});

test("a basket link says what the basket should hold: it never adds a cut twice", () => {
  const p = newPage();
  const link = "#basket=cotton-poplin:navy:2.2";
  assert.deepEqual(p.addLinesFromLink(link).added.map((l) => l.metres), [2.2]);
  // Opening it again, or after the basket window saved the cut, adds nothing.
  const again = p.addLinesFromLink(link);
  assert.deepEqual([again.added.length, again.already.map((l) => l.metres)], [0, [2.2]]);
  assert.equal(p.getState().basket.lines[0].metres, 2.2);
  // A link asking for more lengthens the cut by the difference, even below the smallest
  // cut. The result says the cut's new length and what it was, never "0.2 m" (shorter
  // than the 0.5 m smallest cut).
  const more = p.addLinesFromLink("#basket=cotton-poplin:navy:2.4");
  assert.deepEqual(more.added.map((l) => [l.metres, l.lengthenedFromMetres]), [[2.4, 2.2]]);
  assert.equal(p.getState().basket.lines[0].metres, 2.4);
  // A cut named twice is one cut with the metres added up, reported once.
  const twice = newPage();
  const r = twice.addLinesFromLink("#basket=cupro-lining:ivory:0.5,cupro-lining:ivory:0.5");
  assert.deepEqual([r.added.map((l) => l.metres), r.already.length], [[1], 0]);
  assert.equal(twice.getState().basket.lines[0].metres, 1);
  // A line that can't be cut is still refused with the page's own reason.
  const bad = newPage().addLinesFromLink("#basket=nylon-ripstop:graphite:1.25");
  assert.match(bad.skipped[0].reason, /0\.1 m steps/);
});

test("a cut named twice that is too long in all still adds its first part", () => {
  // the Oxblood remnant has 1.2 m: two 0.7 m parts are 1.4 m together. The first is
  // added; the second is skipped as the link wrote it, never as a 1.4 m line.
  const p = newPage();
  const r = p.addLinesFromLink("#basket=oxblood-crepe:oxblood:0.7,oxblood-crepe:oxblood:0.7,cotton-poplin:navy:1");
  assert.deepEqual(r.added.map((l) => [l.fabricId, l.metres]), [["oxblood-crepe", 0.7], ["cotton-poplin", 1]]);
  assert.deepEqual(r.skipped.map((s) => s.line), ["oxblood-crepe:oxblood:0.7"]);
  assert.match(r.skipped[0].reason, /you already have 0\.7 m in your bag, so only 0\.5 m more can be added/);
  for (const s of r.skipped) assert.doesNotMatch(`${s.line} ${s.reason}`, /1\.4/);
  assert.equal(p.getState().basket.lines[0].metres, 0.7);
  // Opened again: the 0.7 m is already there, and the second part is still skipped.
  const again = p.addLinesFromLink("#basket=oxblood-crepe:oxblood:0.7,oxblood-crepe:oxblood:0.7");
  assert.deepEqual([again.added.length, again.already.map((l) => l.metres), again.skipped.map((s) => s.line)], [0, [0.7], ["oxblood-crepe:oxblood:0.7"]]);
});

test("each unreadable part of a basket link gets its own reason, worked out before it is shortened", () => {
  const enc = (text) => [...text].map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join("");
  // 20 good lines, then a 21st written in percent codes (over 80 characters long).
  const good = Array.from({ length: 20 }, (_, i) => `cotton-poplin:navy:${(i % 9) + 1}`);
  const long = `${enc("silk-crepe-de-chine")}:${enc("ivory")}:${enc("1.5")}`;
  assert.ok(long.length > 80);
  const parsed = parseBasketHash(`#basket=${[...good, long].join(",")}`);
  assert.equal(parsed.lines.length, 20);
  assert.deepEqual(parsed.problems, [{ line: "silk-crepe-de-chine:ivory:1.5", reason: "A bag link carries at most 20 lines, so this one was left out." }]);
  const cases = {
    "cotton%2Dpoplin:navy:x": /metres in this part of the link must be a number/,
    "cotton-poplin%3Anavy:1": /isn't a bag line/,
    "%E0%A4%A:navy:1": /broken % code/,
    "COTTON:navy:1": /no valid fabric or colour id/,
  };
  for (const [part, reason] of Object.entries(cases)) {
    const r = parseBasketHash(`#basket=${part}`);
    assert.equal(r.problems.length, 1, part);
    assert.match(r.problems[0].reason, reason, part);
    assert.match(basketLinkProblem(part), reason, part);
  }
  // A percent-encoded line that is fine is read like any other.
  assert.deepEqual(parseBasketHash(`#basket=${long}`).lines, [{ fabricId: "silk-crepe-de-chine", colourId: "ivory", metres: 1.5 }]);
});

test("basket maths in pence across several lines", () => {
  const p = newPage();
  // 8.50/m x 1.3 = 11.05 ; 34.00/m x 0.7 = 23.80 ; 12.00/m x 2.1 = 25.20 ; 9.50/m x 0.9 = 8.55
  assert.equal(p.addToBasket({ fabricId: "viscose-challis", colourId: "teal", metres: 1.3 }).ok, true);
  assert.equal(p.addToBasket({ fabricId: "silk-crepe-de-chine", colourId: "ivory", metres: 0.7 }).ok, true);
  assert.equal(p.addToBasket({ fabricId: "ponte-roma", colourId: "navy", metres: 2.1 }).ok, true);
  const r = p.addToBasket({ fabricId: "cotton-poplin", colourId: "navy", metres: 0.9 });
  assert.equal(r.ok, true);
  const b = p.getState().basket;
  assert.deepEqual(b.lines.map((l) => l.lineTotalPence), [1105, 2380, 2520, 855]);
  assert.deepEqual(b.lines.map((l) => l.lineTotal), ["£11.05", "£23.80", "£25.20", "£8.55"]);
  assert.equal(b.subtotalPence, 6860);
  assert.equal(b.subtotal, "£68.60");
  assert.equal(b.totalMetres, 5);
  assert.equal(b.lineCount, 4);
  // adding to an existing line merges, 0.1 + 0.2 style float noise does not creep in
  p.addToBasket({ fabricId: "viscose-challis", colourId: "teal", metres: 0.7 });
  const b2 = p.getState().basket;
  assert.equal(b2.lineCount, 4);
  assert.equal(b2.lines[0].metres, 2);
  assert.equal(b2.lines[0].lineTotalPence, 1700);
});

test("version increments on every basket change only", () => {
  const p = newPage();
  assert.equal(p.getState().version, 0);
  p.addToBasket({ fabricId: "cotton-drill", colourId: "stone", metres: 1 });
  assert.equal(p.getState().version, 1);
  p.addToBasket({ fabricId: "cotton-drill", colourId: "stone", metres: 0.33 }); // refused
  p.searchFabrics({ query: "drill" });
  p.checkStock({ fabricId: "cotton-drill", colourId: "stone", metres: 1 });
  p.setFilters({ query: "drill" });
  assert.equal(p.getState().version, 1);
  p.setBasketMetres([{ fabricId: "cotton-drill", colourId: "stone", metres: 1 }]); // no change
  assert.equal(p.getState().version, 1);
  p.setBasketMetres([{ fabricId: "cotton-drill", colourId: "stone", metres: 2 }]);
  assert.equal(p.getState().version, 2);
});

test("setBasketMetres is all-or-nothing and 0 removes", () => {
  const p = newPage();
  p.addToBasket({ fabricId: "cotton-drill", colourId: "stone", metres: 1 });
  p.addToBasket({ fabricId: "rigid-denim", colourId: "indigo", metres: 2 });
  const before = snapshot(p);

  const badStep = p.setBasketMetres([
    { fabricId: "cotton-drill", colourId: "stone", metres: 3 },
    { fabricId: "rigid-denim", colourId: "indigo", metres: 1.55 },
  ]);
  assert.equal(badStep.ok, false);
  assert.equal(badStep.field, "lines[1].metres");
  assert.equal(snapshot(p), before);

  const badStock = p.setBasketMetres([
    { fabricId: "cotton-drill", colourId: "stone", metres: 0 },
    { fabricId: "rigid-denim", colourId: "black", metres: 7 }, // 6.3 in stock
  ]);
  assert.equal(badStock.ok, false);
  assert.equal(badStock.field, "lines[1].metres");
  assert.equal(snapshot(p), before);

  const badId = p.setBasketMetres([
    { fabricId: "cotton-drill", colourId: "stone", metres: 0 },
    { fabricId: "nope", colourId: "x", metres: 1 },
  ]);
  assert.equal(badId.field, "lines[1].fabricId");
  assert.equal(snapshot(p), before);

  const dup = p.setBasketMetres([
    { fabricId: "cotton-drill", colourId: "stone", metres: 1 },
    { fabricId: "cotton-drill", colourId: "stone", metres: 2 },
  ]);
  assert.equal(dup.ok, false);
  assert.equal(snapshot(p), before);

  assert.equal(p.setBasketMetres([]).ok, false);
  assert.equal(p.setBasketMetres("x").ok, false);
  assert.equal(snapshot(p), before);

  const good = p.setBasketMetres([
    { fabricId: "cotton-drill", colourId: "stone", metres: 0 },
    { fabricId: "rigid-denim", colourId: "indigo", metres: 2.5 },
    { fabricId: "cotton-velvet", colourId: "emerald", metres: 1.1 },
  ]);
  assert.equal(good.ok, true);
  const b = p.getState().basket;
  assert.deepEqual(b.lines.map((l) => [l.fabricId, l.metres]), [["rigid-denim", 2.5], ["cotton-velvet", 1.1]]);
  // 14.50 x 2.5 = 36.25 ; 22.00 x 1.1 = 24.20
  assert.equal(b.subtotalPence, 6045);
});

test("checkOrder is read-only and refuses bad details", () => {
  const p = newPage();
  const empty = p.checkOrder({ ...ORDER, expectedVersion: 0 });
  assert.deepEqual([empty.ok, empty.field], [false, "basket"]);
  p.addToBasket({ fabricId: "cotton-chambray", colourId: "sky", metres: 2 });
  const v = p.getState().version;
  const before = snapshot(p);
  assert.equal(p.checkOrder({ ...ORDER, name: "", expectedVersion: v }).field, "name");
  assert.equal(p.checkOrder({ ...ORDER, email: "not-an-email", expectedVersion: v }).field, "email");
  assert.equal(p.checkOrder({ ...ORDER, fulfilment: "drone", expectedVersion: v }).field, "fulfilment");
  assert.equal(p.checkOrder({ ...ORDER, fulfilment: "post", address: "", expectedVersion: v }).field, "address");
  // A posted order needs a UK postcode, and the shop says so plainly.
  const noPostcode = p.checkOrder({ ...ORDER, fulfilment: "post", address: "1 Bobbin Row, Hollowmere", expectedVersion: v });
  assert.deepEqual([noPostcode.ok, noPostcode.field], [false, "address"]);
  assert.equal(noPostcode.reason, "Please add the postcode to the address, like LS1 4AP.");
  // A no-break space between the two halves, as some phones type it, is still a postcode.
  assert.equal(p.checkOrder({ ...ORDER, fulfilment: "post", address: "1 Bobbin Row, Hollowmere HM4\u00a01AA", expectedVersion: v }).ok, true);
  for (const good of ["1 Bobbin Row, Hollowmere HM4 1AA", "10 High St, London sw1a2aa", "Flat 2, Leeds LS1 4AP", "Flat 2, Leeds LS1  4AP", "Flat 2, Leeds LS1\u00a04AP", "Flat 2, Leeds\u00a0LS1\u202f4AP"]) {
    assert.equal(UK_POSTCODE_RE.test(good), true, good);
  }
  for (const bad of ["1 Bobbin Row, Hollowmere", "12 High Street, Leeds 12345", "HM4 1CA Road"]) {
    assert.equal(UK_POSTCODE_RE.test(bad), false, bad);
  }
  assert.equal(p.checkOrder({ ...ORDER }).field, "expectedVersion");
  assert.equal(p.checkOrder({ ...ORDER, expectedVersion: v, card: "1234" }).field, "card");
  const ok = p.checkOrder({ ...ORDER, fulfilment: "post", address: "1 Bobbin Row, Hollowmere HM4 1AA", expectedVersion: v });
  assert.equal(ok.ok, true);
  assert.equal(ok.subtotal, "£21.00");
  assert.equal(ok.delivery, "£3.95");
  assert.equal(ok.total, "£24.95");
  assert.equal(snapshot(p), before);
});

test("stale expectedVersion is refused (older and newer) and changes nothing", () => {
  const p = newPage();
  p.addToBasket({ fabricId: "cotton-poplin", colourId: "navy", metres: 1 });
  const reviewed = p.getState().version;
  p.setBasketMetres([{ fabricId: "cotton-poplin", colourId: "navy", metres: 1.5 }]);
  const before = snapshot(p);

  const older = p.placeDemoOrder({ ...ORDER, expectedVersion: reviewed });
  assert.equal(older.ok, false);
  assert.equal(older.field, "expectedVersion");
  assert.match(older.reason, /changed/);
  assert.equal(snapshot(p), before);

  const newer = p.placeDemoOrder({ ...ORDER, expectedVersion: p.getState().version + 1 });
  assert.equal(newer.ok, false);
  assert.equal(newer.field, "expectedVersion");
  assert.equal(snapshot(p), before);

  const ok = p.placeDemoOrder({ ...ORDER, expectedVersion: p.getState().version });
  assert.equal(ok.ok, true);
});

test("placing an order decreases stock, empties the basket and records the order", () => {
  const p = newPage();
  const stock = (f, c) => p.getState().catalogue.find((x) => x.id === f).colours.find((x) => x.id === c).stockMetres;
  assert.equal(stock("wool-crepe", "pearl"), 9.5);
  assert.equal(stock("ponte-roma", "plum"), 5.4);
  p.addToBasket({ fabricId: "wool-crepe", colourId: "pearl", metres: 1.7 });
  p.addToBasket({ fabricId: "ponte-roma", colourId: "plum", metres: 5.4 });
  const v = p.getState().version;
  const r = p.placeDemoOrder({ ...ORDER, fulfilment: "post", address: "3 Hem Street, Hollowmere HM4 3BB", expectedVersion: v });
  assert.equal(r.ok, true);
  assert.match(r.order.orderNumber, /^RR-261128-\d{4}$/);
  assert.match(r.order.demo, /no payment taken/);
  // 28.00 x 1.7 = 47.60 ; 12.00 x 5.4 = 64.80 ; subtotal 112.40 > 60 so post is free
  assert.equal(r.order.subtotal, "£112.40");
  assert.equal(r.order.deliveryPence, 0);
  assert.equal(r.order.total, "£112.40");
  assert.equal(stock("wool-crepe", "pearl"), 7.8);
  assert.equal(stock("ponte-roma", "plum"), 0);
  const s = p.getState();
  assert.equal(s.basket.lineCount, 0);
  assert.equal(s.version, v + 1);
  assert.equal(s.latestOrder.orderNumber, r.order.orderNumber);
  // the sold-out colour can't be added again
  assert.equal(p.addToBasket({ fabricId: "ponte-roma", colourId: "plum", metres: 0.5 }).ok, false);
  // a second order gets a new number; placing again with an empty basket is refused
  assert.equal(p.placeDemoOrder({ ...ORDER, expectedVersion: s.version }).field, "basket");
  // the shared catalogue data itself is never mutated
  assert.equal(FABRICS.find((f) => f.id === "ponte-roma").colours.find((c) => c.id === "plum").stockMetres, 5.4);
});

test("setFilters drives the visible list and refuses unknown values", () => {
  const p = newPage();
  const r = p.setFilters({ fibre: "Wool" });
  assert.equal(r.ok, true);
  assert.deepEqual(p.getState().visibleFabricIds, ["wool-crepe", "oxblood-crepe", "embroidered-crepe"]);
  const bad = p.setFilters({ colourFamily: "chartreuse" });
  assert.deepEqual([bad.ok, bad.field], [false, "colourFamily"]);
  assert.equal(p.getState().filters.fibre, "Wool");
  p.setFilters({ fibre: "", colourFamily: "green", minWidthCm: 150 });
  const s = p.getState();
  assert.ok(s.visibleFabricIds.length > 0);
  for (const id of s.visibleFabricIds) assert.ok(FABRICS.find((f) => f.id === id).widthCm >= 150);
});

test("subscribers hear about changes", () => {
  const p = newPage();
  const heard = [];
  p.subscribe((k) => heard.push(k));
  p.addToBasket({ fabricId: "cotton-drill", colourId: "stone", metres: 1 });
  p.addToBasket({ fabricId: "cotton-drill", colourId: "stone", metres: 0.05 });
  p.setFilters({ query: "denim" });
  p.placeDemoOrder({ ...ORDER, expectedVersion: p.getState().version });
  assert.deepEqual(heard, ["basket", "filters", "order"]);
});

test("a saved basket comes back whole: every cut the basket took is read back", () => {
  const items = new Map();
  const storage = { getItem: (k) => (items.has(k) ? items.get(k) : null), setItem: (k, v) => items.set(k, String(v)), removeItem: (k) => items.delete(k) };
  const page = new ShopPage({ store: new BasketStore(storage) });
  let added = 0;
  let refusal = null;
  for (const fabric of FABRICS) {
    for (const colour of fabric.colours) {
      if (colour.stockMetres < 1) continue;
      const r = page.addToBasket({ fabricId: fabric.id, colourId: colour.id, metres: 0.5 });
      if (r.ok) added += 1; else if (/at most \d+ different cuts/.test(r.reason)) { refusal = r; break; }
    }
    if (refusal) break;
  }
  assert.ok(added > 20, "The test needs more cuts than a basket link carries.");
  const again = new ShopPage({ store: new BasketStore(storage) });
  assert.equal(again.basketSummary().lines.length, page.basketSummary().lines.length);
});

// ---------- page styles ----------

const CSS = await readFile(new URL("../styles.css", import.meta.url), "utf8");

/** WCAG contrast of two "#rrggbb" or [r, g, b] colours. */
function contrast(a, b) {
  const rgb = (c) => (Array.isArray(c) ? c : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  const lum = (c) => {
    const [r, g, bl] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

test("muted text keeps 4.5:1 where the background's grid lines cross", () => {
  const token = (name) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "i").exec(CSS)[1];
  // Any line layers on the body, each rgba(r, g, b, a), drawn over --ground. Since the studio
  // line (css/base.css) the ground is flat ivory with no grid, so there are none; the checks
  // below still hold the muted text to the old darkest crossing as well.
  const body = /body \{[^}]*\}/.exec(CSS)[0];
  const layers = [...body.matchAll(/rgba\((\d+), (\d+), (\d+), ([.\d]+)\)/g)].map((m) => m.slice(1).map(Number));
  assert.equal(layers.length, 0, "The body's ground is flat: no grid layers.");
  let bg = [1, 3, 5].map((i) => parseInt(token("ground").slice(i, i + 2), 16));
  for (const [r, g, b, a] of layers) bg = bg.map((v, i) => v * (1 - a) + [r, g, b][i] * a);
  // Drawn at 1x, 2x and 3x, the darkest crossing comes out a shade darker than this blend
  // (220, 224, 226 measured in Chromium), so ask for 5:1 on the blend and 4.5:1 there.
  for (const name of ["ink-3", "ink-2", "accent-ink"]) {
    assert.ok(contrast(token(name), bg) >= 5, `--${name} on the crossed lines: ${contrast(token(name), bg).toFixed(2)}:1`);
    assert.ok(contrast(token(name), [220, 224, 226]) >= 4.5, `--${name} on the darkest crossing drawn`);
  }
  // The chat's muted text sits on the message background too.
  const muted = /--ns-muted:\s*(#[0-9a-f]{6})/i.exec(CSS)[1];
  assert.ok(contrast(muted, token("ground-2")) >= 4.5);
});

test("phones reach every section from the footer and the bottom bar, and reduced motion stops every animation", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  // Below 900px the header is one row (name, bag and Ask); the section links leave it.
  assert.match(CSS, /\.site-nav \{ display: flex;/);
  assert.match(CSS, /@media \(max-width: 899\.98px\) \{ \.site-nav \{ display: none; \} \}/);
  // ...and stay one tap away: the footer's "Shop info" links every section, the header
  // always holds Ask (it opens the assistant sheet), and the bottom bar (after <main>) holds the bag.
  const foot = /<nav class="foot-nav" aria-label="Shop info">([\s\S]*?)<\/nav>/.exec(html);
  assert.ok(foot, "The footer has no Shop info links.");
  for (const id of ["fabrics", "basket", "policies", "assistant"]) assert.match(foot[1], new RegExp(`href="#${id}"`));
  assert.ok(html.indexOf('id="action-bar"') > html.indexOf("</main>"), "The bottom bar comes after <main>.");
  assert.match(html, /<button type="button" class="ask-btn" id="ask-open" data-ux-ask aria-controls="assistant">Ask<\/button>/);
  assert.match(CSS, /\.ask-btn \{/);
  assert.doesNotMatch(CSS, /\.ask-btn[^{]*\{[^}]*display: none/, "Ask never leaves the header.");
  // The sticky header is at most 64px on phones, and anchors clear it.
  assert.match(CSS, /--head-h: 64px;/);
  assert.match(CSS, /scroll-padding-top: calc\(var\(--head-h\) \+ 8px\)/);
  // The runtime adds its spinner and pulsing dots to the page; the page's rule stops them.
  const reduce = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(CSS)[1];
  assert.match(reduce, /\*, \*::before, \*::after \{[^}]*animation-duration: \.01ms !important; animation-iteration-count: 1 !important;/);
});

test("the README names no absolute path from the machine it was written on", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  assert.doesNotMatch(readme, /\/home\/|\/root\/|\/Users\/|[A-Z]:\\/);
});

test("addPair adds the same length of both sides of a reversible pair, or nothing", () => {
  const p = newPage();
  const r = p.addPair({ pairId: "ink-camel", metres: 1 });
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.message, "Added 1 m of each: Wool crepe in Ink and Wool crepe in Camel. Bag: 2 lines, £56.00.");
  assert.deepEqual(p.getState().basket.lines.map((l) => [l.fabricId, l.colourId, l.metres]),
    [["wool-crepe", "ink", 1], ["wool-crepe", "camel", 1]]);
  assert.equal(r.version, p.getState().version);
  // refusals change nothing
  const before = JSON.stringify(p.getState().basket);
  assert.equal(p.addPair({ pairId: "nope", metres: 1 }).reason, `There's no reversible pair "nope" in this shop.`);
  assert.equal(p.addPair({ pairId: "camel-oxblood", metres: 0.55 }).ok, false);
  const short = p.addPair({ pairId: "camel-oxblood", metres: 1.3 }); // 1.2 m of the Oxblood side left
  assert.equal(short.ok, false);
  assert.match(short.reason, /Oxblood crepe/);
  assert.equal(JSON.stringify(p.getState().basket), before);
  // every pair in the catalogue can be added
  for (const pair of REVERSIBLE_PAIRS) assert.equal(newPage().addPair({ pairId: pair.id, metres: 0.5 }).ok, true, pair.id);
});

test("the shop's sources carry none of the retired collection's words: metallic foils, films or the old hero (runtime excluded)", async () => {
  const { readdir } = await import("node:fs/promises");
  const root = new URL("../", import.meta.url);
  // built from parts, so this file does not match itself
  const banned = new RegExp(["chr" + "ome", "ho" + "lo", "lo" + "de", "th" + "orn", "mer" + "cury", "gaunt" + "let", "para" + "chute", "\\blam" + "[eé]\\b"].join("|"), "i");
  const skip = new Set(["runtime", "fonts", "node_modules", "img"]);
  const found = [];
  async function walk(dir, rel) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const url = new URL(entry.name + (entry.isDirectory() ? "/" : ""), dir);
      if (entry.isDirectory()) { await walk(url, `${rel}${entry.name}/`); continue; }
      if (!/\.(m?js|json|html|css|hocon|md|txt|svg)$|^_headers$/.test(entry.name)) continue;
      const text = await readFile(url, "utf8");
      text.split("\n").forEach((line, i) => { if (banned.test(line)) found.push(`${rel}${entry.name}:${i + 1}: ${line.trim().slice(0, 80)}`); });
    }
  }
  await walk(root, "");
  assert.deepEqual(found, []);
});

test("every fabric has a photographed texture, one small picture per stocked colour, and a credit", async () => {
  const { readFileSync, existsSync, statSync } = await import("node:fs");
  const dir = new URL("../media/cloth/", import.meta.url);
  const credits = readFileSync(new URL("CREDITS.md", dir), "utf8");
  for (const f of FABRICS) {
    assert.match(String(f.texture), /^[a-z0-9-]+$/, `${f.id}: texture`);
    assert.ok(credits.includes(`| ${f.texture.replace(/-/g, "_")} |`), `${f.id}: ${f.texture} is credited`);
    for (const c of f.colours) {
      const file = new URL(`${f.id}--${c.id}.webp`, dir);
      assert.ok(existsSync(file), `${f.id}--${c.id}.webp`);
      assert.ok(statSync(file).size <= 40 * 1024, `${f.id}--${c.id}.webp is small`);
    }
  }
});

test("suggest_offcut_makes: real offcuts from the Studio's sample give makes that fit, with cut lists; scraps get the charity trims", async () => {
  const { suggestOffcutMakes, piecesFit, OFFCUT_MAKES } = await import("../js/offcuts.js");
  const { StudioPage } = await import("../../studio/js/app.js");
  const { ReferenceStore } = await import("../../studio/js/references.js");
  const { SiteActions: StudioActions } = await import("../../studio/site-actions.js");
  const studio = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
  assert.equal(studio.loadSample("capsule").ok, true);
  const state = StudioActions.tools(studio).get_studio_state.execute({});
  const offcuts = state.fabric.leftovers.offcutsCm.map(([widthCm, lengthCm]) => ({ widthCm, lengthCm }));
  assert.ok(offcuts.length >= 2, "the Studio lists its separate offcuts");
  const r = suggestOffcutMakes({ offcuts, fabric: "wool crepe, Ink" });
  assert.equal(r.ok, true);
  assert.ok(r.makes.length >= 1, "something fits the sample's offcuts");
  assert.ok(r.makes.some((m) => m.id === state.fabric.leftovers.charityItem), "the Studio's own idea is among them");
  for (const m of r.makes) {
    const way = OFFCUT_MAKES.find((x) => x.id === m.id).ways.find((w) => w.length === m.cut.length && w.every(([, a, b, n], i) => m.cut[i].widthCm === a && m.cut[i].lengthCm === b && m.cut[i].count === n));
    assert.ok(way && piecesFit(offcuts.map((o) => [o.widthCm, o.lengthCm]), way), `${m.id} really fits`);
  }
  assert.equal(r.charityTrims, SHOP.charityTrims);
  const scraps = suggestOffcutMakes({ offcuts: [{ widthCm: 5, lengthCm: 5 }] });
  assert.deepEqual(scraps.makes, []);
  assert.match(scraps.note, /charity sewing groups/);
  assert.equal(suggestOffcutMakes({ offcuts: [] }).ok, false);
  assert.equal(piecesFit([[40, 90]], [["a", 40, 90, 1], ["b", 8, 60, 2]]), false, "no room left for the straps");
  assert.equal(piecesFit([[56, 90]], [["a", 40, 90, 1], ["b", 8, 60, 2]]), true);
});
