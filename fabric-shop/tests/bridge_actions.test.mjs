// Checks what this site shares with other agent sites through its action bridge
// (bridge/bridge-actions.js): two reads of the public catalogue for every site, and one
// write, adding a cut to the basket in this site's own window (bridge/basket-window.js),
// for the exact sites it lists. Also checks the basket link that window gives.
// Run from the hackathon-ideas repository root: node --test "fabric-shop/tests/*.test.mjs"
// These tests use the real shop code with a stub document. They call no LLM provider.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { registerActions } from "../bridge/bridge-actions.js";
import { BasketWindow } from "../bridge/basket-window.js";
import { App, BasketStore, ShopPage, basketHash, basketLinkProblem, parseBasketHash } from "../js/shop.js";
import { SiteActions } from "../site-actions.js";
import { StubDocument } from "./stub_document.mjs";
import { StubElement } from "./stub_element.mjs";

// The window builds its content in the bridge page's document. The imports above ran
// first, so js/shop.js found no page and built no view.
globalThis.document = new StubDocument();
document.head = new StubElement("head");
document.title = "";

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

/** Run fn with a browser localStorage, as the basket window has on the shop's origin. */
async function withStorage(storage, fn) {
  globalThis.localStorage = storage;
  try {
    return await fn();
  } finally {
    delete globalThis.localStorage;
  }
}

/**
 * Checks the bridge's actions against the page's own.
 */
class BridgeActionsTest {
  /**
   * The SZUGAR Studio's local origin, the only site that may add to a basket.
   */
  static STUDIO = "http://127.0.0.1:8080";

  /**
   * The basket facts a partner must never get.
   */
  static BASKET_FIELDS = /inBasketMetres|canAddToBasket|"basket"/;

  /**
   * List the bridge's actions by name.
   *
   * :return: A map of name to definition.
   */
  static async shared() {
    const definitions = [];
    await registerActions({register: definitions.push.bind(definitions)});
    return new Map(definitions.map((definition) => [definition.name, definition]));
  }

  /**
   * List the page's actions by name.
   *
   * :return: A map of name to definition.
   */
  static page() {
    const definitions = [];
    SiteActions.registerActions({register: definitions.push.bind(definitions)});
    return new Map(definitions.map((definition) => [definition.name, definition]));
  }

  /**
   * Find the first element under root, depth first, that passes the check.
   *
   * :param root: The element to search.
   * :param check: A function of an element.
   * :return: The element, or null.
   */
  static find(root, check) {
    for (const child of root.children || []) {
      if (!(child instanceof StubElement)) {
        continue;
      }
      if (check(child)) {
        return child;
      }
      const found = BridgeActionsTest.find(child, check);
      if (found) {
        return found;
      }
    }
    return null;
  }

  /**
   * Find the element with this text, such as a button.
   *
   * :param text: The exact text.
   * :return: The element.
   */
  static byText(text) {
    const found = BridgeActionsTest.find(document.body, (element) => element.textContent === text);
    assert.ok(found, `The window has no "${text}".`);
    return found;
  }

  /**
   * Give the window a fresh, empty page body.
   */
  static freshWindow() {
    document.body = new StubElement("body");
    document.head = new StubElement("head");
  }

  /**
   * Both reads are shared with every site, with the name, input and effect of the page's
   * own action, and are in actions.agentTools.
   */
  static async testReadsAreForEverySite() {
    const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
    const shared = await BridgeActionsTest.shared();
    const page = BridgeActionsTest.page();
    assert.deepEqual([...shared.keys()], ["search_fabrics", "check_stock", "suggest_offcut_makes", "add_to_basket"]);
    for (const name of ["search_fabrics", "check_stock", "suggest_offcut_makes"]) {
      const read = shared.get(name);
      assert.equal(read.effect, "read");
      assert.equal(read.availability, "bridge");
      assert.deepEqual(read.callerOrigins, ["*"]);
      assert.deepEqual(read.inputSchema, page.get(name).inputSchema);
      assert.ok(manifest.actions.agentTools.includes(name));
    }
    // The basket, the order and the page state stay on the page.
    for (const name of ["get_shop_state", "set_basket_metres", "place_demo_order"]) {
      assert.equal(shared.has(name), false, `${name} is shared with other sites.`);
    }
  }

  /**
   * The shared write keeps the page's name, add_to_basket, but is its own action: it
   * opens this site's window, for the studio only, takes no personal details and is in
   * actions.agentTools, so the studio's agents get it.
   */
  static async testWriteIsForTheStudioOnly() {
    const manifest = JSON.parse(await readFile(new URL("../agent-manifest.json", import.meta.url), "utf8"));
    const write = (await BridgeActionsTest.shared()).get("add_to_basket");
    const pageWrite = BridgeActionsTest.page().get("add_to_basket");
    assert.equal(write.effect, "write");
    assert.equal(write.availability, "bridge");
    assert.equal(write.confirmsInWindow, true, "The window's own buttons confirm the add.");
    assert.deepEqual(write.callerOrigins, [BridgeActionsTest.STUDIO]);
    assert.notEqual(write.execute, pageWrite.execute, "The bridge must not run the page's own add.");
    assert.equal(pageWrite.availability, undefined, "The page's add_to_basket stays local-only.");
    assert.deepEqual(Object.keys(write.inputSchema.properties), ["fabricId", "colourId", "metres"]);
    assert.ok(write.description.includes("never ask for any"), "The description says not to ask for personal details.");
    assert.ok(write.description.includes("Call it only when the visitor asks"));
    assert.ok(manifest.actions.agentTools.includes("add_to_basket"));
  }

  /**
   * The shared reads answer as a fresh visit to the page would, and leave out the
   * basket, even when this tab's page has one.
   */
  static async testReadsGivePublicFactsOnly() {
    App.page.addToBasket({fabricId: "cotton-poplin", colourId: "navy", metres: 3});
    const shared = await BridgeActionsTest.shared();
    const question = {colour: "navy", minWidthCm: 150, goodFor: "a-line", minMetres: 2.2};
    const found = await shared.get("search_fabrics").execute(question);
    assert.deepEqual(found.fabrics.map((f) => f.id), ["cotton-poplin", "cotton-drill"]);
    const fresh = new ShopPage().searchFabrics(question);
    for (const fabric of fresh.fabrics) {
      for (const colour of fabric.colours) {
        delete colour.inBasketMetres;
      }
    }
    assert.deepEqual(found, fresh);
    const cut = await shared.get("check_stock").execute({fabricId: "cotton-poplin", colourId: "navy", metres: 2.2});
    // £9.50 x 2.2 = £20.90, from the 18.5 m in stock.
    assert.deepEqual([cut.ok, cut.available, cut.inStockMetres, cut.price, cut.pricePence], [true, true, 18.5, "£20.90", 2090]);
    const short = await shared.get("check_stock").execute({fabricId: "oxblood-crepe", colourId: "oxblood", metres: 1.3});
    assert.deepEqual([short.available, short.reason], [false, "Only 1.2 m of Oxblood crepe in Oxblood is in stock."]);
    const refused = await shared.get("check_stock").execute({fabricId: "cotton-poplin", colourId: "navy", metres: 0.25});
    assert.equal(refused.ok, false);
    for (const result of [found, cut, short]) {
      assert.ok(!BridgeActionsTest.BASKET_FIELDS.test(JSON.stringify(result)), "A shared read gave basket facts.");
    }
  }

  /**
   * A cut the shop would refuse gets the shop's own reason at once, and the window shows
   * nothing.
   */
  static testWriteRefusesBeforeTheWindow() {
    BridgeActionsTest.freshWindow();
    for (const args of [
      {fabricId: "oxblood-crepe", colourId: "oxblood", metres: 1.3},
      {fabricId: "cotton-poplin", colourId: "coral", metres: 0.5},
      {fabricId: "cotton-poplin", colourId: "navy", metres: 1.25},
      {fabricId: "cotton-poplin", colourId: "tartan", metres: 1},
    ]) {
      const result = BasketWindow.start(args, {callerOrigin: BridgeActionsTest.STUDIO});
      assert.deepEqual(result, {ok: false, reason: new ShopPage().checkStock(args).reason});
      assert.ok(result.reason);
    }
    assert.equal(document.body.children.length, 0);
  }

  /**
   * The window shows the fabric, colour, length and price, adds the cut on "Add to my
   * basket", links to the shop page with that line, and gives the caller only the
   * reference and the cut.
   */
  static async testWriteAddsAndLinksToTheShop() {
    BridgeActionsTest.freshWindow();
    const storage = new MemoryStorage();
    await withStorage(storage, async () => {
      const answer = BasketWindow.start({fabricId: "cotton-velvet", colourId: "midnight", metres: 2.3}, {callerOrigin: BridgeActionsTest.STUDIO});
      assert.ok(answer instanceof Promise);
      // The bridge page has no viewport tag of its own; without one a phone shows the
      // window at desktop width.
      const viewport = document.head.querySelectorAll("meta").filter((m) => m.name === "viewport");
      assert.deepEqual(viewport.map((m) => m.content), ["width=device-width, initial-scale=1"]);
      const summary = BridgeActionsTest.find(document.body, (element) => element.tag === "dl");
      const rows = summary.children.map((element) => element.textContent);
      // £22.00 x 2.3 = £50.60.
      assert.deepEqual(rows, ["Fabric", "Cotton velvet", "Colour", "Midnight", "Length", "2.3 m", "Price per metre", "£22.00", "Price for this cut", "£50.60"]);
      assert.ok(BridgeActionsTest.find(document.body, (element) => element.textContent.includes("The assistant on 127.0.0.1:8080 asked us")));
      assert.ok(BridgeActionsTest.find(document.body, (element) => element.textContent.includes("kept in your bag")));
      BridgeActionsTest.byText("Add to my bag").dispatch("click");
      BridgeActionsTest.byText("Added to your bag");
      const link = BridgeActionsTest.byText("Open my bag at The Remnant Room");
      // Like a bag window, the link always carries the cut. The shop adds only
      // what its basket lacks, so opening it now adds nothing twice.
      assert.ok(link.href.endsWith("/#basket=cotton-velvet:midnight:2.3"), link.href);
      assert.equal(link.target, "_blank");
      assert.equal(link.rel, "noopener");
      assert.equal(link.focused, true);
      // "Back to the chat" leaves the cut in the basket: a fresh shop page, as a later visit
      // or another tab sees it, has it.
      BridgeActionsTest.byText("Back to the chat").dispatch("click");
      const result = await answer;
      const shop = new ShopPage({store: BasketStore.browser()});
      assert.deepEqual(shop.getState().basket.lines.map((l) => [l.fabricId, l.colourId, l.metres]), [["cotton-velvet", "midnight", 2.3]]);
      assert.equal(shop.getState().basket.subtotal, "£50.60");
      const opened = shop.addLinesFromLink(new URL(link.href).hash);
      assert.deepEqual([opened.added.length, opened.already.length], [0, 1]);
      assert.equal(shop.getState().basket.subtotal, "£50.60");
      assert.deepEqual(Object.keys(result), ["ok", "addedToBasket", "reference", "added", "basket", "shopUrl", "message"]);
      assert.equal(result.addedToBasket, true);
      assert.match(result.reference, /^RRB-[A-HJ-NP-Z2-9]{6}$/);
      assert.deepEqual(result.added, {fabricId: "cotton-velvet", colourId: "midnight", fabricName: "Cotton velvet", colourName: "Midnight", metres: 2.3, price: "£50.60"});
      assert.deepEqual(result.basket, {lineCount: 1, subtotal: "£50.60"});
      assert.equal(result.shopUrl, link.href);
      assert.match(result.message, /is in the visitor's bag/);
      assert.ok(BridgeActionsTest.byText(result.reference));
    });
  }

  /**
   * Without browser storage the window says the cut is not in a basket and gives the link
   * that adds it; the result says so too.
   */
  static async testWriteWithoutStorage() {
    BridgeActionsTest.freshWindow();
    const answer = BasketWindow.start({fabricId: "cotton-velvet", colourId: "midnight", metres: 2.3}, {callerOrigin: BridgeActionsTest.STUDIO});
    assert.ok(BridgeActionsTest.find(document.body, (element) => element.textContent.includes("cannot hold a bag here")));
    BridgeActionsTest.byText(BasketWindow.LINK_LABEL).dispatch("click");
    BridgeActionsTest.byText("Not in a bag yet: open the shop to add it");
    const link = BridgeActionsTest.byText("Open the shop with this in my bag");
    assert.ok(link.href.endsWith("/#basket=cotton-velvet:midnight:2.3"));
    // The link carries the line the shop page adds, through its own addToBasket.
    const shop = new ShopPage();
    const carried = shop.addLinesFromLink(new URL(link.href).hash);
    assert.deepEqual(carried.added.map((l) => [l.fabricId, l.colourId, l.metres]), [["cotton-velvet", "midnight", 2.3]]);
    assert.equal(shop.getState().basket.subtotal, "£50.60");
    BridgeActionsTest.byText("Back to the chat without adding").dispatch("click");
    const result = await answer;
    assert.deepEqual(Object.keys(result), ["ok", "addedToBasket", "reference", "added", "shopUrl", "linkOpened", "message"]);
    assert.deepEqual([result.ok, result.addedToBasket, result.linkOpened], [true, false, false]);
    assert.equal(result.shopUrl, link.href);
    assert.match(result.message, /^Not in a bag yet/);
  }

  /**
   * A second add counts what is already in the saved basket.
   */
  static async testWriteCountsSavedBasket() {
    BridgeActionsTest.freshWindow();
    await withStorage(new MemoryStorage(), async () => {
      const shop = new ShopPage({store: BasketStore.browser()});
      const stock = shop.checkStock({fabricId: "cotton-velvet", colourId: "midnight", metres: 0.5});
      const colour = shop.findColour("cotton-velvet", "midnight").colour;
      assert.equal(shop.addToBasket({fabricId: "cotton-velvet", colourId: "midnight", metres: colour.stockMetres}).ok, true);
      assert.equal(stock.ok, true);
      const result = BasketWindow.start({fabricId: "cotton-velvet", colourId: "midnight", metres: 0.5}, {callerOrigin: BridgeActionsTest.STUDIO});
      assert.equal(result.ok, false);
      assert.match(result.reason, /already have/);
      assert.equal(document.body.children.length, 0);
    });
  }

  /**
   * Cancel adds nothing and tells the caller so.
   */
  static async testWriteCancel() {
    BridgeActionsTest.freshWindow();
    const answer = BasketWindow.start({fabricId: "nylon-ripstop", colourId: "graphite", metres: 1}, {callerOrigin: BridgeActionsTest.STUDIO});
    BridgeActionsTest.byText("Cancel").dispatch("click");
    assert.deepEqual(await answer, {ok: false, reason: "The visitor cancelled in the shop's window. Nothing was added."});
    assert.equal(BridgeActionsTest.find(document.body, (element) => element.textContent === "Add to my bag"), null);
  }

  /**
   * Basket links round-trip, and parts that are not basket lines are reported, not added.
   */
  static testBasketLinks() {
    const lines = [
      {fabricId: "cotton-poplin", colourId: "navy", metres: 2.2},
      {fabricId: "cupro-lining", colourId: "bottle-green", metres: 0.5},
    ];
    assert.equal(basketHash(lines), "#basket=cotton-poplin:navy:2.2,cupro-lining:bottle-green:0.5");
    assert.deepEqual(parseBasketHash(basketHash(lines)), {lines: lines, malformed: [], problems: []});
    assert.equal(parseBasketHash("#basket"), null);
    assert.equal(parseBasketHash("#fabrics"), null);
    const mixed = parseBasketHash("#basket=a:b,c:d:e,Upper:case:1,x:y:-1,ok:fine:1.5");
    assert.deepEqual([mixed.lines, mixed.malformed], [
      [{fabricId: "ok", colourId: "fine", metres: 1.5}],
      ["a:b", "c:d:e", "Upper:case:1", "x:y:-1"],
    ]);
    assert.deepEqual(mixed.problems.map((p) => p.line), mixed.malformed);
    assert.match(basketLinkProblem("a:b"), /isn't a bag line/);
    assert.match(basketLinkProblem("x:y:-1"), /metres/);
    assert.doesNotMatch(basketLinkProblem("Upper:case:1"), /search|Fabrics/);
    const many = Array.from({length: 25}, () => "cotton-poplin:white:0.5").join(",");
    assert.equal(parseBasketHash(`#basket=${many}`).lines.length, 20);
  }
}

test("both reads are shared with every site, with the page's name and input", BridgeActionsTest.testReadsAreForEverySite);
test("the shared add_to_basket is a window write for the studio only", BridgeActionsTest.testWriteIsForTheStudioOnly);
test("the shared reads give public catalogue facts, never the basket", BridgeActionsTest.testReadsGivePublicFactsOnly);
test("the shared add refuses a cut the shop refuses, before the window shows anything", BridgeActionsTest.testWriteRefusesBeforeTheWindow);
test("the shared add saves the cut in the browser basket the shop page shows", BridgeActionsTest.testWriteAddsAndLinksToTheShop);
test("without browser storage the shared add says it is not in a basket and gives the link", BridgeActionsTest.testWriteWithoutStorage);
test("a second shared add counts what is already in the saved basket", BridgeActionsTest.testWriteCountsSavedBasket);
test("cancelling the shared add adds nothing", BridgeActionsTest.testWriteCancel);
test("basket links round-trip and skip what is not a basket line", BridgeActionsTest.testBasketLinks);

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

test("closing the window after adding still tells the chat the cut is in the basket", async () => {
  BridgeActionsTest.freshWindow();
  await withStorage(new MemoryStorage(), () => withClosableWindow(async (close) => {
    const answer = BasketWindow.start({fabricId: "cotton-velvet", colourId: "midnight", metres: 2.3}, {callerOrigin: BridgeActionsTest.STUDIO});
    BridgeActionsTest.byText("Add to my bag").dispatch("click");
    close();
    const result = await answer;
    assert.equal(result.ok, true);
    assert.equal(result.addedToBasket, true);
  }));
});

test("closing the window before adding is a cancel, never 'outcome unknown'", async () => {
  BridgeActionsTest.freshWindow();
  await withClosableWindow(async (close) => {
    const answer = BasketWindow.start({fabricId: "cotton-velvet", colourId: "midnight", metres: 2.3}, {callerOrigin: BridgeActionsTest.STUDIO});
    close();
    assert.deepEqual(await answer, {ok: false, reason: "The visitor closed the shop's window without adding anything. Nothing was added."});
  });
});

/** Run fn with a window that can lose the focus, as when the visitor goes back to the chat. */
async function withFocusableWindow(fn) {
  const listeners = [];
  globalThis.addEventListener = (type, listener) => listeners.push([type, listener]);
  const leave = () => { for (const [type, listener] of listeners) if (type === "blur") listener(); };
  try {
    return await fn(leave);
  } finally {
    delete globalThis.addEventListener;
  }
}

test("going back to the chat without a button still tells it the cut is in the bag", async () => {
  BridgeActionsTest.freshWindow();
  await withStorage(new MemoryStorage(), () => withFocusableWindow(async (leave) => {
    const answer = BasketWindow.start({fabricId: "cotton-velvet", colourId: "midnight", metres: 2.3}, {callerOrigin: BridgeActionsTest.STUDIO});
    leave(); // looking away before answering is no answer
    BridgeActionsTest.byText("Add to my bag").dispatch("click");
    leave();
    const result = await answer;
    assert.deepEqual([result.ok, result.addedToBasket], [true, true]);
  }));
});

test("a shop window left open after adding answers the chat by itself", async (t) => {
  BridgeActionsTest.freshWindow();
  t.mock.timers.enable({ apis: ["setTimeout"] });
  await withStorage(new MemoryStorage(), async () => {
    const answer = BasketWindow.start({fabricId: "cotton-velvet", colourId: "midnight", metres: 2.3}, {callerOrigin: BridgeActionsTest.STUDIO});
    BridgeActionsTest.byText("Add to my bag").dispatch("click");
    t.mock.timers.tick(BasketWindow.READ_MS);
    const result = await answer;
    assert.deepEqual([result.ok, result.addedToBasket], [true, true]);
  });
});
