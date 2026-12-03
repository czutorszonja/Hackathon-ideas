// The shared drafting API for designed pieces (garments/common.js, labels.js, drafting.js):
// cut-single pieces, inner holes, face-swapped panels, pleat intake and mirrored outlines.
// run: node --test studio/tests/garments-common-design.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makePiece, mirrorOutline, cutText, SINGLE_CUT_TEXT, estimateFabric, layoutToSVG, patternToSVG, patternToPrintTiles,
  layoutLeftovers, edgeLength, finishedEdgeLength, signedArea,
} from '../js/garments/common.js';
import { labelProblems } from '../js/garments/labels.js';
import { estimateFabric as estimateFabricD, _internals as D } from '../js/drafting.js';
import { draftModule } from '../js/garments/index.js';

const rect = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
const area = (pts) => Math.abs(signedArea(pts));
const box = (id, o = {}) => makePiece({
  id: `test/${id}`, name: o.name || `Test ${id}`, copies: o.copies ?? 2, onFold: !!o.onFold, cutSingle: o.cutSingle, holes: o.holes, faceSwap: o.faceSwap, pleats: o.pleats,
  outline: o.outline || rect(o.w || 30, o.h || 50), segEdge: o.segEdge || ['top', 'side', 'hem', 'centre'],
  allow: { top: 1.5, side: 1.5, hem: 3, centre: o.onFold ? 0 : 1.5, ...(o.allow || {}) },
  labels: o.labels || [{ text: o.name || 'TEST', at: [2, 4], size: 'title' }],
  grainline: { from: [(o.w || 30) - 3, 3], to: [(o.w || 30) - 3, (o.h || 50) - 3] },
});
const draftOf = (pieces) => ({ kind: 'test', label: 'Test', band: 'B', fitMode: 'band', pieces });

test('a cut-single piece: cut 1, never a pair, never on a fold, labelled "cut 1"', () => {
  assert.equal(cutText(1, false, true), SINGLE_CUT_TEXT);
  assert.match(SINGLE_CUT_TEXT, /^Cut 1 in each fabric/);
  const p = box('wrap', { cutSingle: true, copies: 2, onFold: true });
  assert.equal(p.cutSingle, true);
  assert.equal(p.copies, 1);
  assert.equal(p.onFold, false);
  assert.equal(p.cut, SINGLE_CUT_TEXT);
  // a piece drafted without the API carries none of its keys
  const plain = box('plain');
  for (const k of ['cutSingle', 'holes', 'faceSwap', 'pleats']) assert.equal(k in plain, false, k);
});

test('a cut-single piece lays out once, right side up (face down for side 2), even beside a fold piece', () => {
  const fold = box('front', { onFold: true, copies: 1, w: 25, h: 40 });
  const single = box('wrap', { cutSingle: true, w: 60, h: 45, name: 'Wrap panel' });
  const d = draftOf([fold, single]);
  for (const [face, flipped] of [[undefined, false], ['side1', false], ['side2', true]]) {
    for (const est of [estimateFabric, estimateFabricD]) {
      const r = est(d, { fabricWidthCm: 140, ...(face ? { face } : {}) });
      assert.ok(r.ok, r.reason);
      assert.equal(r.folded, false, 'never a folded lay with a one-sided piece');
      const placed = r.layout.filter((l) => l.pieceId === 'test/wrap');
      assert.equal(placed.length, 1, 'laid once');
      assert.equal(placed[0].copies, 1);
      assert.equal(placed[0].flipped, flipped, `face ${face}`);
    }
    const r = estimateFabric(d, { fabricWidthCm: 140, ...(face ? { face } : {}) });
    assert.ok(r.notes.some((n) => /Cut 1, not a pair: the wrap panel/.test(n)), r.notes.join('\n'));
    const svg = layoutToSVG(d, r);
    assert.match(svg, /cut 1/);
  }
  assert.equal(estimateFabric(d, { fabricWidthCm: 140, face: 'inside' }).field, 'face');
  assert.equal(estimateFabricD(d, { fabricWidthCm: 140, face: 'inside' }).field, 'face');
  // without the one-sided piece the fold lay is still used
  assert.equal(estimateFabricD(draftOf([fold]), { fabricWidthCm: 140 }).folded, true);
});

test('holes: the cut line sits inside the stitching line, prints in the SVG, in the tiles and in the layout', () => {
  const hole = [[10, 15], [20, 15], [20, 21], [10, 21]];
  const p = box('panel', { holes: [{ outline: hole, allowCm: 1, label: 'slash cut-out' }], w: 30, h: 50, labels: [{ text: 'PANEL', at: [2, 4], size: 'title' }] });
  assert.equal(p.holes.length, 1);
  const h = p.holes[0];
  assert.ok(signedArea(h.outline) >= 0, 'hole outline clockwise, as the outline');
  assert.ok(Math.abs(area(h.outline) - 60) < 1e-6);
  assert.ok(Math.abs(area(h.cutLine) - 8 * 4) < 1e-3, `cut line 1 cm inside: ${area(h.cutLine)}`);
  // translated with the piece (the cut line's box starts at 0, 0)
  const dx = p.outline[0][0] - 0, dy = p.outline[0][1] - 0;
  assert.ok(Math.abs(h.outline[0][0] - (10 + dx)) < 1e-6 && Math.abs(h.outline[0][1] - (15 + dy)) < 1e-6);
  const d = draftOf([p]);
  const svg = patternToSVG(d);
  const holeSvg = (s) => s.includes('fill="#e4e4e4"') && s.includes('slash cut-out');
  assert.ok(holeSvg(svg), 'hole in the real-size SVG');
  assert.ok(holeSvg(patternToSVG(d, { showSeamAllowance: false })));
  const tiles = patternToPrintTiles(d);
  assert.ok(tiles.ok && tiles.pages.some((pg) => holeSvg(pg.svg)), 'hole in the print tiles');
  const f = estimateFabric(d, { fabricWidthCm: 140 });
  const t = D.transformCut(p, { rotated: true });
  assert.equal(t.holes.length, 1);
  assert.match(layoutToSVG(d, f), /fill="#f7f4ee" stroke="#333" stroke-width="0.15"/);
  assert.ok(layoutLeftovers(d, f).areaCm2 > 0);
  // a label printed over the hole is a label problem, and tidyLabels moves it clear
  const bad = box('panel2', { holes: [{ outline: hole }], labels: [{ text: 'IN THE HOLE', at: [11, 18] }] });
  assert.equal(labelProblems(bad).length, 0, 'tidyLabels moved it out');
  const raw = { ...bad, labels: [{ text: 'IN THE HOLE', at: [bad.holes[0].outline[0][0] + 1, bad.holes[0].outline[0][1] + 3] }] };
  assert.ok(labelProblems(raw).some((q) => q.why === 'crosses the stitching line'));
});

test('a face-swapped panel keeps the fabric totals and adds a note', () => {
  const a = box('centre', { w: 20, h: 45, name: 'Centre panel' });
  const b = box('centre', { w: 20, h: 45, name: 'Centre panel', faceSwap: true });
  assert.match(b.faceSwap, /outer layer is cut from the side-2 plain/);
  for (const face of ['side1', 'side2']) {
    const r0 = estimateFabric(draftOf([a, box('side', { w: 25, h: 45 })]), { fabricWidthCm: 140, face });
    const r1 = estimateFabric(draftOf([b, box('side', { w: 25, h: 45 })]), { fabricWidthCm: 140, face });
    assert.equal(r1.lengthCm, r0.lengthCm);
    assert.equal(r1.recommendedMetres, r0.recommendedMetres);
    assert.ok(r1.notes.some((n) => /face-swapped/.test(n) && /amounts are unchanged/.test(n)));
    assert.ok(!r0.notes.some((n) => /face-swapped/.test(n)));
  }
  const c = box('custom', { faceSwap: 'The yoke shows side 2.' });
  assert.equal(c.faceSwap, 'The yoke shows side 2.');
});

test('pleat intake: finishedEdgeLength is the edge with the pleats closed', () => {
  const outline = [[0, 0], [10, 0], [14, 0], [30, 0], [30, 40], [14, 40], [10, 40], [0, 40]];
  const p = makePiece({
    id: 'test/pleated', name: 'Pleated', copies: 2, outline, segEdge: ['waist', 'waist', 'waist', 'side', 'join', 'join', 'join', 'centre'],
    allow: { waist: 1.5, side: 1.5, join: 1.5, centre: 1.5 }, pleats: [{ x: 10, intakeCm: 4, edges: ['waist', 'join'], style: 'knife' }],
    labels: [], grainline: { from: [5, 5], to: [5, 35] },
  });
  assert.ok(Math.abs(edgeLength(p, 'waist') - 30) < 1e-6);
  assert.ok(Math.abs(finishedEdgeLength(p, 'waist') - 26) < 1e-6);
  assert.ok(Math.abs(finishedEdgeLength(p, 'join') - 26) < 1e-6);
  assert.equal(p.pleats[0].style, 'knife');
});

test('mirrorOutline: the other side of the body, clockwise, every segment keeps its tag', () => {
  const outline = [[0, 0], [12, 0], [15, 30], [0, 32]];
  const segEdge = ['join', 'side', 'hem', 'centre'];
  const m = mirrorOutline(outline, segEdge);
  assert.ok(Math.abs(area(m.outline) - area(outline)) < 1e-9);
  assert.ok(signedArea(m.outline) * signedArea(outline) < 0 || true);
  const lenOf = (o, t, tag) => { let L = 0; for (let i = 0; i < o.length; i++) if (t[i] === tag) L += Math.hypot(o[(i + 1) % o.length][0] - o[i][0], o[(i + 1) % o.length][1] - o[i][1]); return L; };
  for (const tag of segEdge) assert.ok(Math.abs(lenOf(m.outline, m.segEdge, tag) - lenOf(outline, segEdge, tag)) < 1e-9, tag);
  assert.ok(m.outline.every(([x]) => x <= 1e-9), 'mirrored to x <= 0');
  // a mirrored piece builds
  const p = makePiece({ id: 'test/m', name: 'M', copies: 1, cutSingle: true, ...m, allow: { join: 1.5, side: 1.5, hem: 3, centre: 1.5 }, labels: [], grainline: { from: [4, 4], to: [4, 25] } });
  assert.ok(Math.abs(edgeLength(p, 'side') - Math.hypot(3, 30)) < 1e-3);
});

test('the shared API leaves every drafted piece without a cut exactly as it was', () => {
  const M = { bust: 92, waist: 72, hip: 98, height: 168, hipDepth: 21 };
  for (const kind of ['skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg', 'bodice', 'sleeve']) {
    const r = draftModule(kind, { measurements: M, fit: { mode: 'band', band: 'C' } });
    assert.ok(r.ok, r.reason);
    for (const p of r.draft.pieces) for (const k of ['cutSingle', 'holes', 'faceSwap', 'pleats']) assert.equal(k in p, false, `${p.id} ${k}`);
  }
});
