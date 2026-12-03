#!/usr/bin/env node
// Vendors the browser pattern engine into the studio, at versioned paths (they are cached as immutable).
//
//   node scripts/vendor-pyodide.mjs --engine <pattern-making-skill clone>/skills/pattern-making
//
// 1. Copies Pyodide 0.27.7 from node_modules/pyodide (npm devDependency) into studio/vendor/pyodide-0.27.7/:
//    pyodide.mjs, pyodide.asm.js, pyodide.asm.wasm, python_stdlib.zip, pyodide-lock.json. The files are not changed.
//    LICENSE (MPL-2.0) and PYTHON-LICENSE (PSF, for python_stdlib.zip) must already be in that folder; the npm
//    package ships neither, so they are kept in the repository and only checked here.
// 2. Zips the pattern-making engine (the 4 Python scripts the CLI imports, data/, LICENSE, CREDITS.md), unmodified,
//    into studio/vendor/pattern-making/pattern-engine-<commit>.zip, and copies LICENSE and CREDITS.md beside it.
//    The zip is deterministic (fixed dates, sorted names), so rebuilding it from the same commit gives the same bytes.
//
// Without --engine, only step 1 runs. --check rebuilds in memory and exits 1 if a vendored file differs.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateRawSync } from "node:zlib";
import { execFileSync } from "node:child_process";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PYODIDE_VERSION = "0.27.7";
export const ENGINE_COMMIT = "3d40085";
export const PYODIDE_DIR = join(REPO, "studio", "vendor", `pyodide-${PYODIDE_VERSION}`);
export const ENGINE_DIR = join(REPO, "studio", "vendor", "pattern-making");
export const ENGINE_ZIP = join(ENGINE_DIR, `pattern-engine-${ENGINE_COMMIT}.zip`);
export const PYODIDE_FILES = ["pyodide.mjs", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
export const PYODIDE_LICENCES = ["LICENSE", "PYTHON-LICENSE"];
export const ENGINE_SCRIPTS = ["pattern.py", "garment.py", "library.py", "templates.py"];

// ---------------------------------------------------------------------------
// A small deterministic zip writer (deflate, DOS date 1980-01-01, no extra fields).
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** entries: [{name, data: Buffer}] -> zip Buffer. */
export function makeZip(entries) {
  const locals = [], centrals = [];
  let offset = 0;
  const DOS_TIME = 0, DOS_DATE = (0 << 9) | (1 << 5) | 1; // 1980-01-01 00:00
  for (const { name, data } of [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    const nameBuf = Buffer.from(name, "utf8");
    const packed = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt16LE(DOS_TIME, 10); local.writeUInt16LE(DOS_DATE, 12); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10); central.writeUInt16LE(DOS_TIME, 12); central.writeUInt16LE(DOS_DATE, 14); central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38); central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, packed);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + packed.length;
  }
  const cdSize = centrals.reduce((s, b) => s + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(cdSize, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

/** The engine's files, as zip entries: scripts/<4 scripts>, data/**, LICENSE, CREDITS.md. */
export function engineEntries(skillDir) {
  const root = resolve(skillDir, "..", ".."); // <clone>/skills/pattern-making -> <clone>
  const entries = ENGINE_SCRIPTS.map((f) => ({ name: `scripts/${f}`, data: readFileSync(join(skillDir, "scripts", f)) }));
  const walk = (d) => {
    for (const e of readdirSync(d).sort()) {
      const p = join(d, e);
      if (statSync(p).isDirectory()) walk(p);
      else entries.push({ name: relative(skillDir, p).split(sep).join("/"), data: readFileSync(p) });
    }
  };
  walk(join(skillDir, "data"));
  for (const f of ["LICENSE", "CREDITS.md"]) entries.push({ name: f, data: readFileSync(join(root, f)) });
  return { entries, root };
}

function main(argv) {
  const check = argv.includes("--check");
  const problems = [];
  const put = (file, data) => {
    if (check) {
      if (!existsSync(file) || !readFileSync(file).equals(data)) problems.push(`${relative(REPO, file)} differs`);
    } else { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, data); }
  };

  const npmDir = join(REPO, "node_modules", "pyodide");
  if (!existsSync(npmDir)) problems.push("node_modules/pyodide is missing: run npm install (pyodide is a devDependency)");
  else {
    const v = JSON.parse(readFileSync(join(npmDir, "package.json"), "utf8")).version;
    if (v !== PYODIDE_VERSION) problems.push(`node_modules/pyodide is ${v}; this studio vendors ${PYODIDE_VERSION}`);
    else for (const f of PYODIDE_FILES) put(join(PYODIDE_DIR, f), readFileSync(join(npmDir, f)));
  }
  for (const f of PYODIDE_LICENCES) if (!existsSync(join(PYODIDE_DIR, f))) problems.push(`studio/vendor/pyodide-${PYODIDE_VERSION}/${f} is missing (MPL-2.0 text for LICENSE, the CPython PSF licence for PYTHON-LICENSE)`);

  const i = argv.indexOf("--engine");
  if (i >= 0) {
    const skillDir = resolve(argv[i + 1] || "");
    const { entries, root } = engineEntries(skillDir);
    try {
      const head = execFileSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
      if (!head.startsWith(ENGINE_COMMIT)) problems.push(`the pattern-making clone is at ${head.slice(0, 12)}; the zip name and credits say ${ENGINE_COMMIT}`);
    } catch { problems.push("could not read the pattern-making clone's commit"); }
    put(ENGINE_ZIP, makeZip(entries));
    put(join(ENGINE_DIR, "LICENSE"), readFileSync(join(root, "LICENSE")));
    put(join(ENGINE_DIR, "CREDITS.md"), readFileSync(join(root, "CREDITS.md")));
  }
  if (problems.length) { console.error(problems.join("\n")); process.exitCode = 1; }
  else console.log(check ? "vendored files are up to date" : `vendored Pyodide ${PYODIDE_VERSION}${i >= 0 ? ` and pattern-engine-${ENGINE_COMMIT}.zip` : ""}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
