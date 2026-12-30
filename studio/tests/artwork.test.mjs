// The embroidery and prints as something to have made (artwork.js, artwork-panel.js) and the fabrics that come with
// theirs (fabric-shop/js/catalog.js pattern): what goes on which flat piece, what it would take, and the files.
// The drawing itself needs a browser's canvas and is judged by eye.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { StudioPage, fabricDecor } from "../js/app.js";
import { fabrics, everyFabric, patterned, cloth } from "../js/swatches.js";
import { flatPanel, artworkPlan, waysOf, factsOf, costOf, cutOf, printLayout, PdfFile, RATES } from "../js/artwork.js";
import { stitchWords, printWords } from "../js/artwork-panel.js";
import { checkDecor } from "../js/decoration.js";

const VINE = { work: "embroidery", motif: "vine", place: "all-over", colour: "gold" }, STARS = { work: "print", motif: "star", place: "all-over", colour: "ivory", size: "small" };
function dressed(decor, face = { fabric: "cotton-velvet", colour: "emerald" }) {
  const page = new StudioPage(); page.usePreset("tee-mini"); assert.equal(page.setCloth(null, { side1: face, decor }).ok, true); return page;
}

test("the work is planned on the panels of every piece, never on bands and tabs, and one piece can be asked for alone", () => {
  const page = dressed([VINE]), drafts = page.previewDrafts(), plan = artworkPlan(drafts);
  assert.ok(plan.length >= 4); assert.equal(new Set(plan.map((p) => p.draft.index)).size, page.modules.length);
  for (const p of plan) { assert.match(p.piece.id, /front|back|sleeve|godet/); assert.ok(p.items.every((d) => d.work === "embroidery")); assert.ok(p.copies >= 1); }
  assert.deepEqual([...new Set(artworkPlan(drafts, [0]).map((p) => p.draft.index))], [0]);
  assert.deepEqual(artworkPlan(dressed([]).previewDrafts()), [], "nothing sewn on, nothing to show");
  assert.deepEqual(artworkPlan(dressed([{ work: "piping", colour: "gold" }]).previewDrafts()), [], "a trim along an edge is no artwork");
});

test("stitches stay off the seams; a print runs to the cutting line", () => {
  const plan = artworkPlan(dressed([VINE, STARS]).previewDrafts());
  for (const p of plan) {
    assert.ok(p.panel.clear >= 0.7, "a presser foot's width before every seam"); assert.ok(p.print, "the print has its own panel"); assert.equal(p.print.bleed, true);
    const cut = cutOf(p), xs = cut.map((q) => q[0]), ys = cut.map((q) => q[1]), [x0, y0, x1, y1] = p.panel.box;
    assert.ok(x0 <= Math.min(...xs) && y0 <= Math.min(...ys) && x1 >= Math.max(...xs) && y1 >= Math.max(...ys), "the drawing covers the whole piece");
  }
  const { stitched, printed } = waysOf(plan);
  assert.ok(stitched.length && printed.length); assert.ok(printed.every((p) => p.items.every((d) => d.work === "print")), "stitching asked for beside a print is not printed too");
  assert.ok(waysOf(artworkPlan(dressed([VINE]).previewDrafts())).printed.length, "embroidery alone may be printed instead");
});

test("the estimate: stitches, hours by hand and metres, from figures that are written down in one place", () => {
  const c = costOf({ embroidery: 1000 }, 4, 2.4);
  assert.equal(c.stitches, 1000 * RATES.stitches); assert.equal(c.stitchedGBP, 150 * RATES.perThousand + 4 * RATES.setUp); assert.equal(c.printedGBP, 55); assert.equal(c.hours, 0);
  const s = costOf({ sequins: 100 }, 0, 1); assert.equal(s.stitches, 0); assert.equal(s.hours, 3); assert.equal(s.stitchedGBP, 45);
  assert.ok(costOf({ embroidery: 4000 }, 4, 3).stitchedGBP > costOf({ embroidery: 400 }, 4, 3).stitchedGBP);
  const all = dressed([VINE]).previewDrafts(), f = factsOf(artworkPlan(all), all, { embroidery: 2000 });
  assert.match(stitchWords(f), /^About 300,000 stitches by machine, in gold thread\.$/); assert.match(printWords(f), /^\d\.\d m of fabric, 140 cm wide, printed with every piece in its place/);
});

test("on the printed length every piece lies inside the width, as often as it is cut, and none lies on another", () => {
  const all = dressed([STARS]).previewDrafts(), { places, width, metres } = printLayout(all, waysOf(artworkPlan(all)).printed);
  assert.ok(places.length >= 6); assert.ok(metres > 0.5 && metres < 4);
  const boxes = places.map((u) => ({ x0: u.x, y0: u.y, x1: u.x + u.w, y1: u.y + u.h }));
  for (const b of boxes) assert.ok(b.x0 >= -0.01 && b.x1 <= width + 0.01 && b.y1 <= metres * 100 + 0.01);
  for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) { const a = boxes[i], b = boxes[j]; assert.ok(a.x1 <= b.x0 + 0.01 || b.x1 <= a.x0 + 0.01 || a.y1 <= b.y0 + 0.01 || b.y1 <= a.y0 + 0.01, `${i} on ${j}`); }
});

test("the file is a real PDF: the page has the piece's size in points and every offset points at its object", () => {
  const f = new PdfFile(); f.page(60, 90, "0 0 10 10 re S"); f.page(140, 240, "");
  const text = Buffer.concat(f.done().map((x) => Buffer.from(x))).toString("latin1");
  assert.match(text, /^%PDF-1\./); assert.match(text, /%%EOF\s*$/); assert.equal((text.match(/\/Type ?\/Page\b(?!s)/g) || []).length, 2); assert.match(text, /\/MediaBox ?\[0 0 1700\.\d+ 2551\.\d+\]/);
  const at = Number(/startxref\s+(\d+)/.exec(text)[1]); assert.equal(text.slice(at, at + 4), "xref");
  for (const [i, off] of [...text.slice(at).matchAll(/^(\d{10}) \d{5} n/gm)].map((m, i) => [i + 1, Number(m[1])])) assert.ok(text.startsWith(`${i} 0 obj`, off), `object ${i}`);
});

test("fabrics that come embroidered or printed: worn when chosen, drawn on the mannequin, and nothing to stitch", () => {
  assert.equal(patterned.length, 8); assert.equal(fabrics.length + patterned.length, everyFabric.length); assert.ok(fabrics.every((f) => !f.pattern), "a colour or a mood never lands on a pattern by itself");
  for (const f of patterned) {
    assert.equal(cloth(f.key), f); assert.ok(checkDecor([{ ...f.pattern, place: "all-over" }]).ok, f.key);
    assert.ok(existsSync(new URL(`../../fabric-shop/media/cloth/${f.fabric}--${f.colour}.webp`, import.meta.url)), f.key);
  }
  const page = dressed([], { fabric: "embroidered-silk", colour: "midnight" }), drafts = page.previewDrafts();
  for (const d of drafts) { assert.equal(d.decor.length, 1); assert.equal(d.decor[0].ready, true); assert.equal(d.decor[0].motif, "star"); }
  assert.ok(page.modules.every((m) => !((m.faces || page.faces).decor || []).length), "the pattern belongs to the fabric, not to the piece");
  assert.deepEqual(artworkPlan(drafts), []); assert.deepEqual(fabricDecor({ fabric: "wool-crepe", colour: "ink" }), []);
  const more = dressed([VINE], { fabric: "embroidered-silk", colour: "midnight" }).previewDrafts();
  assert.ok(more.every((d) => d.decor.length === 2)); assert.ok(artworkPlan(more).every((p) => p.items.length === 1), "their own work is still theirs to have stitched");
});

test("a slit is an edge too: the work along a hem runs up beside it and round its top, as on the mannequin, and never over it", () => {
  const face = { side1: { fabric: "cotton-velvet", colour: "midnight" }, side2: { colour: "black" }, decor: [{ ...VINE, place: "hem" }] }, brief = { concept: "Evening", silhouette: "Fitted", front: "", back: "", construction: "", fabric: "", not: "", borrowed: [] };
  const draftOf = (kind, pieces) => { const page = new StudioPage(), r = page.makeDesign({ mode: "create", scope: "new", design: JSON.stringify({ name: "Slit", note: "x.", brief, keep: [], pieces }) }); assert.notEqual(r.ok, false, r.reason); return page.previewDrafts().find((d) => d.kind === kind); };
  const skirt = (at) => draftOf("skirt-length", [{ kind: "skirt-base", cut: {}, faces: face }, { kind: "skirt-length", cut: { skirt: { length: "floor", silhouette: "pencil" }, slits: at ? [{ at, heightCm: 45 }] : [{ at: "cb", heightCm: 20 }] }, faces: face }]);
  const lines = (draft, part, inset, stop = 0.7) => { const piece = draft.pieces.find((p) => p.id.endsWith(part)), panel = flatPanel(draft.kind, piece); return { piece, panel, pts: panel.run("hem", inset, stop).map((q) => panel.flat(...q.q)) }; };
  const tall = ({ pts }) => Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]));
  for (const [at, part, other] of [["cf", "front", "back"], ["cb", "back", "front"]]) {
    const draft = skirt(at);
    for (const inset of [1.3, 6, 11]) {
      const run = lines(draft, part, inset); assert.ok(tall(run) > 40, `${at}: the line ${inset} cm in goes up the slit (${tall(run)})`); assert.ok(tall(lines(draft, other, inset)) < 6, `${at}: the ${other} has none, and its line stays along the hem`);
      const slit = run.piece.guides.find((g) => g.slit), [top, foot] = [slit.from, slit.to].sort((a, b) => a[1] - b[1]);
      for (const [x, y] of run.pts) if (y > top[1] && y < foot[1] - inset) assert.ok(Math.abs(x - top[0]) > inset * 0.9 || y > foot[1] - inset - 3, `${at}: ${x}, ${y} keeps its distance from the slit`);
      // (one line without a break or a jump)
      for (let i = 1; i < run.pts.length; i++) assert.ok(Math.hypot(run.pts[i][0] - run.pts[i - 1][0], run.pts[i][1] - run.pts[i - 1][1]) < inset * 0.35 + 0.8, `${at} ${inset}: a gap at ${run.pts[i]}`);
    }
  }
  const side = skirt("left"); for (const part of ["front", "back"]) assert.ok(tall(lines(side, part, 1.3)) > 40, `a slit at the side is an edge of the ${part}`);
  // a leg split at one side: the two halves of each piece are different
  const leg = draftOf("trouser-leg", [{ kind: "shorts-base", cut: {}, faces: face }, { kind: "trouser-leg", cut: { leg: { hemSplit: 12 } }, faces: face }]), { panel } = lines(leg, "front", 1.3), rise = (p) => { const y = p.run("hem", 1.3, 0.7).map((q) => p.flat(...q.q)[1]); return Math.max(...y) - Math.min(...y); };
  assert.ok(panel.twin); assert.deepEqual([rise(panel), rise(panel.twin)].map((h) => h > 8).sort(), [false, true]);
  const plain = draftOf("trouser-leg", [{ kind: "shorts-base", cut: {}, faces: face }, { kind: "trouser-leg", cut: {}, faces: face }]); assert.equal(lines(plain, "front", 1.3).panel.twin, null);
});
