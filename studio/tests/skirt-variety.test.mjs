// Founder, 28 Dec 2026: "all of the dresses that are designed in the studio comes with a bottom like this". The guide every
// designing AI reads named godets as a first choice, so nearly every dress ended in the same mermaid hem, and that hem was
// drawn standing out like a shelf. These keep both from coming back.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { StudioPage } from "../js/app.js";
import { STARTS, dealStart } from "../js/designer.js";
import { ReferenceStore } from "../js/references.js";
import { buildOutfit, bodyGirths } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";

const page = () => { const p = new StudioPage({ references: new ReferenceStore({ storage: null }) }); p.startBare(); return p; };
const BRIEF = { concept: "A line.", silhouette: "Slim.", front: "Plain.", back: "Plain.", construction: "Seams.", fabric: "Crepe.", not: "Loud.", borrowed: [] };
const skirt = (cut, name = "S") => JSON.stringify({ name, brief: BRIEF, note: "One skirt.", pieces: [{ kind: "skirt-length", cut: { skirt: cut } }] });

test("the guide sends no design to a mermaid hem unless the brief wants one, and shuts out no other skirt", async () => {
  const p = page(), { guide } = await p.startDesign({ mode: "create", request: "surprise me" }), words = [guide.method, ...guide.notes.map((n) => n.text)].join("\n");
  assert.doesNotMatch(words, /first choices[^.]*godet/i); assert.doesNotMatch(words, /godets that open below the knee/);
  assert.doesNotMatch(words, /circle skirts only when asked/);
  assert.match(words, /a mermaid hem \(godet, trumpet\) only when the brief wants one/);
  assert.match(guide.method, /build on `start`/, "the method, which is never dropped, says to use the shape dealt");
  assert.doesNotMatch(await readFile(new URL("../js/design-notes.js", import.meta.url), "utf8"), /circle skirts only when asked/);
});

test("every new design is dealt its own outline to start from, away from what the last looks had", async () => {
  const p = page(), seen = new Set();
  for (let i = 0; i < 40; i++) seen.add((await p.startDesign({ mode: "create", request: "a dress for a sun goddess" })).start.bottom);
  assert.ok(seen.size >= 5, [...seen].join("; ")); assert.ok([...seen].every((s) => /^skirt silhouette/.test(s) && !/godet|trumpet|tiered/.test(s)), "a dress has a skirt, and not that one");
  assert.match((await p.startDesign({ mode: "create", request: "surprise me" })).start.how, /their words and photos always win/);
  assert.equal((await p.startDesign({ mode: "edit", request: "longer" })).start, undefined, "an edit keeps its look");
  // what was just worn is not dealt again
  const looks = [{ pieces: [{ kind: "skirt-length", cut: { skirt: { silhouette: "flared" } } }, { kind: "bodice", cut: { neck: { style: "square" } } }] }];
  for (let i = 0; i < 30; i++) { const s = dealStart("a dress", looks, () => i / 30); assert.doesNotMatch(s.bottom, /flared/); assert.doesNotMatch(s.neck, /square/); }
  for (let i = 0; i < 10; i++) assert.match(dealStart("a jumpsuit", [], () => i / 10).bottom, /^leg silhouette/);
  // every outline dealt is one the studio can cut
  const cut = (kind, c) => { const r = page().makeDesign({ mode: "create", scope: "new", design: JSON.stringify({ name: "x", brief: BRIEF, note: "One piece.", pieces: [{ kind, cut: c }] }) }); assert.equal(r.ok, true, `${kind} ${JSON.stringify(c)}: ${r.reason}`); };
  for (const [silhouette, length] of STARTS.skirt) cut("skirt-length", { skirt: { silhouette, length } });
  for (const [silhouette, length] of STARTS.legs) cut("trouser-leg", { leg: { silhouette, length } });
  for (const style of STARTS.neck) cut("bodice", { neck: { style } });
  for (const s of STARTS.sleeve) if (s) cut("sleeve", { sleeve: { profile: s[0], length: s[1] } });
});

/** The skirt's half width seen from the front, by height from its hem up. */
function outline(cut) {
  const p = page(); const r = p.makeDesign({ mode: "create", scope: "new", design: skirt(cut) }); assert.equal(r.ok, true, r.reason);
  const profile = mannequinProfile(p.figure || {}), built = buildOutfit(p.previewDrafts(), profile, { girths: bodyGirths(profile) });
  const P = built.modules.find((m) => m.kind === "skirt-length").mesh.positions, at = new Map(); let low = Infinity;
  for (let i = 0; i < P.length; i += 3) low = Math.min(low, P[i + 1]);
  for (let i = 0; i < P.length; i += 3) { const k = Math.floor((P[i + 1] - low) / 3); at.set(k, Math.max(at.get(k) || 0, Math.hypot(P[i], P[i + 2]))); }
  return [...at.entries()].sort((a, b) => a[0] - b[0]).map(([, w]) => w);
}

test("a mermaid skirt is slim, then opens in a curve to its hem: it never stands out like a shelf", () => {
  for (const cut of [{ silhouette: "godet", length: "maxi" }, { silhouette: "godet", length: "midi" }, { silhouette: "godet", length: "maxi", godets: { count: 6, widthCm: 30, depthCm: 35 } }, { silhouette: "godet", length: "floor", godets: { count: 8, widthCm: 25, depthCm: 40 } }, { silhouette: "trumpet", length: "maxi" }, { silhouette: "trumpet", length: "midi" }]) {
    const w = outline(cut), what = `${JSON.stringify(cut)}: ${w.map((x) => x.toFixed(1)).join(" ")}`, slim = w.at(-1), out = w[0] - slim;
    assert.ok(out > 4, `opens: ${what}`);
    const steps = w.slice(0, -1).map((x, i) => x - w[i + 1]);
    assert.ok(Math.max(...steps) < 3.6, `no step wider than it is high: ${what}`);
    const half = w.findIndex((x) => x < slim + 0.12 * out) >> 1;
    assert.ok(w[half] - slim < 0.62 * out, `more of it opens low than high: ${what}`);
  }
});
