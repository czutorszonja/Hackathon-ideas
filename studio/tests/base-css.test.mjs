// The shared style base (css/base.css): one file, byte-identical on every SZUGAR site, with the
// one family (DM Sans, self-hosted under the SIL OFL) and the studio-line tokens. Each page links
// it before its own styles.css. The designer sites get their copy from designers/sync.mjs.
// Run from the repository root: node --test studio/tests/base-css.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const ROOT = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");
const bytes = (path) => readFileSync(new URL(path, ROOT));
// The three sources; the two designer sites are generated from designers/_template.
const SITES = ["studio", "designers/_template", "fabric-shop"];
const GENERATED = ["designers/pipacs", "designers/kavics"];
const WOFF2 = ["dm-sans-latin-400-normal.woff2", "dm-sans-latin-500-normal.woff2", "dm-sans-latin-600-normal.woff2"];
const MASTER = read("studio/css/base.css");

test("the three base.css copies are byte-identical (and the synced designer copies too)", () => {
  for (const site of SITES.slice(1)) assert.equal(read(`${site}/css/base.css`), MASTER, `${site}/css/base.css differs from studio/css/base.css`);
  for (const site of GENERATED) {
    if (existsSync(new URL(`${site}/css/base.css`, ROOT))) assert.equal(read(`${site}/css/base.css`), MASTER, `${site}/css/base.css is stale: run node designers/sync.mjs`);
  }
});

test("base.css declares only DM Sans, from the site's own fonts folder, with swap", () => {
  const faces = [...MASTER.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
  assert.ok(faces.length >= 3);
  const files = [];
  for (const face of faces) {
    const family = /font-family:\s*"([^"]+)"/.exec(face)[1];
    assert.match(family, /^DM Sans( Fallback)?$/, `only DM Sans faces (${family})`);
    if (family === "DM Sans") {
      assert.match(face, /font-display:\s*swap/);
      const url = /url\("([^"]+)"\)/.exec(face)[1];
      assert.match(url, /^\.\.\/fonts\/dm-sans-latin-\d00-normal\.woff2$/);
      files.push(url.slice("../fonts/".length));
    } else {
      // the metric-matched fallback only names local fonts
      assert.doesNotMatch(face, /url\(/);
      assert.match(face, /size-adjust:/);
    }
  }
  assert.deepEqual(files.sort(), WOFF2);
  assert.doesNotMatch(MASTER, /@import|url\(["']?https?:/, "nothing from other hosts");
  // the family token starts with DM Sans, and every older family token is an alias of it
  assert.match(MASTER, /--font: "DM Sans", "DM Sans Fallback", system-ui,/);
  for (const alias of ["display", "accent-font", "mono", "sans", "serif", "body", "ed-disp", "ed-name", "ed-label", "ux-font", "ns-font"]) {
    assert.match(MASTER, new RegExp(`--${alias}: var\\(--font\\);`), `--${alias} is an alias of --font`);
  }
});

test("base.css holds the studio-line tokens, flat ivory ground, and no capitals or tracking", () => {
  const tokens = { ground: "#F6F2EA", "ground-2": "#ECE6DC", surface: "#FBF9F5", "surface-2": "#FFFFFF", ink: "#17161A", "ink-2": "#47443F", "ink-3": "#635E57",
    line: "#DCD5C9", "line-strong": "#8A8378", "on-ink": "#F6F2EA", silver: "#A7ABB0", "silver-ink": "#5B6067", ok: "#1E6B4A", warn: "#805300", error: "#B3122B", "error-soft": "#F7E3E6",
    stage: "#CFC9BF", "stage-2": "#B9B2A7" };
  for (const [name, hex] of Object.entries(tokens)) assert.match(MASTER, new RegExp(`--${name}: ${hex};`), `--${name}`);
  assert.match(MASTER, /--accent: var\(--ink\);/, "the Studio's accent is ink");
  for (const role of ["display", "heading", "sub", "body", "small"]) assert.match(MASTER, new RegExp(`--fs-${role}: `));
  // everything after the font faces sits in the cascade layer "base", so site rules always win
  assert.match(MASTER, /@layer base \{/);
  const body = /\n {2}body \{([^}]*)\}/.exec(MASTER)[1];
  assert.match(body, /background: var\(--ground\);/);
  assert.doesNotMatch(body, /gradient|background-image/);
  assert.doesNotMatch(MASTER, /text-transform:\s*uppercase/);
  assert.doesNotMatch(MASTER, /letter-spacing:\s*\.?\d*[1-9]/, "no positive letter-spacing");
  assert.doesNotMatch(MASTER, /monospace/);
});

test("each site ships the three DM Sans files and the OFL text, identical to the studio's", () => {
  for (const site of SITES) {
    for (const file of [...WOFF2, "OFL-DMSans.txt"]) {
      const url = new URL(`${site}/fonts/${file}`, ROOT);
      assert.ok(existsSync(url), `${site}/fonts/${file} is missing`);
      assert.ok(bytes(`${site}/fonts/${file}`).equals(bytes(`studio/fonts/${file}`)), `${site}/fonts/${file} differs from the studio's`);
    }
  }
  const ofl = read("studio/fonts/OFL-DMSans.txt");
  assert.match(ofl, /SIL Open Font License, Version 1\.1/);
  assert.match(ofl, /The DM Sans Project Authors/);
  for (const file of WOFF2) assert.ok(bytes(`studio/fonts/${file}`).subarray(0, 4).toString("latin1") === "wOF2", `${file} is a WOFF2 file`);
});

test("each page links css/base.css before styles.css and preloads DM Sans 400 only", () => {
  for (const site of SITES) {
    const html = read(`${site}/index.html`);
    const base = html.indexOf('<link rel="stylesheet" href="css/base.css">');
    const own = html.indexOf('<link rel="stylesheet" href="styles.css">');
    assert.ok(base > 0, `${site}/index.html does not link css/base.css`);
    assert.ok(own > base, `${site}/index.html links styles.css before css/base.css`);
    const fonts = [...html.matchAll(/<link rel="preload"[^>]*as="font"[^>]*>/g)].map((m) => m[0]);
    assert.deepEqual(fonts, ['<link rel="preload" href="fonts/dm-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>'], `${site}: one font preload, DM Sans 400`);
  }
  const studio = read("studio/index.html");
  assert.match(studio, /<meta name="theme-color" content="#F6F2EA" media="\(prefers-color-scheme: light\)">/);
  assert.match(studio, /<meta name="theme-color" content="#141312" media="\(prefers-color-scheme: dark\)">/);
});

test("each site's stylesheet reads the base: flat body, the runtime in DM Sans, no grid", () => {
  for (const site of SITES) {
    const css = read(`${site}/styles.css`);
    const body = /\nbody \{([^}]*)\}/.exec(css)[1];
    assert.match(body, /background: var\(--ground\);/, `${site}: flat ivory body`);
    assert.doesNotMatch(body, /gradient|background-image/, `${site}: no grid or light on the body`);
    assert.match(body, /var\(--font\)/, `${site}: body in the one family`);
    assert.match(css, /#agent-app \{\s*--ns-font: var\(--font\);/, `${site}: the assistant runtime in DM Sans`);
    // the kit's card summary: sentence case, no tracking, the kit's own font token
    assert.match(css, /\.more--card > \.more__sum \{ font: 600 1rem\/1\.3 var\(--ux-font, sans-serif\); \}/);
  }
});

test("designers/sync.mjs copies css/ into each designer site", () => {
  const src = read("designers/sync.mjs");
  const shared = /const SHARED = \[([\s\S]*?)\];/.exec(src)[1];
  assert.match(shared, /"css"/);
});
