#!/usr/bin/env node
// npm run test:engine
// Checks the vendored browser pattern engine, outside `npm test` (it needs ~2 s to start Pyodide and runs
// native CPython):
//  1. Pyodide (studio/vendor/pyodide-0.27.7) with the engine zip (studio/vendor/pattern-making) starts through
//     the worker's own bootEngine(), with the worker's isolation: `import js` and `import pyodide_js` fail.
//  2. jacket_fitted (the engine's own example) and the tier recipe from pattern-translate.js draft with exit 0
//     and no failure lines, and every output file is byte-identical to native CPython running the same zip.
//  3. The six audit cases and a set of translated studio pieces draft with exit 0 and no failure lines.
//  4. A failing spec (a collar on a closed front) returns ok:false with a reason, not an exception.
// Needs python3 on the PATH and node_modules/pyodide (npm install; it is a devDependency).
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, readdirSync, statSync, rmSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { translatePiece, tieredSkirtToRecipe, bodiceToGarmentSpec, sleeveToRecipe, skirtLengthToRecipe, REASONS } from "../studio/js/pattern-translate.js";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ZIP = join(REPO, "studio/vendor/pattern-making/pattern-engine-3d40085.zip");
const PYODIDE = join(REPO, "studio/vendor/pyodide-0.27.7") + "/";

// The six cases of the engine audit (2 Dec), now written with the design spec's final field names.
// pattern-translate.test.mjs checks they still build the audit's saved engine inputs.
export const AUDIT_BODY = { bust: 98, waist: 80, hip: 106, height: 168, backLength: 41, armLength: 59, hipDepth: 21 }; // band C
const BAND = { mode: "band", band: "auto" };
export const AUDIT_CASES = [
  { name: "bodice-tailored", cmd: "garment", build: () => {
    const t = bodiceToGarmentSpec(AUDIT_BODY, BAND, { body: { fit: "fitted", length: "hip" }, shoulder: { style: "sharp" }, neck: { style: "high" } },
      { type: "one-piece", length: 59, hem: 24, ease: 2.5 });
    t.spec.front.extension = 2; // a buttoned front, as in the audit
    return t.spec;
  } },
  { name: "bodice-draped", cmd: "garment", build: () => bodiceToGarmentSpec(AUDIT_BODY, BAND, { body: { fit: "oversized", length: "hip" }, neck: { style: "v", depthCm: 18 } },
    { type: "kimono", length: 70, hem: 40, slope: 40, underarm_drop: 18, gusset: 0 }).spec },
  { name: "bodice-waist", cmd: "garment", build: () => bodiceToGarmentSpec(AUDIT_BODY, BAND, { body: { fit: "relaxed", length: "waist" }, neck: { style: "funnel" } }).spec },
  { name: "bodice-crop", cmd: "garment", build: () => bodiceToGarmentSpec(AUDIT_BODY, BAND, { body: { fit: "relaxed", length: "crop" }, neck: { style: "funnel" } }).spec },
  { name: "sleeve-lantern", cmd: "piece", build: () => sleeveToRecipe(AUDIT_BODY, BAND,
    [{ d: 0, circ: 0 }, { d: 12, circ: 44 }, { d: 24, circ: 70 }, { d: 36, circ: 44 }, { d: 46, circ: 21 }, { d: 50, circ: 21 }]) },
  { name: "skirt-length-pleated", cmd: "piece", build: () => skirtLengthToRecipe(AUDIT_BODY, BAND, { lengthCm: 45, hemCirc: 260, pleatRatio: 2 }) },
];

// Studio pieces translated for a made-to-measure body (the engine path's real use).
const MTM = { bust: 91, waist: 74, hip: 99, height: 166, hipDepth: 20.5 };
const mtm = (name, kind, cut, expectRefusal) => ({ name, kind, cut, measurements: MTM, fit: { mode: "measure" }, ...(expectRefusal ? { expectRefusal } : {}) });
export const STUDIO_CASES = [
  mtm("bodice princess funnel", "bodice", { body: { fit: "fitted", lines: "princess", length: "crop" }, neck: { style: "funnel" } }),
  mtm("bodice bodycon princess-panel v", "bodice", { body: { fit: "bodycon", lines: "princess-panel" }, neck: { style: "v", depthCm: 16 } }),
  mtm("bodice fitted princess underbust", "bodice", { body: { fit: "fitted", lines: "princess", length: "underbust" }, neck: { style: "square" } }),
  mtm("bodice crop darts", "bodice", { body: { fit: "bodycon", length: "crop" }, neck: { style: "high" } }),
  mtm("bodice relaxed boat", "bodice", { body: { fit: "relaxed", length: "underbust" }, neck: { style: "boat" } }),
  mtm("bodice oversized plunge tunic", "bodice", { body: { fit: "oversized", length: "tunic" }, neck: { style: "plunge" } }),
  mtm("bodice sharp shoulder stand", "bodice", { shoulder: { style: "sharp" }, neck: { style: "stand", heightCm: 5 } }),
  mtm("bodice standing shoulder", "bodice", { shoulder: { style: "standing", standCm: 6 }, neck: { style: "crew" } }),
  mtm("bodice hip square", "bodice", { body: { length: "hip" }, neck: { style: "square" } }),
  mtm("sleeve lantern", "sleeve", { sleeve: { profile: "lantern" } }),
  mtm("sleeve trumpet elbow", "sleeve", { sleeve: { profile: "trumpet", length: "elbow" } }),
  mtm("sleeve sculpted three-quarter", "sleeve", { sleeve: { profile: "sculpted", length: "three-quarter" } }),
  mtm("sleeve custom hand", "sleeve", { sleeve: { profile: "custom", length: "hand", shape: { elbow: 1.0, wrist: 1.6, hem: 2.2 } } }),
  mtm("sleeve bell", "sleeve", { sleeve: { profile: "bell" } }),
  mtm("skirt tiered 3", "skirt-length", { skirt: { silhouette: "tiered", length: "maxi" } }),
  mtm("skirt tiered 4 ruffle 2", "skirt-length", { skirt: { silhouette: "tiered", length: "floor", tiers: { count: 4, ruffle: 2 } } }),
  mtm("skirt pencil maxi", "skirt-length", { skirt: { silhouette: "pencil", length: "maxi" } }),
  mtm("skirt trumpet", "skirt-length", { skirt: { silhouette: "trumpet", length: "midi" } }),
  mtm("skirt a-line pleated", "skirt-length", { skirt: { silhouette: "a-line", length: "knee", folds: "pleated" } }),
  mtm("skirt godet", "skirt-length", { skirt: { silhouette: "godet", length: "midi" } }),
  mtm("bodice halter refused", "bodice", { neck: { style: "halter" } }, REASONS.unsupported),
  mtm("bodice one shoulder refused", "bodice", { asym: { side: "left", strapless: true } }, REASONS.unsupported),
  mtm("skirt wrap refused", "skirt-length", { wrap: { overlapCm: 18, side: "right" } }, REASONS.wrap),
  mtm("trouser leg studio only", "trouser-leg", {}, REASONS.studioOnly),
];

// The engine's own example spec (examples/notched-lapel-jacket/jacket_fitted.json, Pattern Making Skill, MIT).
const JACKET_FITTED = {
  title: "Notched-lapel jacket, fitted", body: "women", size: "38",
  fit: { side_ease: 1.0, arm_drop: 1.5 }, shaping: "darts", length: { below_waist: 23 },
  front: { extension: 2, buttons: [22, 36] }, collar: { type: "notched", break: 22 },
  sleeve: { length: 59, hem: 26, ease: 3.0, vent: 10 }, lining: { hem: "jump", up: 1.5, cb_pleat: 2 },
  pockets: { type: "patch", x: 4, y: 4 },
};

let failures = 0;
const ok = (cond, msg) => { console.log(`${cond ? "ok  " : "FAIL"} ${msg}`); if (!cond) failures++; };
const failLines = (report) => (String(report).match(/^ *!!.*$/gm) || []);

async function main() {
const { bootEngine } = await import("../studio/js/pattern-worker.js");
// Node runs Pyodide from node_modules/pyodide (the vendored pyodide.asm.js is a CommonJS script, and the repository
// is "type": "module"); the vendored files are checked byte-identical to that package first.
const { loadPyodide } = await import("pyodide");
const npmDir = join(REPO, "node_modules/pyodide");
const { PYODIDE_FILES } = await import("./vendor-pyodide.mjs");
const same = PYODIDE_FILES.filter((f) => readFileSync(join(npmDir, f)).equals(readFileSync(join(PYODIDE, f))));
ok(same.length === PYODIDE_FILES.length, `vendored Pyodide files identical to npm pyodide ${JSON.parse(readFileSync(join(npmDir, "package.json"), "utf8")).version}: ${same.length}/${PYODIDE_FILES.length}`);
const work = mkdtempSync(join(tmpdir(), "szugar-engine-"));
try {
  // Native CPython on the same zip, isolated mode, no bytecode written.
  const nativeDir = join(work, "native-engine");
  execFileSync("python3", ["-I", "-c", "import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])", ZIP, nativeDir]);
  const native = (name, cmd, input) => {
    const dir = join(work, "native", name);
    mkdirSync(dir, { recursive: true });
    const inPath = join(dir, "input.json");
    writeFileSync(inPath, JSON.stringify(input, null, 1));
    let code = 0;
    try {
      execFileSync("python3", ["-I", "-B", join(nativeDir, "scripts", "pattern.py"), cmd, inPath, "--out", join(dir, "out")], { cwd: dir, stdio: "pipe" });
    } catch (e) { code = e.status ?? 1; }
    const files = {};
    const walk = (d) => { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) walk(p); else files[relative(join(dir, "out"), p)] = readFileSync(p, "utf8"); } };
    try { walk(join(dir, "out")); } catch { /* none */ }
    return { code, files };
  };

  const t0 = performance.now();
  const engine = await bootEngine({ zip: readFileSync(ZIP), indexURL: npmDir + "/", load: loadPyodide });
  console.log(`Pyodide ${engine.py.version} with the engine started in ${Math.round(performance.now() - t0)} ms`);
  const iso = engine.py.runPython(`
out = []
for name in ("js", "pyodide_js"):
    try:
        __import__(name)
        out.append(name + " importable")
    except ImportError:
        out.append(name + " blocked")
", ".join(out)`);
  ok(iso === "js blocked, pyodide_js blocked", `isolation: ${iso}`);
  ok(engine.py.FS.readdir("/engine/scripts").includes("pattern.py"), "engine unpacked into the in-memory file system");

  const compare = (name, cmd, input) => {
    const a = engine.run(cmd, input);
    const b = native(name, cmd, input);
    ok(a.ok && a.code === 0 && failLines(a.report).length === 0, `${name}: Pyodide exit ${a.code}, ${failLines(a.report).length} failure lines, ${a.ms} ms`);
    ok(b.code === 0, `${name}: native CPython exit ${b.code}`);
    const names = [...new Set([...Object.keys(a.files), ...Object.keys(b.files)])].sort();
    const diff = names.filter((f) => a.files[f] !== b.files[f]);
    ok(names.length > 0 && diff.length === 0, `${name}: ${names.length} output files byte-identical to native CPython${diff.length ? ` (differ: ${diff.join(", ")})` : ""}`);
  };
  compare("jacket_fitted", "garment", JACKET_FITTED);
  compare("tier-recipe", "piece", tieredSkirtToRecipe(AUDIT_BODY, { mode: "band", band: "auto" }, { lengthCm: 45, count: 3, ruffle: 1.4 }));

  const t1 = performance.now();
  engine.run("garment", JACKET_FITTED);
  const warm = Math.round(performance.now() - t1);
  ok(warm < 1000, `a later draft takes ${warm} ms (under 1 s)`);

  for (const c of AUDIT_CASES) {
    const r = engine.run(c.cmd, c.build());
    ok(r.ok && failLines(r.report).length === 0, `audit case ${c.name}: exit ${r.code}, ${failLines(r.report).length} failure lines`);
  }
  for (const c of STUDIO_CASES) {
    const t = translatePiece(c.kind, c.cut, { measurements: c.measurements, fit: c.fit });
    if (!t.ok) { ok(c.expectRefusal === t.reason, `studio case ${c.name}: refused (${t.reason})`); continue; }
    for (const job of t.jobs) {
      const r = engine.run(job.cmd, job.input);
      ok(r.ok && failLines(r.report).length === 0, `studio case ${c.name} (${t.method}): exit ${r.code}, ${failLines(r.report).length} failure lines${r.ok ? "" : ` - ${r.reason}`}`);
    }
  }
  const bad = engine.run("garment", { ...JACKET_FITTED, front: { extension: 0 }, collar: { type: "stand", h_cb: 5, h_cf: 4.5 } });
  ok(bad.ok === false && typeof bad.reason === "string" && bad.reason.length > 0, `a failing spec returns ok:false (${bad.code}): ${String(bad.reason).slice(0, 90)}`);
} finally {
  rmSync(work, { recursive: true, force: true });
}
console.log(failures ? `\n${failures} check(s) failed` : "\nall engine checks passed");
process.exitCode = failures ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
