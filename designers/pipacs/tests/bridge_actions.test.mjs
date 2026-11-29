// Checks what this site shares with other agent sites through its action bridge
// (bridge/bridge-actions.js): two reads of the public catalogue for every site, and one
// write, adding a piece to the bag in this site's own window (bridge/bag-window.js), for
// the SZUGAR Studio only. Also checks the bag link that window gives.
// Run from the repository root: node --test "designers/<site>/tests/*.test.mjs"
// These tests use the real shop code with a stub document. They call no LLM provider.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { registerActions } from "../bridge/bridge-actions.js";
import { BagWindow } from "../bridge/bag-window.js";
import { App, BAND_IDS, DesignerShopPage, MTM } from "../js/shop.js";
import { DESIGNER, PIECES } from "../js/catalogue.js";
import { SiteActions } from "../site-actions.js";
import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";

// The window builds its content in the bridge page's document. The imports above ran
// first, so js/shop.js found no page and built no view.
globalThis.document = new StubDocument();
document.head = new StubElement("head");
document.title = "";

/** The SZUGAR Studio's local origin, the only site that may add to a bag. */
const STUDIO = "http://127.0.0.1:8080";
/** The bag facts a partner must never get. */
const BAG_FIELDS = /inBag|canAddToBag|"bag"/;

async function shared() {
  const definitions = [];
  await registerActions({ register: definitions.push.bind(definitions) });
  return new Map(definitions.map((d) => [d.name, d]));
}

function pageActions() {
  const definitions = [];
  SiteActions.registerActions({ register: definitions.push.bind(definitions) });
  return new Map(definitions.map((d) => [d.name, d]));
}

function find(root, check) {
  for (const child of root.children || []) {
    if (!(child instanceof StubElement)) continue;
    if (check(child)) return child;
    const found = find(child, check);
    if (found) return found;
  }
  return null;
}

function byText(text) {
  const found = find(document.body, (e) => e.textContent === text);
  assert.ok(found, `The window has no "${text}".`);
  return found;
}

function freshWindow() {
  document.body = new StubElement("body");
  document.head = new StubElement("head");
}

/** The first piece and band with at least this much stock. */
function inStock(min = 1) {
  for (const piece of PIECES) for (const band of BAND_IDS) if (piece.bands[band].stock >= min) return { piece, band };
  throw new Error("Nothing in stock.");
}

test("both reads are shared with every site, with the page's name and input", async () => {
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const actions = await shared();
  const page = pageActions();
  assert.deepEqual([...actions.keys()], ["search_pieces", "check_piece", "add_to_bag"]);
  for (const name of ["search_pieces", "check_piece"]) {
    const read = actions.get(name);
    assert.equal(read.effect, "read");
    assert.equal(read.availability, "bridge");
    assert.deepEqual(read.callerOrigins, ["*"]);
    assert.deepEqual(read.inputSchema, page.get(name).inputSchema);
    assert.ok(read.description.includes(DESIGNER.name));
    assert.ok(manifest.actions.agentTools.includes(name));
  }
  for (const name of ["get_designer_state", "place_demo_order"]) {
    assert.equal(actions.has(name), false, `${name} is shared with other sites.`);
  }
});

test("the shared add_to_bag is a window write for the SZUGAR Studio only", async () => {
  const write = (await shared()).get("add_to_bag");
  const pageWrite = pageActions().get("add_to_bag");
  assert.equal(write.effect, "write");
  assert.equal(write.availability, "bridge");
  assert.equal(write.confirmsInWindow, true);
  assert.deepEqual(write.callerOrigins, [STUDIO]);
  assert.notEqual(write.execute, pageWrite.execute, "The bridge must not run the page's own add.");
  assert.equal(pageWrite.availability, undefined, "The page's add_to_bag stays local-only.");
  assert.deepEqual(Object.keys(write.inputSchema.properties), ["pieceId", "band", "madeToMeasure", "quantity"]);
  assert.ok(write.description.includes("never ask for any"));
  assert.ok(write.description.includes("Call it only when the visitor asks"));
});

test("the shared reads give public catalogue facts, never the bag", async () => {
  const a = inStock(1);
  App.page.addToBag({ pieceId: a.piece.id, band: a.band });
  const actions = await shared();
  const question = { kind: a.piece.kind, band: a.band };
  const found = await actions.get("search_pieces").execute(question);
  const expected = new DesignerShopPage().searchPieces(question);
  for (const piece of expected.pieces) {
    for (const band of piece.bands) delete band.inBag;
    delete piece.madeToMeasure.inBag;
  }
  assert.deepEqual(found, expected);
  assert.ok(found.pieces.some((p) => p.id === a.piece.id));
  const check = await actions.get("check_piece").execute({ pieceId: a.piece.id, band: a.band });
  assert.deepEqual([check.ok, check.available, check.stock], [true, true, a.piece.bands[a.band].stock]);
  const mtm = await actions.get("check_piece").execute({ pieceId: a.piece.id, madeToMeasure: true });
  assert.equal(mtm.weeks, a.piece.madeToMeasure.weeks);
  for (const result of [found, check, mtm]) {
    assert.ok(!BAG_FIELDS.test(JSON.stringify(result)), "A shared read gave bag facts.");
  }
});

test("the shared add refuses what the shop refuses, before the window shows anything", () => {
  freshWindow();
  const soldOut = PIECES.flatMap((p) => BAND_IDS.filter((b) => p.bands[b].stock === 0).map((b) => ({ pieceId: p.id, band: b })))[0];
  for (const args of [soldOut, { pieceId: PIECES[0].id }, { pieceId: PIECES[0].id, band: "C", madeToMeasure: true }]) {
    const result = BagWindow.start(args, { callerOrigin: STUDIO });
    assert.deepEqual(result, { ok: false, reason: new DesignerShopPage().checkPiece(args).reason });
    assert.ok(result.reason);
  }
  assert.equal(document.body.children.length, 0);
});

test("the shared add shows the piece, links to the shop and returns only a reference and the line", async () => {
  freshWindow();
  const a = inStock(1);
  const answer = BagWindow.start({ pieceId: a.piece.id, band: a.band }, { callerOrigin: STUDIO });
  assert.ok(answer instanceof Promise);
  const rows = find(document.body, (e) => e.tag === "dl").children.map((e) => e.textContent);
  const price = `£${a.piece.bands[a.band].priceGBP}.00`;
  assert.deepEqual(rows.filter((_, i) => i % 2 === 0), ["Piece", "Kind", "Size", "Quantity", "Price"]);
  assert.equal(rows[1], a.piece.name);
  assert.match(rows[5], new RegExp(`^Band ${a.band} \\(UK `));
  assert.equal(rows[9], price);
  assert.ok(find(document.body, (e) => e.textContent.includes("The assistant on 127.0.0.1:8080 asked us")));
  byText("Add to my bag").dispatch("click");
  const link = byText("Continue to the shop with this in my bag");
  assert.ok(link.href.endsWith(`/#bag=${a.piece.id}:${a.band}:1`));
  assert.equal(link.target, "_blank");
  assert.equal(link.focused, true);
  // The link carries the line the shop page adds, through its own addToBag.
  const shop = new DesignerShopPage();
  const carried = shop.addLinesFromLink(new URL(link.href).hash);
  assert.deepEqual(carried.added.map((l) => [l.pieceId, l.size, l.quantity]), [[a.piece.id, a.band, 1]]);
  assert.equal(shop.bagSummary().subtotal, price);
  byText("Back to the chat").dispatch("click");
  const result = await answer;
  assert.deepEqual(Object.keys(result), ["ok", "reference", "added"]);
  assert.match(result.reference, new RegExp(`^${DESIGNER.referencePrefix}-[A-HJ-NP-Z2-9]{6}$`));
  assert.deepEqual(result.added, { pieceId: a.piece.id, size: a.band, quantity: 1, price });
});

test("a made-to-measure add says how long it takes", async () => {
  freshWindow();
  const piece = PIECES[PIECES.length - 1];
  const answer = BagWindow.start({ pieceId: piece.id, madeToMeasure: true, quantity: 2 }, { callerOrigin: STUDIO });
  const rows = find(document.body, (e) => e.tag === "dl").children.map((e) => e.textContent);
  assert.ok(rows.includes("Made to measure"));
  assert.ok(rows.includes(`about ${piece.madeToMeasure.weeks} weeks after you send your measurements`));
  byText("Add to my bag").dispatch("click");
  assert.ok(byText("Continue to the shop with this in my bag").href.endsWith(`#bag=${piece.id}:${MTM}:2`));
  byText("Back to the chat").dispatch("click");
  assert.equal((await answer).added.price, `£${piece.madeToMeasure.priceGBP * 2}.00`);
});

test("cancelling the shared add adds nothing", async () => {
  freshWindow();
  const a = inStock(1);
  const answer = BagWindow.start({ pieceId: a.piece.id, band: a.band }, { callerOrigin: STUDIO });
  byText("Cancel").dispatch("click");
  assert.deepEqual(await answer, { ok: false, reason: "The visitor cancelled in the shop's window. Nothing was added." });
  assert.equal(find(document.body, (e) => e.textContent === "Add to my bag"), null);
});
