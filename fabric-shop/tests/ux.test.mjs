// The simpler phone layout (the shared ux-kit): every control the page had is still there,
// the new controls drive the same page methods, and the bottom bar and header show each
// basket change. Run: node --test "fabric-shop/tests/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";

const HTML = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const CSS = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

globalThis.document = StubDocument.fromHtml(HTML, "http://localhost:8081/");
globalThis.Option = StubOption;
globalThis.requestAnimationFrame = (callback) => callback();
const { App } = await import("../js/shop.js");
const $ = (id) => document.getElementById(id);

test("every id the page had before the phone layout is still in index.html", () => {
  // The fabric-first redesign removed the hero's demo pill (#demo-notice: the demo status is in
  // the footer and at checkout) and its hours line (#year-note: today's hours are on the
  // Collect option and in "Find us"). Every other id stays, and the new controls have ids. The
  // cloth chips follow the stock: the capsule's crepe, then the everyday cloths.
  for (const id of ["header-basket", "basket-count", "main", "hero-h", "fabrics", "fabrics-h", "results-count", "filters",
    "f-query", "f-fibre", "f-colour", "f-width", "f-goodfor", "fabric-grid", "basket", "basket-h", "basket-live", "basket-note", "basket-empty", "basket-lines",
    "basket-foot", "basket-subtotal", "checkout", "checkout-h", "checkout-error", "checkout-form", "c-name", "c-email", "c-pickup", "c-post", "address-row",
    "c-address", "review", "review-h", "review-lines", "review-subtotal", "review-delivery", "review-total", "review-who", "review-how", "review-back",
    "review-place", "confirmation", "confirm-h", "confirm-number", "confirm-lines", "confirm-total", "confirm-how", "confirm-dismiss", "policies",
    "policies-h", "policies-body", "assistant", "assistant-heading", "assistant-status", "agent-app",
    "ask-open", "checkout-open", "pickup-hours", "chip-pairs-hint", "chip-crepe", "chip-cotton", "chip-denim", "chip-silk", "chip-velvet"]) {
    assert.ok(HTML.includes(` id="${id}"`), `index.html lost #${id}`);
  }
  // the selects stay in the filter form, so its submit and reset work as before
  const form = /<form class="filters" id="filters"[\s\S]*?<\/form>/.exec(HTML)[0];
  for (const id of ["f-query", "f-fibre", "f-colour", "f-width", "f-goodfor", "filters-toggle", "filters-more", "chip-pairs", "chip-crepe", "chip-velvet"]) assert.ok(form.includes(`id="${id}"`), id);
  assert.match(form, /<button type="reset"/);
  for (const gone of ['id="demo-notice"', 'id="year-note"', 'class="hero-art"', 'class="eyebrow"', 'class="lede"', "Browse fabrics"]) assert.ok(!HTML.includes(gone), gone);
});

test("the page loads the kit, and the bottom bar comes after <main>", () => {
  assert.ok(HTML.includes('<script src="js/ux.js" defer></script>'));
  assert.ok(HTML.indexOf('<script src="js/ux.js" defer></script>') < HTML.indexOf('<script type="module" src="js/shop.js">'));
  const bar = HTML.indexOf('id="action-bar"');
  assert.ok(bar > HTML.indexOf("</main>"));
  for (const id of ["basket-bar", "basket-bar-total", "basket-bar-go"]) assert.ok(HTML.indexOf(`id="${id}"`) > bar, id);
  // the bar steps aside for the basket, the checkout and the receipt
  for (const id of ["basket", "checkout", "confirmation"]) assert.match(HTML, new RegExp(`id="${id}"[^>]*data-ux-bar-hide`));
  // the assistant stays a literal section with its mount points
  assert.match(HTML, /<section id="assistant"[\s\S]*?id="agent-app"[\s\S]*?data-ns-slot="chat"[\s\S]*?<\/section>/);
});

test("the kit's CSS block is the studio's, and reads only its own tokens", () => {
  const block = (css) => css.slice(css.indexOf("ux-kit (shared"), css.indexOf("/* ux-kit end */"));
  const kit = block(CSS);
  assert.ok(kit.length > 1000);
  for (const v of kit.match(/var\(--[\w-]+/g)) assert.match(v, /var\(--(ux-[\w-]+|head-h|bar-h)$/, v);
  // the Ask sheet rules sit inside the block here; the studio loads the same rules from
  // css/ask.css, so with them taken out the block is the studio's, byte for byte
  const sheetOf = (css) => {
    const a = css.indexOf("/* ux-kit Ask sheet");
    const end = "/* ux-kit Ask sheet end */\n";
    const b = css.indexOf(end);
    return a >= 0 && b > a ? css.slice(a, b + end.length) : "";
  };
  const sheet = sheetOf(kit);
  assert.ok(sheet.length > 1500, "the ux-kit block holds the Ask sheet rules");
  const studio = new URL("../../studio/styles.css", import.meta.url);
  const ask = new URL("../../studio/css/ask.css", import.meta.url);
  if (existsSync(studio)) {
    const studioKit = block(readFileSync(studio, "utf8"));
    assert.equal(kit.replace(sheet, ""), studioKit.replace(sheetOf(studioKit), ""), "The ux-kit block differs from the studio's.");
  }
  if (existsSync(ask)) assert.equal(sheet, sheetOf(readFileSync(ask, "utf8")), "The Ask sheet rules differ from studio/css/ask.css.");
  // the shop keeps its own accent: the kit's primary is the shop's slate, focus is ink
  assert.match(CSS, /--ux-primary: var\(--primary\);/);
  assert.match(CSS, /--ux-focus: var\(--ink\);/);
});

test("More filters opens the selects in place, and the pairs chip sets the same Good for filter", () => {
  // index.html starts it closed (aria-expanded="false", data-open="false")
  assert.match(HTML, /id="filters-toggle" aria-expanded="false" aria-controls="filters-more"/);
  assert.match(HTML, /id="filters-more" data-open="false"/);
  const toggle = $("filters-toggle");
  toggle.dispatch("click");
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  assert.equal($("filters-more").getAttribute("data-open"), "true");
  toggle.dispatch("click");
  assert.equal($("filters-more").getAttribute("data-open"), "false");

  $("chip-pairs").dispatch("click");
  const s = App.page.getState();
  assert.equal(s.filters.goodFor, "reversible");
  assert.equal($("f-goodfor").value, "reversible");
  assert.equal($("chip-pairs").getAttribute("aria-pressed"), "true");
  assert.equal(toggle.textContent, "More filters (1)");
  assert.equal($("results-count").textContent, `${s.visibleFabricIds.length} of ${s.catalogue.length} fabrics`);
  // the pairs line shows only while the chip is on
  assert.match(HTML, /id="chip-pairs-hint" hidden>Each pair is the two faces of a SZUGAR capsule piece, in crepes of the same weight\. Add both in the same length\.</);
  assert.equal($("chip-pairs-hint").hidden, false);
  assert.ok(s.visibleFabricIds.every((id) => s.catalogue.find((f) => f.id === id).reversiblePair));
  // again: off
  $("chip-pairs").dispatch("click");
  assert.equal(App.page.getState().filters.goodFor, "");
  assert.equal($("chip-pairs").getAttribute("aria-pressed"), "false");
  assert.equal($("chip-pairs-hint").hidden, true);
  assert.equal(toggle.textContent, "More filters");
  assert.equal($("results-count").textContent, `${s.catalogue.length} fabrics`);
});

test("a cloth chip sets the search to its cloth, shows it pressed, and clears it when pressed again", () => {
  // the chips are toggle buttons in one group, with the search and "More filters": eight controls
  const chips = /<div class="quick-chips" id="cloth-strip" role="group" aria-label="Quick filters">([\s\S]*?)<\/div>/.exec(HTML)[1];
  assert.equal(chips.match(/<button type="button" class="chip[^"]*"[^>]*aria-pressed="false"/g).length, 6);
  assert.ok(!/<ul class="cloth-strip"/.test(HTML), "The decorative cloth strip is gone.");
  const all = App.page.getState().catalogue.length;
  $("chip-crepe").dispatch("click");
  assert.equal($("f-query").value, "Crepe");
  assert.equal(App.page.getState().filters.query, "Crepe");
  assert.equal($("chip-crepe").getAttribute("aria-pressed"), "true");
  assert.equal($("chip-cotton").getAttribute("aria-pressed"), "false");
  const crepe = App.page.getState().visibleFabricIds;
  assert.deepEqual(crepe.slice(0, 2), ["wool-crepe", "oxblood-crepe"], crepe.join());
  assert.equal($("results-count").textContent, `${crepe.length} of ${all} fabrics`);
  // another chip replaces it
  $("chip-cotton").dispatch("click");
  assert.equal($("f-query").value, "Cotton");
  assert.equal($("chip-crepe").getAttribute("aria-pressed"), "false");
  assert.equal($("chip-cotton").getAttribute("aria-pressed"), "true");
  assert.ok(App.page.getState().visibleFabricIds.length > 1);
  // typing the same word by hand shows the chip pressed too; the chip again clears the search
  $("f-query").value = "cotton ";
  $("filters").dispatch("input");
  assert.equal($("chip-cotton").getAttribute("aria-pressed"), "true");
  $("chip-cotton").dispatch("click");
  assert.equal($("f-query").value, "");
  assert.equal($("chip-cotton").getAttribute("aria-pressed"), "false");
  assert.equal($("results-count").textContent, `${all} fabrics`);
});

test("each basket change shows in the header and the bottom bar, the visitor's or the assistant's", () => {
  assert.equal($("basket-bar-go").hidden, true);
  assert.equal($("basket-chip-total").hidden, true);
  // the same page method the assistant's add_to_basket calls
  const r = App.page.addToBasket({ fabricId: "nylon-ripstop", colourId: "graphite", metres: 1.5 });
  assert.equal(r.ok, true, r.reason);
  assert.equal($("basket-count").textContent, "1");
  assert.equal($("basket-chip-total").textContent, "£24.00");
  assert.equal($("basket-chip-total").hidden, false);
  assert.equal($("basket-bar-total").textContent, "1 cut · £24.00");
  assert.equal($("basket-bar-go").hidden, false);
  assert.equal($("basket-bar-go").textContent, "Bag and checkout");
  assert.equal($("basket-bar-go").getAttribute("href"), "#basket");
});

test("a placed order reads first: no 'basket is empty' under it, and the bar points to it", () => {
  $("c-name").value = "Ada Visitor";
  $("c-email").value = "ada@example.com";
  $("c-pickup").checked = true;
  const r = App.page.placeDemoOrder({ name: "Ada Visitor", email: "ada@example.com", fulfilment: "pickup", expectedVersion: App.page.getState().version });
  assert.equal(r.ok, true, r.reason);
  assert.equal($("confirmation").hidden, false);
  assert.equal($("basket-empty").hidden, true);
  assert.equal($("basket-bar-total").textContent, "Demo order placed");
  assert.equal($("basket-bar-go").textContent, "View order");
  assert.equal($("basket-bar-go").getAttribute("href"), "#confirmation");
  // "Keep browsing" closes the receipt; the empty basket says so again
  $("confirm-dismiss").dispatch("click");
  assert.equal($("basket-empty").hidden, false);
  assert.equal($("basket-bar-go").hidden, true);
});

test("the demo status is said once on browsing screens (the footer) and again at checkout", () => {
  assert.match(HTML, /<footer[\s\S]*A fictional demo shop[\s\S]*Nothing is sold, cut or posted\. Mills, origins, prices and stock are examples\./);
  assert.match(HTML, /<p class="demo-tag">Demo checkout: no payment is taken\.<\/p>/);
  assert.match(HTML, /<h2 id="confirm-h" tabindex="-1">Demo order placed<\/h2>/);
  // outside the checkout, the receipt and the assistant, the page says "demo" once
  const browsing = HTML.slice(HTML.indexOf("<body>"))
    .replace(/<section class="checkout[\s\S]*?<\/section>/, "")
    .replace(/<section class="confirmation[\s\S]*?<\/section>/, "")
    .replace(/<section id="assistant"[\s\S]*?<\/section>/, "")
    .replace(/<[^>]+>/g, " ");
  assert.equal((browsing.match(/\bdemo\b/gi) || []).length, 1, browsing.match(/.{40}\bdemo\b.{40}/gi)?.join(" | "));
  // the agent still reads the shop's full notice
  assert.match(App.page.getState().demo, /made-up demo shop/);
});

test("\"Check out\" reveals the checkout form; an emptied bag closes it again", () => {
  assert.match(HTML, /<section class="checkout panel" id="checkout"[^>]*hidden>/);
  assert.match(HTML, /<p class="fine" id="basket-delivery">Collect free, or tracked post £3\.95 \(free over £60\)<\/p>/);
  const r = App.page.addToBasket({ fabricId: "oxblood-crepe", colourId: "oxblood", metres: 0.5 });
  assert.equal(r.ok, true, r.reason);
  assert.equal($("checkout").hidden, true, "The form waits for Check out.");
  assert.equal($("checkout-open").getAttribute("aria-expanded"), "false");
  $("checkout-open").dispatch("click");
  assert.equal($("checkout").hidden, false);
  assert.equal($("checkout-open").getAttribute("aria-expanded"), "true");
  // today's hours sit on the Collect option
  assert.match($("pickup-hours").textContent, /^(Open today \d\d:\d\d–\d\d:\d\d|Closed today)$/);
  const lines = App.page.getState().basket.lines;
  assert.equal(App.page.setBasketMetres(lines.map((l) => ({ fabricId: l.fabricId, colourId: l.colourId, metres: 0 }))).ok, true);
  assert.equal($("checkout").hidden, true);
  assert.equal($("checkout-open").getAttribute("aria-expanded"), "false");
});

test("the bottom bar is for the bag only: no bar while the bag is empty, Ask stays in the header", () => {
  const calls = [];
  globalThis.UX = { bar: { set: (s) => calls.push(s) }, reveal() {} };
  try {
    App.view.renderBasket();
    assert.deepEqual(calls.at(-1), { status: "", mainLabel: "", mainHref: "#basket", show: false });
    assert.equal(App.page.addToBasket({ fabricId: "nylon-ripstop", colourId: "graphite", metres: 1 }).ok, true);
    assert.equal(calls.at(-1).show, true);
    assert.equal(calls.at(-1).mainLabel, "Bag and checkout");
    const lines = App.page.getState().basket.lines;
    App.page.setBasketMetres(lines.map((l) => ({ fabricId: l.fabricId, colourId: l.colourId, metres: 0 })));
    assert.equal(calls.at(-1).show, false);
  } finally {
    delete globalThis.UX;
  }
  const bar = HTML.slice(HTML.indexOf('id="action-bar"'));
  assert.ok(!/data-ux-ask/.test(bar.slice(0, bar.indexOf("</nav>"))), "The bar holds no Ask.");
  const head = /<header class="masthead">[\s\S]*?<\/header>/.exec(HTML)[0];
  assert.match(head, /<button type="button" class="ask-btn" id="ask-open" data-ux-ask aria-controls="assistant">Ask<\/button>/);
  assert.match(head, /<span class="chip-label">Bag<\/span>/);
  // Ask opens the assistant as the kit's sheet
  assert.match(HTML, /<section id="assistant" class="assistant wrap" aria-labelledby="assistant-heading" data-ux-sheet>/);
});

test("\"Bag\" is the only container word a visitor reads (ids and tool ids keep \"basket\")", () => {
  const text = HTML.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ");
  assert.doesNotMatch(text, /basket/i);
  assert.ok(HTML.includes('id="header-basket"') && HTML.includes('id="basket-bar-go"'), "ids stay");
  for (const attr of HTML.matchAll(/(?:aria-label|placeholder|title)="([^"]*)"/g)) assert.doesNotMatch(attr[1], /basket/i, attr[0]);
  assert.equal($("basket-empty").textContent === undefined || !/basket/i.test($("basket-empty").textContent), true);
});
