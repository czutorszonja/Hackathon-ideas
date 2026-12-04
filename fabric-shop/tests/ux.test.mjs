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
  for (const id of ["header-basket", "basket-count", "main", "hero-h", "demo-notice", "year-note", "fabrics", "fabrics-h", "results-count", "filters",
    "f-query", "f-fibre", "f-colour", "f-width", "f-goodfor", "fabric-grid", "basket", "basket-h", "basket-live", "basket-note", "basket-empty", "basket-lines",
    "basket-foot", "basket-subtotal", "checkout", "checkout-h", "checkout-error", "checkout-form", "c-name", "c-email", "c-pickup", "c-post", "address-row",
    "c-address", "review", "review-h", "review-lines", "review-subtotal", "review-delivery", "review-total", "review-who", "review-how", "review-back",
    "review-place", "confirmation", "confirm-h", "confirm-number", "confirm-lines", "confirm-total", "confirm-how", "confirm-dismiss", "policies",
    "policies-h", "policies-body", "assistant", "assistant-heading", "assistant-status", "agent-app"]) {
    assert.ok(HTML.includes(` id="${id}"`), `index.html lost #${id}`);
  }
  // the selects stay in the filter form, so its submit and reset work as before
  const form = /<form class="filters" id="filters"[\s\S]*?<\/form>/.exec(HTML)[0];
  for (const id of ["f-query", "f-fibre", "f-colour", "f-width", "f-goodfor", "filters-toggle", "filters-more", "chip-pairs"]) assert.ok(form.includes(`id="${id}"`), id);
  assert.match(form, /<button type="reset"/);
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

test("Filters opens the selects in place, and the pairs chip sets the same Good for filter", () => {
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
  assert.equal(toggle.textContent, "Filters (1)");
  assert.equal($("results-count").textContent, `Showing ${s.visibleFabricIds.length} of ${s.catalogue.length} fabrics`);
  assert.ok(s.visibleFabricIds.every((id) => s.catalogue.find((f) => f.id === id).reversiblePair));
  // again: off
  $("chip-pairs").dispatch("click");
  assert.equal(App.page.getState().filters.goodFor, "");
  assert.equal($("chip-pairs").getAttribute("aria-pressed"), "false");
  assert.equal(toggle.textContent, "Filters");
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
  assert.equal($("basket-bar-go").textContent, "Basket and checkout");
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

test("the hero has one short demo line; the footer says the rest", () => {
  assert.equal($("demo-notice").textContent, "Demo shop: nothing is charged or posted.");
  assert.match(HTML, /<footer[\s\S]*Nothing is sold, cut or posted\. Mills, origins, prices and stock are examples\./);
  // the agent still reads the shop's full notice
  assert.match(App.page.getState().demo, /made-up demo shop/);
});
