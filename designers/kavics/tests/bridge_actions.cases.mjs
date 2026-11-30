// Checks what this site shares with other agent sites through its action bridge
// (bridge/bridge-actions.js): three reads for every site (the band finder and two reads of
// the public catalogue), and one write, adding a piece to the bag in this site's own window
// (bridge/bag-window.js), for the SZUGAR Studio only. Also checks that the window saves the
// line in the browser bag the shop page shows, and, when the browser keeps no bag, says so
// and gives the bag link instead.
// Run from the repository root: node --test "designers/<site>/tests/*.test.mjs"
// These tests use the real shop code with a stub document. They call no LLM provider.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { registerActions } from "../bridge/bridge-actions.js";
import { BagWindow } from "../bridge/bag-window.js";
import { App, BAND_IDS, BagStore, DesignerShopPage, MTM } from "../js/shop.js";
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

/** A localStorage stand-in: a Map behind getItem, setItem and removeItem. */
class MemoryStorage {
  constructor() {
    this.items = new Map();
  }

  getItem(key) {
    return this.items.has(key) ? this.items.get(key) : null;
  }

  setItem(key, value) {
    this.items.set(key, String(value));
  }

  removeItem(key) {
    this.items.delete(key);
  }
}

/** Run fn with a browser localStorage, as the bag window has on the shop's origin. */
async function withStorage(storage, fn) {
  globalThis.localStorage = storage;
  try {
    return await fn();
  } finally {
    delete globalThis.localStorage;
  }
}

/** The first piece and band with at least this much stock. */
function inStock(min = 1) {
  for (const piece of PIECES) for (const band of BAND_IDS) if (piece.bands[band].stock >= min) return { piece, band };
  throw new Error("Nothing in stock.");
}

test("the reads are shared with every site, with the page's name and input", async () => {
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
  // find_band takes body girths, so it stays on this site's own page (the contract shares
  // only the catalogue reads); the page and its own agent still have it
  for (const name of ["get_designer_state", "place_demo_order", "find_band"]) {
    assert.equal(actions.has(name), false, `${name} is shared with other sites.`);
  }
  assert.ok(page.has("find_band"));
  assert.ok(manifest.actions.agentTools.includes("find_band"));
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

test("the shared add saves the line in the browser bag the shop page shows", async () => {
  freshWindow();
  const storage = new MemoryStorage();
  const a = inStock(1);
  const price = `£${a.piece.bands[a.band].priceGBP}.00`;
  await withStorage(storage, async () => {
    const answer = BagWindow.start({ pieceId: a.piece.id, band: a.band }, { callerOrigin: STUDIO });
    assert.ok(answer instanceof Promise);
    // The bridge page has no viewport tag of its own; without one a phone shows the
    // window at desktop width.
    const viewport = document.head.querySelectorAll("meta").filter((m) => m.name === "viewport");
    assert.deepEqual(viewport.map((m) => m.content), ["width=device-width, initial-scale=1"]);
    const rows = find(document.body, (e) => e.tag === "dl").children.map((e) => e.textContent);
    assert.deepEqual(rows.filter((_, i) => i % 2 === 0), ["Piece", "Kind", "Size", "Quantity", "Price"]);
    assert.equal(rows[1], a.piece.name);
    assert.match(rows[5], new RegExp(`^Band ${a.band} \\(UK `));
    assert.equal(rows[9], price);
    assert.ok(find(document.body, (e) => e.textContent.includes("The assistant on 127.0.0.1:8080 asked us")));
    assert.ok(find(document.body, (e) => e.textContent.includes("kept in your bag")));
    byText(BagWindow.CONFIRM_LABEL).dispatch("click");
    byText("Added to your bag");
    const link = byText(`Open my bag at ${DESIGNER.shortName}`);
    // The link carries the line, so it works in any browser; the shop adds only what its
    // bag lacks, so here, where the line is saved, it adds nothing.
    assert.ok(link.href.endsWith(`/#bag=${a.piece.id}:${a.band}:1`), link.href);
    assert.equal(link.target, "_blank");
    assert.equal(link.focused, true);
    // "Back to the chat" leaves the line in the bag: a fresh shop page, as a later visit
    // or an open tab sees it, has it.
    byText("Back to the chat").dispatch("click");
    const result = await answer;
    const shop = new DesignerShopPage({ store: BagStore.browser() });
    assert.deepEqual(shop.bagSummary().lines.map((l) => [l.pieceId, l.size, l.quantity]), [[a.piece.id, a.band, 1]]);
    assert.equal(shop.bagSummary().subtotal, price);
    const opened = shop.addLinesFromLink(new URL(link.href).hash);
    assert.deepEqual([opened.added.length, opened.already.length, opened.skipped.length], [0, 1, 0]);
    assert.equal(shop.bagSummary().subtotal, price);
    assert.deepEqual(Object.keys(result), ["ok", "addedToBag", "reference", "line", "bag", "shopUrl", "message"]);
    assert.equal(result.addedToBag, true);
    assert.match(result.reference, new RegExp(`^${DESIGNER.referencePrefix}-[A-HJ-NP-Z2-9]{6}$`));
    assert.deepEqual([result.line.pieceId, result.line.size, result.line.quantity, result.line.price], [a.piece.id, a.band, 1, price]);
    assert.deepEqual(result.bag, { itemCount: 1, subtotal: price });
    assert.equal(result.shopUrl, link.href);
    assert.match(result.message, /is in the visitor's bag/);
  });
});

test("a second shared add counts what is already in the saved bag", async () => {
  freshWindow();
  const storage = new MemoryStorage();
  const a = inStock(1);
  await withStorage(storage, async () => {
    const shop = new DesignerShopPage({ store: BagStore.browser() });
    assert.equal(shop.addToBag({ pieceId: a.piece.id, band: a.band, quantity: a.piece.bands[a.band].stock }).ok, true);
    const result = BagWindow.start({ pieceId: a.piece.id, band: a.band }, { callerOrigin: STUDIO });
    assert.equal(result.ok, false);
    assert.match(result.reason, /already have/);
    assert.equal(document.body.children.length, 0);
  });
});

test("without browser storage the window says it is not in a bag and gives the bag link", async () => {
  freshWindow();
  const a = inStock(1);
  const price = `£${a.piece.bands[a.band].priceGBP}.00`;
  const answer = BagWindow.start({ pieceId: a.piece.id, band: a.band }, { callerOrigin: STUDIO });
  assert.ok(find(document.body, (e) => e.textContent.includes("cannot hold a bag here")));
  byText(BagWindow.LINK_LABEL).dispatch("click");
  byText("Not in a bag yet: open the shop to add it");
  const link = byText("Open the shop with this in my bag");
  assert.ok(link.href.endsWith(`/#bag=${a.piece.id}:${a.band}:1`));
  assert.equal(link.target, "_blank");
  // The link carries the line the shop page adds, through its own addToBag.
  const shop = new DesignerShopPage();
  const carried = shop.addLinesFromLink(new URL(link.href).hash);
  assert.deepEqual(carried.added.map((l) => [l.pieceId, l.size, l.quantity]), [[a.piece.id, a.band, 1]]);
  assert.equal(shop.bagSummary().subtotal, price);
  byText("Back to the chat without adding").dispatch("click");
  const result = await answer;
  assert.deepEqual(Object.keys(result), ["ok", "addedToBag", "reference", "line", "shopUrl", "linkOpened", "message"]);
  assert.deepEqual([result.ok, result.addedToBag, result.linkOpened], [true, false, false]);
  assert.equal(result.shopUrl, link.href);
  assert.match(result.message, /^Not in a bag yet/);
});

test("a made-to-measure add says how long it takes", async () => {
  freshWindow();
  const piece = PIECES[PIECES.length - 1];
  const answer = BagWindow.start({ pieceId: piece.id, madeToMeasure: true, quantity: 2 }, { callerOrigin: STUDIO });
  const rows = find(document.body, (e) => e.tag === "dl").children.map((e) => e.textContent);
  assert.ok(rows.includes("Made to measure"));
  assert.ok(rows.includes(`about ${piece.madeToMeasure.weeks} weeks after you send your measurements`));
  byText(BagWindow.LINK_LABEL).dispatch("click");
  assert.ok(byText("Open the shop with this in my bag").href.endsWith(`#bag=${piece.id}:${MTM}:2`));
  byText("Back to the chat without adding").dispatch("click");
  assert.equal((await answer).line.price, `£${piece.madeToMeasure.priceGBP * 2}.00`);
});

test("cancelling the shared add adds nothing", async () => {
  freshWindow();
  const a = inStock(1);
  const answer = BagWindow.start({ pieceId: a.piece.id, band: a.band }, { callerOrigin: STUDIO });
  byText("Cancel").dispatch("click");
  assert.deepEqual(await answer, { ok: false, reason: "The visitor cancelled in the shop's window. Nothing was added." });
  assert.equal(find(document.body, (e) => e.textContent === BagWindow.LINK_LABEL), null);
});

/** Run fn with a window that can fire "pagehide", as the visitor closing the window does. */
async function withClosableWindow(fn) {
  const listeners = [];
  globalThis.addEventListener = (type, listener) => listeners.push([type, listener]);
  const close = () => { for (const [type, listener] of listeners.splice(0)) if (type === "pagehide") listener(); };
  try {
    return await fn(close);
  } finally {
    delete globalThis.addEventListener;
  }
}

test("closing the window after adding still tells the chat the piece is in the bag", async () => {
  freshWindow();
  const a = inStock(1);
  await withStorage(new MemoryStorage(), () => withClosableWindow(async (close) => {
    const answer = BagWindow.start({ pieceId: a.piece.id, band: a.band }, { callerOrigin: STUDIO });
    byText(BagWindow.CONFIRM_LABEL).dispatch("click");
    close();
    const result = await answer;
    assert.equal(result.ok, true);
    assert.equal(result.addedToBag, true);
    assert.match(result.message, /is in the visitor's bag/);
  }));
});

test("closing the window before adding is a cancel, never 'outcome unknown'", async () => {
  freshWindow();
  const a = inStock(1);
  await withClosableWindow(async (close) => {
    const answer = BagWindow.start({ pieceId: a.piece.id, band: a.band }, { callerOrigin: STUDIO });
    close();
    assert.deepEqual(await answer, { ok: false, reason: "The visitor closed the shop's window without adding anything. Nothing was added." });
  });
});

test("the assistant's rules give add to bag to the SZUGAR Studio only, as the bridge does", async () => {
  assert.deepEqual(BagWindow.CALLERS, [STUDIO]);
  const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const network = await readFile(new URL(`../${manifest.networks[0].name}.network.json`, import.meta.url), "utf8");
  assert.ok(network.includes("Called from another site you have only search and check; only the SZUGAR Studio also gets add to bag."));
  assert.ok(!network.includes("search, check and add to bag"), "The rules promise add to bag to any calling site.");
});
