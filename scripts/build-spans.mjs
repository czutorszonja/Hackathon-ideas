// Writes studio/js/decor/spans.js: where each marketplace piece begins and ends on the sample figure, and that
// figure's own outline.
// The finishing recipes count their heights and widths there; js/grade.js carries them to any other figure.
// Run again after a change to a drafter or to the sample figure: node scripts/build-spans.mjs [--check]
import { readFileSync, writeFileSync } from "node:fs";
import { pieces } from "../studio/js/collective-data.js";
import { draftModule } from "../studio/js/garments/index.js";
import { buildOutfit } from "../studio/js/garment-mesh.js";
import { makeMannequin, mannequinProfile } from "../studio/js/mannequin.js";
import { SAMPLE, spanOf } from "../studio/js/grade.js";

const DISPLAY_HEEL_CM = 0; // (preview3d.js DISPLAY_HEEL_CM: not imported, since the stage itself reads the file written here)

const { heightCm, ...girths } = SAMPLE, M = { ...girths, height: heightCm }, profile = mannequinProfile({ ...SAMPLE, heelCm: DISPLAY_HEEL_CM }), rows = [];
for (const item of pieces) {
  const drafts = item.parts.map((p) => { const r = draftModule(p.kind, { fit: { mode: "measure" }, measurements: M, cut: p.cut || {}, drape: p.drape || "medium" }); if (!r.ok) throw new Error(`${item.id}: ${r.reason}`); return r.draft; });
  const built = buildOutfit(drafts, profile, { display: "luxe" }).modules.filter((m) => m.mesh && m.mesh.positions);
  rows.push(`  ${JSON.stringify(item.id)}: ${JSON.stringify(built.map((m) => spanOf(m).map((v) => +v.toFixed(2))))},`);
}
// the outline of the figure as drawn (trunk, neck and thighs, no arms), by rays from the middle line
const body = makeMannequin({ ...SAMPLE, heelCm: DISPLAY_HEEL_CM }), P = body.getAttribute("position").array, I = body.getIndex().array, drawn = body.userData.parts.filter((p) => /^(torso|head|leg)/.test(p.name)), on = (v) => drawn.some((p) => v >= p.start && v < p.start + p.count);
const tris = []; for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]]; if (v.every(on)) tris.push(v.map((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2] + 0.8])); }
const radius = (y, a) => {
  const dx = Math.sin(a), dz = Math.cos(a); let best = 0;
  for (const t of tris) {
    const c = []; for (let e = 0; e < 3; e++) { const p = t[e], q = t[(e + 1) % 3]; if ((p[1] > y) !== (q[1] > y)) { const u = (y - p[1]) / (q[1] - p[1]); c.push([p[0] + u * (q[0] - p[0]), p[2] + u * (q[2] - p[2])]); } }
    if (c.length < 2) continue; const [[ax, az], [bx, bz]] = c, ex = bx - ax, ez = bz - az, d = dx * ez - dz * ex; if (Math.abs(d) < 1e-9) continue;
    const s = (ax * ez - az * ex) / d, u = (ax * dz - az * dx) / d; if (u >= -1e-4 && u <= 1.0001 && s > best) best = s;
  }
  return best;
};
// (over the shoulders the outline stops where a top does, at the armhole)
const outline = Array.from({ length: 30 }, (_, i) => Array.from({ length: 9 }, (_, j) => +Math.min(152 - 2 * i >= 132 ? 15.4 : Infinity, radius(152.001 - 2 * i, (j * Math.PI) / 8)).toFixed(1)));
const text = `// Written by scripts/build-spans.mjs: do not edit. Per design and part, on the sample figure: [lower end, upper end]\n// of a body piece in cm above the floor; of a sleeve [its length, the arm's place x, y, z, its direction x, y].\nexport const SPANS = Object.freeze({\n${rows.join("\n")}\n});\n/** The sample figure's radius from its middle line (0, -0.8) at y 152, 150 ... 94, from the front (0) to the back (180 degrees) in eighths. */\nexport const OUTLINE = Object.freeze(${JSON.stringify(outline)});\n`;
const file = new URL("../studio/js/decor/spans.js", import.meta.url);
if (process.argv.includes("--check")) { const same = readFileSync(file, "utf8") === text; console.log(same ? "spans.js is up to date" : "spans.js is out of date: run node scripts/build-spans.mjs"); process.exit(same ? 0 : 1); }
writeFileSync(file, text); console.log(`${rows.length} designs`);
