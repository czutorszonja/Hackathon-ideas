// The ux-kit (js/ux.js) is shared by the SZUGAR sites and must stay byte-identical, like
// standard.js. The studio's copy is the reference; every other site's copy that exists must
// match it. Its CSS block ("ux-kit" in styles.css) reads only the --ux-* tokens.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const ROOT = new URL("../../", import.meta.url);
const COPIES = ["studio/js/ux.js", "designers/_template/js/ux.js", "designers/pipacs/js/ux.js", "designers/kavics/js/ux.js", "fabric-shop/js/ux.js"];

test("every site's ux.js is byte-identical to the studio's", () => {
  const ref = readFileSync(new URL(COPIES[0], ROOT), "utf8");
  for (const path of COPIES.slice(1)) {
    const url = new URL(path, ROOT);
    if (!existsSync(url)) continue;
    assert.equal(readFileSync(url, "utf8"), ref, `${path} differs from studio/js/ux.js`);
  }
});

test("the kit changes no page state: no App, no fetch, no storage, no agent action", () => {
  const src = readFileSync(new URL(COPIES[0], ROOT), "utf8");
  for (const word of ["App.", "fetch(", "localStorage", "sessionStorage", "indexedDB", "registerActions", "innerHTML"]) {
    assert.ok(!src.includes(word), `ux.js uses ${word}`);
  }
});

test("the studio loads the kit, and every interactive id the page had is still in index.html", () => {
  const html = readFileSync(new URL("studio/index.html", ROOT), "utf8");
  assert.ok(html.includes('<script src="js/ux.js" defer></script>'));
  for (const id of ["measure-form", "m-bust", "m-upperArm", "forget-work", "undo-forget", "fit-form", "fit-band", "fit-groups", "outfit-list", "presets",
    "add-form", "add-kind", "cloth-form", "cloth-print", "join-list", "collective-kind", "collective-grid", "stage", "preview-form", "p-change", "p-change-reset",
    "p-rotate", "fit-statuses", "fit-summary-live", "pattern-pick", "dl-svg", "print-tiles", "paper", "kit-list", "f-width", "f-directional", "layout-pick",
    "fabric-faces", "layout-view", "leftovers", "fabric-notes", "shop-link", "assistant", "assistant-status", "agent-app", "collective-links", "privacy-note", "studio-scope"]) {
    assert.ok(html.includes(`id="${id}"`), `index.html lost #${id}`);
  }
  // the bars come after <main>, so the focus order is header, main, then the action bar
  assert.ok(html.indexOf('id="action-bar"') > html.indexOf("</main>"));
  // the kit's CSS reads only its own tokens
  const css = readFileSync(new URL("studio/styles.css", ROOT), "utf8");
  const kit = css.slice(css.indexOf("ux-kit (shared"), css.indexOf("/* ux-kit end */"));
  assert.ok(kit.length > 1000);
  for (const v of kit.match(/var\(--[\w-]+/g)) assert.match(v, /var\(--(ux-[\w-]+|head-h|bar-h)$/, v);
});
