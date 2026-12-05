// Checks this SZUGAR designer shop's own rules: the catalogue against the SZUGAR Fit
// Standard, the public catalogue.json, the search, the piece check, the bag, the bag link
// and the demo checkout. The same file runs in every designer site (designers/sync.mjs
// copies it), so it reads the expected values from the site's own catalogue.
// Run from the repository root: node --test "designers/<site>/tests/*.test.mjs"
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  BAND_IDS, BagStore, CAPSULE_BASES, CAPSULE_TAGS, DesignerShopPage, KINDS, KIND_GROUPS, MAX_QUANTITY, MTM, arrivalFit, arrivalText, bagHash, bagLinkProblem, catalogueProblems, deliveryLine,
  fitsLine, formatPrice, groupOfKind, imageSrcset, joinOf, madeToMeasureJoinText, parseArrival, parseBagHash, publicCatalogue, reversesText, safeBack,
} from "../js/shop.js";
import { STUDIO } from "../js/collective.js";
import { PIECES, SHOP } from "../js/catalogue.js";
import { MODULE_KINDS, bandFor, joinCircumference } from "../js/standard.js";

const NOW = () => new Date(2026, 10, 28, 11, 15);
const fresh = () => new DesignerShopPage({ now: NOW });
const pence = (p) => `£${Math.floor(p / 100).toLocaleString("en-GB")}.${String(p % 100).padStart(2, "0")}`;
const valid = { name: "Sam Lee", email: "sam@example.com", fulfilment: "post", address: "2 Test Road, Leeds LS1 1AA" };

/** The first piece and band matching a stock test. */
function find(test) {
  for (const piece of PIECES) {
    for (const band of BAND_IDS) {
      if (test(piece.bands[band].stock)) return { piece, band };
    }
  }
  throw new Error("No piece matches.");
}

test("the catalogue follows the SZUGAR Fit Standard and the price rules", () => {
  assert.deepEqual(catalogueProblems(), []);
  // A designer makes add-ons for the SZUGAR capsule (BUILD-CAPSULE §1.9 item 7): a small run of
  // one or two kinds, each of which zips onto a capsule base.
  assert.ok(PIECES.length >= 5 && PIECES.length <= 10, `${PIECES.length} pieces; the collective asks for 5 to 10.`);
  for (const kind of new Set(PIECES.map((p) => p.kind))) {
    assert.ok(KINDS[kind], `${kind} is a kind the shop knows`);
    assert.ok(CAPSULE_TAGS[kind], `${kind} zips onto a SZUGAR capsule base`);
  }
  for (const p of PIECES) {
    const base = MODULE_KINDS[p.kind].role === "base";
    for (const band of BAND_IDS) {
      const price = p.bands[band].priceGBP;
      assert.ok(base ? price >= 120 && price <= 260 : price >= 60 && price <= 140, `${p.id} band ${band} costs £${price}.`);
    }
    assert.equal(p.madeToMeasure.priceGBP, p.bands.C.priceGBP + 40, `${p.id}: made to measure is £40 more.`);
    assert.ok([2, 3].includes(p.madeToMeasure.weeks));
    assert.ok(BAND_IDS.some((b) => p.bands[b].stock > 0), `${p.id} is sold out everywhere.`);
  }
  // Some band is sold out somewhere, so the sold-out rules are exercised.
  assert.ok(PIECES.some((p) => BAND_IDS.some((b) => p.bands[b].stock === 0)));
});

test("catalogue.json is the published catalogue, written from js/catalogue.js", async () => {
  const published = JSON.parse(await readFile(new URL("../catalogue.json", import.meta.url), "utf8"));
  assert.deepEqual(published, publicCatalogue(), "Run node designers/sync.mjs to rewrite catalogue.json.");
  assert.equal(published.standardVersion, "0.2");
  assert.deepEqual(Object.keys(published.designer), ["id", "name", "tagline", "origin", "network"]);
  const keys = ["id", "name", "kind", "options", "faces", "bands", "madeToMeasure", "description"];
  for (const piece of published.pieces) {
    // Optional keys come in groups and in this order: the cut; the capsule piece it is cut like
    // with its tag and whether it is a colourway; the picture (image, then imageAlt).
    const want = [...keys, ...("cut" in piece ? ["cut"] : []), ...("capsule" in piece ? ["capsule", "capsuleFit", "colourway"] : []),
      ...("image" in piece || "imageAlt" in piece ? ["image", "imageAlt"] : [])];
    assert.deepEqual(Object.keys(piece), want, piece.id);
  }
});

test("each piece picture is a 400 px WebP under brand/pieces/ with an 800 px one beside it, and words for it", () => {
  for (const p of PIECES.filter((x) => x.image)) {
    assert.match(p.image, /^brand\/pieces\/[a-z0-9-]+-400\.webp$/, p.id);
    for (const w of [400, 800]) {
      const file = new URL(`../${p.image.replace(/-400\.webp$/, `-${w}.webp`)}`, import.meta.url);
      assert.ok(existsSync(file), `${p.id}: ${w} px picture is missing`);
    }
    assert.ok(p.imageAlt.includes(p.name), `${p.id}: the words name the piece`);
    assert.equal(imageSrcset(p.image), `${p.image} 400w, ${p.image.replace("-400.webp", "-800.webp")} 800w`);
  }
  // Both keys, or neither; and a picture must be a piece picture.
  const one = PIECES[0];
  const without = { ...one, image: undefined, imageAlt: undefined };
  delete without.image;
  delete without.imageAlt;
  assert.deepEqual(catalogueProblems([without]), []);
  assert.match(catalogueProblems([{ ...without, image: `brand/pieces/${one.id}-400.webp` }]).join(" "), /image and imageAlt go together/);
  assert.match(catalogueProblems([{ ...without, image: "https://example.com/x.webp", imageAlt: "A picture of the piece." }]).join(" "), /brand\/pieces/);
});

test("a card's one compatibility line is short; check_piece keeps the long sentence for the agents", () => {
  const page = fresh();
  for (const p of PIECES) {
    const base = MODULE_KINDS[p.kind].role === "base";
    const plain = fitsLine(p.kind);
    assert.match(plain, base ? /^Joins any [a-z ]+$/ : /^Zips onto any [a-z ]+$/, plain);
    assert.ok(plain.includes(KINDS[p.kind].partner.split(" ")[0]), plain);
    assert.equal(fitsLine(p.kind, "C"), plain.replace(" any ", " any band C "));
    assert.equal(fitsLine(p.kind, MTM), plain, "made to measure has no band to name");
    // the agents' answer is unchanged, word for word
    assert.match(page.checkPiece({ pieceId: p.id, madeToMeasure: true }).fits, /^Fits any SZUGAR .+ of the same band at the .+ join/);
  }
  assert.equal(fitsLine("skirt-base"), "Joins any skirt length");
  assert.equal(fitsLine("skirt-length", "C"), "Zips onto any band C skirt base");
  assert.equal(fitsLine("bodice"), "Joins any sleeves");
  assert.equal(fitsLine("trouser-leg"), "Zips onto any shorts base");
});

test("the face caption names the second face, and prices drop trailing zeros", () => {
  for (const p of PIECES) assert.equal(reversesText(p.faces), `Reverses to ${p.faces.side2.name.toLowerCase()}`);
  assert.equal(formatPrice(16500), "£165");
  assert.equal(formatPrice(495), "£4.95");
  assert.equal(formatPrice(123450), "£1,234.50");
  const post = SHOP.fulfilment.post;
  assert.equal(deliveryLine(0), `Delivery ${formatPrice(post.pricePence)}, free from ${formatPrice(post.freeOverPence)}`);
  assert.equal(deliveryLine(post.freeOverPence), `Delivery free (orders from ${formatPrice(post.freeOverPence)})`);
});

test("the kind chips cover every kind the shop sells, each in one chip", () => {
  const grouped = KIND_GROUPS.flatMap((g) => g.kinds || []);
  assert.deepEqual([...grouped].sort(), Object.keys(KINDS).sort());
  assert.equal(new Set(grouped).size, grouped.length);
  assert.equal(groupOfKind("skirt-length"), "skirts");
  assert.equal(groupOfKind("sleeve"), "sleeves");
  assert.equal(groupOfKind("cape"), "all", "a kind the shop does not sell filters nothing");
});

test("an arrival from the Studio is read from the query, and only a Studio address is a way back", () => {
  const studio = new URL(STUDIO.url);
  const back = `${studio.origin}${studio.pathname}?look=orbit#create`;
  const q = (o) => `?${new URLSearchParams(o)}`;
  assert.deepEqual(parseArrival(q({ from: "studio", band: "C", kind: "skirt-length", back })), { band: "C", kind: "skirt-length", back: new URL(back).href });
  assert.deepEqual(parseArrival(q({ from: "studio", band: "MTM", back })).band, MTM);
  // not from the Studio: no arrival at all
  assert.equal(parseArrival(""), null);
  assert.equal(parseArrival(q({ band: "C" })), null);
  assert.equal(parseArrival(q({ from: "elsewhere", band: "C", back })), null);
  // unknown values are dropped, not trusted
  const odd = parseArrival(q({ from: "studio", band: "Z", kind: "cape", back }));
  assert.deepEqual([odd.band, odd.kind, odd.back], [null, null, new URL(back).href]);
  // a way back must be on the Studio's own origin, under its path, over http(s), without a login part
  const refused = [
    "https://evil.example/#create",
    "javascript:alert(1)",
    `${studio.protocol}//user:pw@${studio.host}${studio.pathname}#create`,
    `${studio.origin}.evil.example/`,
    "not a url",
    "",
  ];
  for (const r of refused) {
    assert.equal(safeBack(r), null, r);
    assert.equal(parseArrival(q({ from: "studio", band: "C", back: r })).back, null, r);
  }
  assert.equal(safeBack(back, "http://127.0.0.1:8080/studio/"), null, "outside the Studio's path");
  assert.equal(safeBack("http://127.0.0.1:8080/studio/#create", "http://127.0.0.1:8080/studio/"), "http://127.0.0.1:8080/studio/#create");
  // the bar's words and each card's answer
  assert.equal(arrivalText({ band: "C" }), "From your Studio look · band C");
  assert.equal(arrivalText({ band: MTM }), "From your Studio look · made to measure");
  assert.equal(arrivalText({ band: null }), "From your Studio look");
  const out = find((s) => s === 0);
  const ok = find((s) => s > 0);
  assert.equal(arrivalFit(ok.piece, ok.band), `Fits your band ${ok.band} look`);
  assert.equal(arrivalFit(out.piece, out.band), `Not in stock in band ${out.band}: made to measure`);
  assert.equal(arrivalFit(ok.piece, MTM), "Made to measure for your look");
  assert.equal(arrivalFit(ok.piece, null), "");
});

test("js/standard.js is an identical copy of the SZUGAR Fit Standard", async (t) => {
  const source = new URL("../../../standard/szugar-fit-standard.js", import.meta.url);
  if (!existsSync(source)) {
    t.skip("The standard's source is not next to this published copy.");
    return;
  }
  assert.equal(await readFile(new URL("../js/standard.js", import.meta.url), "utf8"), await readFile(source, "utf8"));
});

test("search_pieces applies each filter and refuses unknown values", () => {
  const page = fresh();
  const all = page.searchPieces({});
  assert.equal(all.count, PIECES.length);
  for (const kind of Object.keys(KINDS)) {
    const r = page.searchPieces({ kind });
    assert.deepEqual(r.pieces.map((p) => p.id), PIECES.filter((p) => p.kind === kind).map((p) => p.id));
  }
  for (const band of BAND_IDS) {
    const r = page.searchPieces({ band });
    assert.deepEqual(r.pieces.map((p) => p.id), PIECES.filter((p) => p.bands[band].stock > 0).map((p) => p.id));
    assert.ok(r.pieces.every((p) => p.bands.length === 1 && p.bands[0].band === band));
    assert.match(r.note, /made to measure/);
  }
  for (const join of ["skirt-length", "trouser-leg", "sleeve"]) {
    const r = page.searchPieces({ join });
    assert.deepEqual(r.pieces.map((p) => p.id), PIECES.filter((p) => joinOf(p.kind).id === join).map((p) => p.id));
    // each result says which side of the join it is: a base provides it, an extension attaches at it
    for (const p of r.pieces) assert.equal(p.join.side, MODULE_KINDS[p.kind].role === "base" ? "provides" : "attaches", p.id);
  }
  for (const key of ["shape", "length", "neckline"]) {
    for (const value of new Set(PIECES.map((p) => p.options[key]).filter(Boolean))) {
      const r = page.searchPieces({ [key]: value });
      assert.deepEqual(r.pieces.map((p) => p.id), PIECES.filter((p) => p.options[key] === value).map((p) => p.id));
    }
  }
  // a colour matches either face (every piece turns inside out), in any case
  const colours = new Set(PIECES.flatMap((p) => [p.faces.side1.name, p.faces.side2.name]));
  for (const name of colours) {
    const r = page.searchPieces({ colour: name.toLowerCase() });
    assert.deepEqual(r.pieces.map((p) => p.id), PIECES.filter((p) => p.faces.side1.name === name || p.faces.side2.name === name).map((p) => p.id));
    assert.deepEqual(page.searchPieces({ colour: name.toUpperCase() }).pieces.map((p) => p.id), r.pieces.map((p) => p.id));
  }
  // A price limit just under and at a piece's price.
  const cheapest = Math.min(...PIECES.map((p) => p.bands.C.priceGBP));
  assert.equal(page.searchPieces({ maxPriceGBP: cheapest - 1 }).count, 0);
  assert.ok(page.searchPieces({ maxPriceGBP: cheapest }).count >= 1);
  // Combined filters all apply.
  const r = page.searchPieces({ kind: "sleeve", band: "C", maxPriceGBP: 1000 });
  assert.ok(r.pieces.every((p) => p.kind === "sleeve" && p.bands[0].stock > 0));
  for (const bad of [{ kind: "dress" }, { band: "G" }, { join: "neck" }, { print: "plain" }, { maxPriceGBP: -1 }, { colour: "red" }]) {
    const refused = page.searchPieces(bad);
    assert.equal(refused.ok, false, JSON.stringify(bad));
    assert.ok(refused.reason);
  }
});

test("each result names its join, with the standard's circumference in every band", () => {
  const page = fresh();
  for (const p of page.searchPieces({}).pieces) {
    const join = joinOf(p.kind);
    assert.equal(p.join.id, join.id);
    for (const band of BAND_IDS) assert.equal(p.join.circumferenceCm[band], joinCircumference(join.id, band));
    assert.equal(p.reversible, true);
    assert.equal(p.faces.side2.print, "plain");
    if (MODULE_KINDS[p.kind].role === "base") assert.ok(p.adjuster, `${p.id} has no adjuster.`);
  }
  const one = page.searchPieces({ band: "D" }).pieces[0];
  assert.match(one.fits, /^Fits any SZUGAR band-D .+ at the .+ join \(\d+ cm zip\)\.$/);
  const check = page.checkPiece({ pieceId: one.id, band: "D" });
  assert.equal(check.join.circumferenceCm, joinCircumference(joinOf(one.kind).id, "D"));
});

test("check_piece answers as add_to_bag does: in stock, sold out, nearly gone and made to measure", () => {
  const page = fresh();
  // Sold out in a band: available false, and made to measure is offered.
  const out = find((s) => s === 0);
  const soldOut = page.checkPiece({ pieceId: out.piece.id, band: out.band });
  assert.deepEqual([soldOut.ok, soldOut.available, soldOut.canAddToBag], [true, false, false]);
  assert.match(soldOut.reason, /sold out in band .*made to measure/);
  const refusedAdd = page.addToBag({ pieceId: out.piece.id, band: out.band });
  assert.deepEqual([refusedAdd.ok, refusedAdd.reason], [false, soldOut.reason]);
  // Exactly one left: one can be added, a second cannot.
  const last = find((s) => s === 1);
  const one = page.checkPiece({ pieceId: last.piece.id, band: last.band });
  assert.deepEqual([one.available, one.canAddToBag, one.stock], [true, true, 1]);
  assert.equal(one.price, pence(last.piece.bands[last.band].priceGBP * 100));
  const two = page.checkPiece({ pieceId: last.piece.id, band: last.band, quantity: 2 });
  assert.equal(two.available, false);
  assert.equal(page.addToBag({ pieceId: last.piece.id, band: last.band, quantity: 2 }).ok, false);
  assert.equal(page.addToBag({ pieceId: last.piece.id, band: last.band }).ok, true);
  const after = page.checkPiece({ pieceId: last.piece.id, band: last.band });
  assert.deepEqual([after.available, after.canAddToBag, after.inBag], [true, false, 1]);
  assert.equal(page.addToBag({ pieceId: last.piece.id, band: last.band }).reason, after.reason);
  // Made to measure: its price and weeks, any band sold out or not, up to the line limit.
  const mtm = page.checkPiece({ pieceId: out.piece.id, madeToMeasure: true, quantity: 2 });
  assert.deepEqual([mtm.available, mtm.canAddToBag, mtm.size, mtm.weeks], [true, true, MTM, out.piece.madeToMeasure.weeks]);
  assert.equal(mtm.price, pence(out.piece.madeToMeasure.priceGBP * 200));
  assert.equal(page.addToBag({ pieceId: out.piece.id, madeToMeasure: true, quantity: MAX_QUANTITY }).ok, true);
  assert.equal(page.checkPiece({ pieceId: out.piece.id, madeToMeasure: true }).canAddToBag, false);
  // Questions the shop cannot answer.
  for (const bad of [
    { pieceId: "nope", band: "C" },
    { pieceId: PIECES[0].id },
    { pieceId: PIECES[0].id, band: "C", madeToMeasure: true },
    { pieceId: PIECES[0].id, band: "Z" },
    { pieceId: PIECES[0].id, band: "C", quantity: 0 },
    { pieceId: PIECES[0].id, band: "C", quantity: 1.5 },
    { pieceId: PIECES[0].id, band: "C", quantity: MAX_QUANTITY + 1 },
  ]) {
    const r = page.checkPiece(bad);
    assert.equal(r.ok, false, JSON.stringify(bad));
    assert.equal(page.addToBag(bad).reason, r.reason);
  }
});

test("bag lines change by quantity and the bag link carries them", () => {
  const page = fresh();
  const a = find((s) => s >= 2);
  page.addToBag({ pieceId: a.piece.id, band: a.band });
  page.addToBag({ pieceId: a.piece.id, band: a.band });
  assert.equal(page.bagSummary().lines[0].quantity, 2);
  assert.equal(page.setLineQuantity({ pieceId: a.piece.id, size: a.band, quantity: a.piece.bands[a.band].stock + 1 }).ok, false);
  assert.equal(page.setLineQuantity({ pieceId: a.piece.id, size: a.band, quantity: 0 }).ok, true);
  assert.equal(page.bagSummary().lineCount, 0);
  const lines = [{ pieceId: a.piece.id, size: a.band, quantity: 1 }, { pieceId: PIECES[1].id, size: MTM, quantity: 2 }];
  const hash = bagHash(lines);
  assert.equal(hash, `#bag=${a.piece.id}:${a.band}:1,${PIECES[1].id}:MTM:2`);
  assert.deepEqual(parseBagHash(hash), { lines, malformed: [], problems: [] });
  assert.equal(parseBagHash("#catalogue"), null);
  const mixed = parseBagHash("#bag=a:b,x:C:0,UP:C:1,ok-id:G:1,ok-id:C:1");
  assert.deepEqual([mixed.lines, mixed.malformed], [
    [{ pieceId: "ok-id", size: "C", quantity: 1 }],
    ["a:b", "x:C:0", "UP:C:1", "ok-id:G:1"],
  ]);
  assert.deepEqual(mixed.problems.map((p) => p.line), mixed.malformed);
  const result = page.addLinesFromLink(`${hash},nope:C:1`);
  assert.deepEqual(result.added.map((l) => [l.pieceId, l.size, l.quantity]), [[a.piece.id, a.band, 1], [PIECES[1].id, MTM, 2]]);
  assert.equal(result.skipped.length, 1);
  assert.match(result.skipped[0].reason, /no piece with id "nope"/);
  // The link says what the bag should hold: opening it again adds nothing more.
  const again = page.addLinesFromLink(hash);
  assert.deepEqual([again.added.length, again.already.length, again.skipped.length], [0, 2, 0]);
  assert.deepEqual(page.bagSummary().lines.map((l) => [l.pieceId, l.size, l.quantity]), [[a.piece.id, a.band, 1], [PIECES[1].id, MTM, 2]]);
  // A link asking for more than the bag holds adds only the difference.
  const more = page.addLinesFromLink(bagHash([{ pieceId: PIECES[1].id, size: MTM, quantity: 3 }]));
  assert.deepEqual(more.added.map((l) => l.quantity), [1]);
  assert.equal(page.bagSummary().lines[1].quantity, 3);
  // A piece and size named twice is one line with the quantities added up: it is added
  // once, in full, and is not also reported as already in the bag.
  const twice = fresh();
  const mtm = `${PIECES[2].id}:MTM:1`;
  const r = twice.addLinesFromLink(`#bag=${mtm},${mtm}`);
  assert.deepEqual([r.added.map((l) => l.quantity), r.already.length], [[2], 0]);
  assert.equal(twice.bagQuantity(PIECES[2].id, MTM), 2);
  const r2 = twice.addLinesFromLink(`#bag=${mtm},${mtm}`);
  assert.deepEqual([r2.added.length, r2.already.map((l) => l.quantity)], [0, [2]]);
});

test("the demo checkout prices postage at each side of the free-postage line, and collection is free", () => {
  const post = SHOP.fulfilment.post;
  // One cheap line: under the line, so postage is charged.
  const page = fresh();
  const cheap = [...PIECES].sort((x, y) => x.bands.C.priceGBP - y.bands.C.priceGBP)[0];
  page.addToBag({ pieceId: cheap.id, madeToMeasure: true });
  const under = cheap.madeToMeasure.priceGBP * 100;
  assert.ok(under < post.freeOverPence);
  let c = page.checkOrder({ ...valid, expectedVersion: page.version });
  assert.deepEqual([c.subtotal, c.delivery, c.total], [pence(under), pence(post.pricePence), pence(under + post.pricePence)]);
  assert.equal(c.madeToMeasureWeeks, cheap.madeToMeasure.weeks);
  c = page.checkOrder({ name: "Sam Lee", email: "sam@example.com", fulfilment: "collect", expectedVersion: page.version });
  assert.deepEqual([c.delivery, c.total, c.address], ["Free", pence(under), null]);
  // Lines up to or over the line: postage is free.
  const page2 = fresh();
  let total = 0;
  for (const p of PIECES) {
    if (total >= post.freeOverPence) break;
    page2.addToBag({ pieceId: p.id, madeToMeasure: true });
    total += p.madeToMeasure.priceGBP * 100;
  }
  c = page2.checkOrder({ ...valid, expectedVersion: page2.version });
  assert.deepEqual([c.subtotal, c.delivery, c.total], [pence(total), "Free", pence(total)]);
  // Stale and future versions, and an empty bag, are refused.
  assert.match(page2.checkOrder({ ...valid, expectedVersion: page2.version - 1 }).reason, /changed since it was reviewed/);
  assert.match(page2.checkOrder({ ...valid, expectedVersion: page2.version + 1 }).reason, /doesn't exist yet/);
  assert.match(fresh().checkOrder({ ...valid, expectedVersion: 0 }).reason, /bag is empty/);
});

test("a posted order needs a UK postcode, and the shop says so plainly", () => {
  const page = fresh();
  page.addToBag({ pieceId: PIECES[0].id, madeToMeasure: true });
  const missing = page.checkOrder({ ...valid, address: "2 Test Road, Leeds", expectedVersion: page.version });
  assert.deepEqual([missing.ok, missing.field, missing.reason], [false, "address", "Please add the postcode to the address, like LS1 4AP."]);
  for (const address of ["2 Test Road, Leeds LS1 1AA", "10 High St, London sw1a2aa", "Flat 2, 33 Road, Manchester M1 1AE", "2 Test Road, Leeds LS1  4AP",
    "2 Test Road, Leeds LS1\u00a04AP", "2 Test Road,\u00a0Leeds\u00a0LS1\u202f4AP"]) {
    assert.equal(page.checkOrder({ ...valid, address, expectedVersion: page.version }).ok, true, address);
  }
  for (const address of ["12 High Street, Leeds 12345", "2 Test Road, Leeds LS1 1CA"]) {
    assert.equal(page.checkOrder({ ...valid, address, expectedVersion: page.version }).field, "address", address);
  }
  // Collecting needs no address at all.
  assert.equal(page.checkOrder({ name: "Sam Lee", email: "sam@example.com", fulfilment: "collect", expectedVersion: page.version }).ok, true);
});

test("a demo order lowers stock, empties the bag and numbers itself", () => {
  const page = fresh();
  const a = find((s) => s >= 2);
  page.addToBag({ pieceId: a.piece.id, band: a.band, quantity: 2 });
  page.addToBag({ pieceId: PIECES[0].id, madeToMeasure: true });
  const placed = page.placeDemoOrder({ ...valid, expectedVersion: page.version });
  assert.equal(placed.ok, true, placed.reason);
  assert.equal(placed.order.orderNumber.slice(-12), "-261128-1001");
  assert.equal(page.findPiece(a.piece.id).piece.bands[a.band].stock, a.piece.bands[a.band].stock - 2);
  assert.equal(page.bagSummary().lineCount, 0);
  assert.match(placed.order.madeToMeasure, /send your measurements/);
  assert.match(placed.order.demo, /no payment/);
  // The catalogue module itself is untouched: a fresh visit sees the original stock.
  assert.equal(fresh().findPiece(a.piece.id).piece.bands[a.band].stock, a.piece.bands[a.band].stock);
});

test("find_band gives the standard's own band and advises made to measure when it should", () => {
  const page = fresh();
  for (const m of [{ bust: 80, waist: 62, hip: 88 }, { bust: 100, waist: 80, hip: 108 }, { bust: 98, waist: 90, hip: 105 }, { hip: 130 }, { waist: 70 }]) {
    const r = page.findBand(m);
    const std = bandFor(m);
    assert.equal(r.ok, true, JSON.stringify(m));
    assert.equal(r.band, std.band, JSON.stringify(m));
    assert.deepEqual(r.takeInCm, std.takeInCm);
    assert.equal(r.madeToMeasureAdvised, Boolean(std.note));
  }
  // The largest girth decides: a band-C bust with a band-D waist is band D.
  assert.equal(page.findBand({ bust: 100, waist: 90, hip: 108 }).band, "D");
  // One girth far below the band top: it would stay loose, so made to measure is advised.
  const loose = page.findBand({ bust: 80, waist: 90, hip: 95 });
  assert.equal(loose.band, "D");
  assert.equal(loose.madeToMeasureAdvised, true);
  assert.match(loose.note, /Made to measure/);
  // Larger than band F: no band. Made to measure keeps band F's joins, so it cannot make
  // anything when the hip and bust are both over band F: it is not advised, and the note
  // gives the designer's (demo) contact for a one-off piece instead.
  const big = page.findBand({ bust: 140, waist: 120, hip: 150 });
  assert.deepEqual([big.ok, big.band, big.madeToMeasureAdvised, big.madeToMeasureKinds], [true, null, false, []]);
  assert.match(big.note, /Made to measure can't make any piece for you/);
  assert.ok(big.note.includes(`Email ${SHOP.contact} about a one-off piece.`), big.note);
  // The note never says "choose made to measure" and then that it cannot fit.
  for (const m of [{ hip: 150 }, { bust: 140 }, { waist: 120 }, { bust: 140, hip: 120 }, { bust: 140, waist: 120, hip: 150 }]) {
    assert.doesNotMatch(page.findBand(m).note, /Choose made to measure/, JSON.stringify(m));
  }
  // A hip over band F: no skirt or shorts base, but a bodice and sleeves can be made.
  const hip = page.findBand({ hip: 150 });
  assert.equal(hip.madeToMeasureAdvised, true);
  assert.deepEqual(hip.madeToMeasureKinds, ["bodice", "sleeve"]);
  assert.match(hip.note, /can't make skirt and shorts bases for you\..*up to 144 cm/);
  assert.match(hip.note, /can make bodices and sleeves for you/);
  assert.ok(hip.note.includes(`For skirt and shorts bases, email ${SHOP.contact} about a one-off piece.`), hip.note);
  // A bust over band F (the standard sizes the upper arm from the bust): no bodice or
  // sleeves, but skirt and shorts bases can be made, and the hip limit is named.
  const bust = page.findBand({ bust: 140 });
  assert.deepEqual(bust.madeToMeasureKinds, ["skirt-base", "skirt-length", "shorts-base", "trouser-leg"]);
  assert.match(bust.note, /can't make bodices and sleeves for you\..*upper arm/);
  assert.match(bust.note, /Give your hip too: skirt and shorts bases fit a hip up to 144 cm/);
  // Only the waist over band F: made to measure can make every piece; nothing is refused.
  const waist = page.findBand({ waist: 120, hip: 140, bust: 130 });
  assert.equal(waist.madeToMeasureAdvised, true);
  assert.equal(waist.madeToMeasureKinds.length, 6);
  assert.match(waist.note, /Your waist is larger than band F.*can make every piece for you/);
  assert.doesNotMatch(waist.note, /can't|one-off/);
  // A girth not given is named.
  assert.match(page.findBand({ hip: 100 }).missing, /bust, waist/);
  for (const bad of [{}, { bust: "100" }, { bust: 10 }, { hip: 500 }, { height: 170 }, { bust: Number.NaN }]) {
    const refused = page.findBand(bad);
    assert.equal(refused.ok, false, JSON.stringify(bad));
    assert.ok(refused.reason);
  }
  assert.equal(page.version, 0, "find_band changed the page.");
});

test("the colour filter lists both faces' colours, and every face is plain wool crepe", () => {
  const page = fresh();
  const { colours, colourNames } = page.options();
  const names = [...new Set(PIECES.flatMap((p) => [p.faces.side1.name, p.faces.side2.name]))];
  assert.deepEqual(colours, names.map((n) => n.toLowerCase()));
  for (const n of names) assert.equal(colourNames[n.toLowerCase()], n);
  for (const p of PIECES) for (const side of ["side1", "side2"]) assert.equal(p.faces[side].print, "plain", `${p.id} ${side}`);
  const one = page.searchPieces({ colour: colours[colours.length - 1] });
  assert.match(one.note, /either face/);
  assert.ok(one.count >= 1);
});

test("stock is told as a plain count, without scarcity words", () => {
  const page = fresh();
  const last = find((s) => s === 1);
  const two = page.checkPiece({ pieceId: last.piece.id, band: last.band, quantity: 2 });
  assert.equal(two.available, false);
  assert.match(two.reason, /has 1 in stock in band/);
  assert.doesNotMatch(two.reason, /\b(only|left)\b/i);
});

/** A localStorage stand-in that can be told to refuse writes. */
class MemoryStorage {
  constructor() {
    this.items = new Map();
    this.full = false;
  }

  getItem(key) {
    return this.items.has(key) ? this.items.get(key) : null;
  }

  setItem(key, value) {
    if (this.full) throw new Error("QuotaExceededError");
    this.items.set(key, String(value));
  }

  removeItem(key) {
    this.items.delete(key);
  }
}

test("the bag is saved in the browser and comes back on the next visit", () => {
  const storage = new MemoryStorage();
  const a = find((s) => s >= 2);
  const first = new DesignerShopPage({ now: NOW, store: new BagStore(storage) });
  assert.equal(first.addToBag({ pieceId: a.piece.id, band: a.band, quantity: 2 }).ok, true);
  assert.equal(first.addToBag({ pieceId: PIECES[0].id, madeToMeasure: true }).ok, true);
  assert.equal(first.bagSaved, true);
  const saved = JSON.parse(storage.getItem(BagStore.key()));
  assert.deepEqual(saved, first.bag);
  assert.ok(Object.keys(saved[0]).every((k) => ["pieceId", "size", "quantity"].includes(k)), "The saved bag holds more than the lines.");
  const again = new DesignerShopPage({ now: NOW, store: new BagStore(storage) });
  assert.deepEqual(again.bagSummary().lines, first.bagSummary().lines);
  // Another tab changes the saved bag: reloadBag shows it and moves the version on.
  first.setLineQuantity({ pieceId: a.piece.id, size: a.band, quantity: 1 });
  const before = again.version;
  assert.equal(again.reloadBag(), true);
  assert.equal(again.version, before + 1);
  assert.equal(again.bagSummary().lines[0].quantity, 1);
  assert.equal(again.reloadBag(), false);
  // A placed order empties the saved bag.
  const placed = again.placeDemoOrder({ ...valid, expectedVersion: again.version });
  assert.equal(placed.ok, true);
  assert.equal(storage.getItem(BagStore.key()), null);
  assert.equal(new DesignerShopPage({ store: new BagStore(storage) }).bagSummary().lineCount, 0);
});

test("a saved bag the shop would refuse is dropped line by line, and a full store is reported", () => {
  const storage = new MemoryStorage();
  const out = find((s) => s === 0);
  const ok = find((s) => s >= 1);
  storage.setItem(BagStore.key(), JSON.stringify([
    { pieceId: ok.piece.id, size: ok.band, quantity: 1 },
    { pieceId: out.piece.id, size: out.band, quantity: 1 },
    { pieceId: "no-such-piece", size: "C", quantity: 1 },
    { pieceId: ok.piece.id, size: "G", quantity: 1 },
    { pieceId: ok.piece.id, size: "MTM", quantity: 99 },
    "<img src=x onerror=alert(1)>",
  ]));
  const page = new DesignerShopPage({ store: new BagStore(storage) });
  assert.deepEqual(page.bag, [{ pieceId: ok.piece.id, size: ok.band, quantity: 1 }]);
  storage.setItem(BagStore.key(), "not json");
  assert.deepEqual(new DesignerShopPage({ store: new BagStore(storage) }).bag, []);
  storage.full = true;
  const full = new DesignerShopPage({ store: new BagStore(storage) });
  assert.equal(full.addToBag({ pieceId: ok.piece.id, band: ok.band }).ok, true);
  assert.equal(full.bagSaved, false);
  // No storage at all: the bag lives in the page only.
  const none = fresh();
  none.addToBag({ pieceId: ok.piece.id, band: ok.band });
  assert.equal(none.bagSaved, false);
  assert.equal(BagStore.browser(), null);
});

test("bag link problems and refusals are worded for people, not for agents", () => {
  assert.match(bagLinkProblem("a:b"), /isn't a bag line/);
  assert.match(bagLinkProblem("x:B:99"), new RegExp(`from 1 to ${MAX_QUANTITY}`));
  assert.match(bagLinkProblem("x:Z:1"), /band from A to F, or MTM/);
  const page = fresh();
  const r = page.addLinesFromLink("#bag=nope:B:1,x:B:99");
  for (const s of r.skipped) assert.doesNotMatch(s.reason, /search_pieces|website_/, s.reason);
  const ok = PIECES.flatMap((p) => BAND_IDS.filter((b) => p.bands[b].stock >= 1 && p.bands[b].stock < MAX_QUANTITY).map((b) => ({ p, b })))[0];
  if (ok) {
    page.addToBag({ pieceId: ok.p.id, band: ok.b, quantity: ok.p.bands[ok.b].stock });
    const again = page.addToBag({ pieceId: ok.p.id, band: ok.b });
    assert.equal(again.ok, false);
    assert.match(again.reason, /would be more than the shop has/);
  }
});

test("the made-to-measure limit is stated wherever made to measure is offered", () => {
  const page = fresh();
  const limit = /Made to measure has a limit: its joins are never larger than band F's\. So skirt and shorts bases fit a hip up to 144 cm, and bodices and sleeves suit a bust up to 136 cm\./;
  assert.match(page.getState().standard.madeToMeasure, limit);
  assert.match(page.getState().policies.madeToMeasure, limit);
  assert.match(page.getState().policies.madeToMeasure, /about a one-off piece/);
  const mtm = page.checkPiece({ pieceId: PIECES[0].id, madeToMeasure: true });
  assert.match(mtm.madeToMeasure, limit);
});

test("READMEs name no absolute path from the machine they were written on", async () => {
  for (const file of ["../README.md", "../../README.md"]) {
    const url = new URL(file, import.meta.url);
    if (!existsSync(url)) continue;
    assert.doesNotMatch(await readFile(url, "utf8"), /\/home\/|\/root\/|\/Users\/|[A-Z]:\\/, file);
  }
});

test("README commands quote the [::1] addresses, which some shells read as patterns", async () => {
  for (const file of ["../README.md", "../../README.md"]) {
    const url = new URL(file, import.meta.url);
    if (!existsSync(url)) continue;
    assert.doesNotMatch(await readFile(url, "utf8"), /check_partner\.mjs http:\/\/\[/, file);
  }
});

test("reduced motion stops every animation, the assistant's spinner and pulse included", async () => {
  const css = await readFile(new URL("../styles.css", import.meta.url), "utf8");
  const reduce = /@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n\}/.exec(css)[1];
  assert.match(reduce, /\*, \*::before, \*::after \{[^}]*animation-duration: \.01ms !important; animation-iteration-count: 1 !important;/);
});

test("the state gives the SZUGAR Studio's link, so the assistant can refer visitors to it", () => {
  const s = fresh().getState();
  assert.deepEqual(s.links.studio, { name: STUDIO.name, url: STUDIO.url, offers: STUDIO.offers });
  assert.match(s.links.studio.url, /^https?:\/\//);
});

test("a saved bag comes back whole: every line the bag took is read back, and a full bag refuses politely", () => {
  const storage = new MemoryStorage();
  const page = new DesignerShopPage({ now: NOW, store: new BagStore(storage) });
  let added = 0;
  let refusal = null;
  for (const piece of PIECES) {
    for (const size of [...BAND_IDS, MTM]) {
      const args = size === MTM ? { pieceId: piece.id, madeToMeasure: true } : { pieceId: piece.id, band: size };
      if (size !== MTM && piece.bands[size].stock < 1) continue;
      const r = page.addToBag(args);
      if (r.ok) added += 1;
      else { refusal = r; break; }
    }
    if (refusal) break;
  }
  assert.ok(added > 12, "The test needs more lines than a bag link carries.");
  const again = new DesignerShopPage({ now: NOW, store: new BagStore(storage) });
  assert.equal(again.bagSummary().lines.length, page.bagSummary().lines.length);
  if (refusal) assert.match(refusal.reason, /A demo bag holds at most \d+ different pieces and sizes/);
});

test("today's date is in British order, as on the rest of the page", () => {
  const today = fresh().getState().today;
  assert.equal(today.label, "Saturday 28 November 2026");
});

test("a made-to-measure check says which band's join it gets, as the studio drafts it", () => {
  const page = fresh();
  const expected = {
    "skirt-base": /skirt length join is the standard size for the band your hip is in\.$/,
    "skirt-length": /skirt length join is the standard size for the band your hip is in\.$/,
    "shorts-base": /trouser leg join is the standard size for the band your hip is in, or a bigger band if your thigh needs a wider leg\.$/,
    "trouser-leg": /trouser leg join is the standard size for the band your hip is in, or a bigger band if your thigh needs a wider leg\.$/,
    "bodice": /sleeve join is the standard size for the band your bust is in, or a bigger band if your upper arm needs a wider sleeve\.$/,
    "sleeve": /sleeve join is the standard size for the band your bust is in, or a bigger band if your upper arm needs a wider sleeve\.$/,
  };
  for (const [kind, re] of Object.entries(expected)) {
    assert.match(madeToMeasureJoinText(kind), re, kind);
    const piece = PIECES.find((p) => p.kind === kind);
    if (piece) assert.match(page.checkPiece({ pieceId: piece.id, madeToMeasure: true }).fits, re, kind);
  }
  const policy = page.getState().policies.madeToMeasure + page.getState().standard.madeToMeasure;
  assert.doesNotMatch(policy, /measurements fall in/);
  assert.match(page.getState().standard.madeToMeasure, /the band your hip is in for skirts and shorts/);
});

test("a piece named twice in a bag link, more than one line holds, still adds its first part", () => {
  const page = fresh();
  const mtm = PIECES[3].id;
  // 2 + 2 made to measure is 4, more than the 3 one line holds: the first 2 are added and
  // the second part is skipped as the link wrote it, never as a line of 4.
  const r = page.addLinesFromLink(`#bag=${mtm}:MTM:2,${mtm}:MTM:2`);
  assert.deepEqual(r.added.map((l) => l.quantity), [2]);
  assert.deepEqual(r.skipped.map((s) => s.line), [`${mtm}:MTM:2`]);
  assert.match(r.skipped[0].reason, /You already have 2 made to measure in your bag; at most 3/);
  for (const s of r.skipped) assert.doesNotMatch(`${s.line} ${s.reason}`, /\b4\b/);
  assert.equal(page.bagQuantity(mtm, MTM), 2);
});

test("each unreadable part of a bag link gets its own reason, worked out before it is shortened", () => {
  const enc = (text) => [...text].map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join("");
  const id = [...PIECES].sort((a, b) => b.id.length - a.id.length)[0].id;
  const good = Array.from({ length: 12 }, (_, i) => `${PIECES[i % PIECES.length].id}:MTM:1`);
  const long = `${enc(id)}:${enc("MTM")}:${enc("1")}`;
  // Over 80 characters, so the old check, which re-read the shortened text, gave
  // "isn't a bag line" (a broken % code at the cut) instead of the quantity's reason.
  // (Padded with zeros so it is over 80 whatever this site's longest piece id is.)
  const zeros = "0".repeat(Math.max(4, Math.ceil((81 - enc(id).length - 3) / 3)));
  const longBadQuantity = `${enc(id)}:C:${enc(zeros)}`;
  assert.ok(longBadQuantity.length > 80, longBadQuantity);
  const parsed = parseBagHash(`#bag=${[...good, long].join(",")}`);
  assert.equal(parsed.lines.length, 12);
  assert.deepEqual(parsed.problems, [{ line: `${id}:MTM:1`, reason: "A bag link carries at most 12 lines, so this one was left out." }]);
  const cases = {
    [longBadQuantity]: /quantity in this part of the link must be from 1 to 3/,
    [`${id}%3AC:1`]: /isn't a bag line/,
    "%E0%A4%A:C:1": /broken % code/,
    [`${id}:c:1`]: /band from A to F, or MTM/,
  };
  for (const [part, reason] of Object.entries(cases)) {
    const r = parseBagHash(`#bag=${part}`);
    assert.equal(r.problems.length, 1, part);
    assert.match(r.problems[0].reason, reason, part);
    assert.match(bagLinkProblem(part), reason, part);
  }
  assert.deepEqual(parseBagHash(`#bag=${long}`).lines, [{ pieceId: id, size: MTM, quantity: 1 }]);
});

// ---------- the SZUGAR capsule (scratch/hero/capsule/BUILD-CAPSULE.md §1.3, §1.9 item 7, K12) ----------

/** The Studio's own modules, when this site sits in the SZUGAR repository next to studio/. */
async function studio(t) {
  const root = new URL("../../../studio/js/", import.meta.url);
  if (!existsSync(new URL("capsule.js", root))) {
    t.skip("The SZUGAR Studio's source is not next to this published copy.");
    return null;
  }
  const [capsule, assembly, spec, app] = await Promise.all(["capsule.js", "assembly.js", "design-spec.js", "app.js"].map((f) => import(new URL(f, root).href)));
  return { capsule, assembly, spec, app };
}

test("every piece is a SZUGAR capsule add-on: its tag, its capsule piece's exact cut, plain crepe faces", async (t) => {
  for (const p of PIECES) {
    assert.ok(p.capsule, `${p.id} names the capsule piece it is cut like`);
    assert.equal(publicCatalogue().pieces.find((x) => x.id === p.id).capsuleFit, CAPSULE_TAGS[p.kind]);
    assert.equal(fresh().pieceSummary(p).capsuleFit, CAPSULE_TAGS[p.kind]);
  }
  assert.equal(CAPSULE_TAGS.sleeve, "Fits the SZUGAR capsule: zips onto your crew top's cap");
  assert.equal(CAPSULE_TAGS["trouser-leg"], "Fits the SZUGAR capsule: zips onto your shorts");
  assert.equal(CAPSULE_TAGS["skirt-length"], "Fits the SZUGAR capsule: zips onto your mini");
  // a catalogue piece that names a capsule piece needs a cut, and only an extension kind can
  assert.match(catalogueProblems([{ ...PIECES[0], cut: undefined }]).join(" "), /capsule names a SZUGAR capsule piece/);
  assert.match(catalogueProblems([{ ...PIECES[0], kind: "bodice", options: { neckline: "high" } }]).join(" "), /capsule names a SZUGAR capsule piece/);
  assert.match(catalogueProblems([{ ...PIECES[0], colourway: "yes" }]).join(" "), /colourway is true or false/);
  const s = await studio(t);
  if (!s) return;
  for (const p of PIECES) {
    const cap = s.capsule.pieceByUid(p.capsule);
    assert.ok(cap, `${p.id}: ${p.capsule} is a capsule piece`);
    assert.equal(cap.kind, p.kind, p.id);
    assert.deepEqual(p.cut, JSON.parse(JSON.stringify(cap.cut)), `${p.id}: the cut is copied exactly from the capsule's ${cap.name}`);
    // the Standard options are the ones the Studio derives from that cut
    assert.deepEqual(p.options, s.spec.deriveOptions(p.kind, p.cut), p.id);
  }
  // colourways are new colours of a capsule piece, never new garments (the 47 does not count them)
  const shapes = new Set(PIECES.map((p) => p.capsule));
  for (const p of PIECES.filter((x) => x.colourway)) {
    const capsuleColours = (({ side1, side2 }) => [side1.colour, side2.colour])(s.capsule.pieceByUid(p.capsule).faces);
    assert.ok(PIECES.some((x) => !x.colourway && x.capsule === p.capsule), `${p.id}: the capsule colours of its shape are sold too`);
    assert.notDeepEqual([p.faces.side1.name, p.faces.side2.name], capsuleColours, p.id);
  }
  assert.equal(s.capsule.garmentCount(), 47, "the capsule still makes 47 garments");
  assert.ok([...shapes].every((uid) => s.capsule.CAPSULE_PIECES.some((c) => c.uid === uid)));
});

test("in the SZUGAR Studio a sleeve pair zips onto the crew top, legs onto the shorts and a length onto the mini (canAttach)", async (t) => {
  const s = await studio(t);
  if (!s) return;
  const { canAttach } = s.assembly;
  const worn = (...uids) => uids.map((uid) => { const c = s.capsule.pieceByUid(uid); return { uid, kind: c.kind, name: c.name }; });
  // the Studio reads this site's catalogue.json and keeps every piece for its shelf
  const shelf = s.app.normaliseCatalogue({ id: "partner", name: "Partner", url: "https://example.com/" }, publicCatalogue());
  assert.equal(shelf.ok, true);
  assert.deepEqual(shelf.pieces.map((p) => p.id), PIECES.map((p) => p.id));
  for (const p of PIECES) {
    const piece = { uid: p.id, kind: p.kind, name: p.name };
    const base = CAPSULE_BASES[p.kind];
    assert.deepEqual(canAttach(piece, worn(base, base === "n-tee" ? "n-mini" : "n-tee")), { ok: true }, `${p.id} zips onto the ${base}`);
    // one pair or one length at a time: with the capsule's own piece of that kind on, it is a swap
    assert.equal(canAttach(piece, worn(base, p.capsule)).code, "occupied", p.id);
    // never onto the wrong base: legs on the mini, a length on the shorts
    if (p.kind === "trouser-leg") assert.equal(canAttach(piece, worn("n-mini")).code, "place", p.id);
    if (p.kind === "skirt-length") assert.equal(canAttach(piece, worn("n-shorts")).code, "place", p.id);
  }
  // one of each kind this site sells, named here so the proof reads plainly
  const sleeve = PIECES.find((p) => p.kind === "sleeve");
  if (sleeve) assert.deepEqual(canAttach({ uid: sleeve.id, kind: "sleeve" }, worn("n-tee", "n-mini")), { ok: true });
  const legs = PIECES.find((p) => p.kind === "trouser-leg");
  if (legs) assert.deepEqual(canAttach({ uid: legs.id, kind: "trouser-leg" }, worn("n-tee", "n-shorts")), { ok: true });
});

test("the site's sources carry none of the retired collection's words: metallic foils, films or the old hero (runtime excluded)", async () => {
  const { readdir } = await import("node:fs/promises");
  const site = new URL("../", import.meta.url);
  const banned = new RegExp(["chr" + "ome", "ho" + "lo", "(^|[^a-z])lo" + "de([^a-z]|$)", "thor" + "n", "merc" + "ury", "gaunt" + "let", "parach" + "ute"].join("|"), "i");
  const hits = [];
  const walk = async (dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (["runtime", "fonts", "node_modules"].includes(e.name)) continue;
      const url = new URL(e.name + (e.isDirectory() ? "/" : ""), dir);
      if (e.isDirectory()) await walk(url);
      else if (/\.(js|mjs|json|html|css|hocon|md)$/.test(e.name)) {
        const text = await readFile(url, "utf8");
        text.split("\n").forEach((line, i) => { if (banned.test(line)) hits.push(`${url.pathname.split("/designers/")[1] || e.name}:${i + 1}`); });
      }
    }
  };
  await walk(site);
  assert.deepEqual(hits, []);
});
