#!/usr/bin/env node
// docs/archive/hero/IMAGES.md: where every committed image comes from (BUILD.md §0 #8, BUILD-CAPSULE §4 C5B).
//
//   node scripts/evidence/images-index.mjs            write docs/archive/hero/IMAGES.md
//   node scripts/evidence/images-index.mjs --check    exit 1 if IMAGES.md is out of date, an image has no
//                                                     provenance rule, an evidence image is over 150 KB,
//                                                     or any image matches a founder reference hash
//
// The images are the tracked image files (git ls-files) plus new, untracked ones under docs/archive/hero/,
// outside runtime/ and vendor/. Each is matched to the first rule below (a path pattern, the generator
// or source, and the commit that made the current file). The founder's reference hashes are read from
// the git-ignored scratch/hero/ref-hashes.txt and never written anywhere.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "docs/archive/hero/IMAGES.md");
const IMG = /\.(png|jpe?g|webp|avif|gif|svg|ico)$/i;
const C5A = "C5A `760cd22`";
const CF = "Capsule CF, taken again in December on the measured figure";
const C5B = "C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`)";

// [pattern, group, generator or source, how it was made, commit, list each file?]
const RULES = [
  [/^studio\/brand\/szugar-(wordmark|mark)/, "Brand marks", "The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks)", "Exported once from the founder's logo file (not in the repository); sha256 in `docs/archive/hero/brand-hashes.txt`, checked at every wave close; never regenerated", "`117e15f`, `2af3cb1` (29 Nov 2026)", true],
  [/^studio\/brand\//, "Studio icons", "Studio favicon, touch icon and the puzzle-piece glyph", "Drawn for the site (SVG) and exported from the mark", "`2af3cb1`, `13befb8`", true],
  [/^fabric-shop\/favicon\.svg$/, "Shop icon", "The Remnant Room favicon (a spool)", "Drawn as SVG", "C4B (`bc92af6`)", true],
  [/^studio\/media\/hero\/stills\/flat\//, "Home stills", "`scripts/render-hero-stills.cjs` (flat lay of the 12 pieces)", "`node scripts/render-hero-stills.cjs`", CF, true],
  [/^studio\/media\/hero\/stills\/grid\//, "Home stills", "`scripts/render-hero-stills.cjs` (the 47-garment grid)", "`node scripts/render-hero-stills.cjs`", CF, true],
  [/^studio\/media\/hero\/stills\//, "Home stills", "`scripts/render-hero-stills.cjs` (hero loop and How it works)", "`node scripts/render-hero-stills.cjs`", CF, true],
  [/^studio\/media\/collective\/\w+-(fitted|hung)\.webp$/, "Marketplace garments", "`scripts/collective-photos/` (every marketplace pattern, on the mannequin and on hangers)", "`node scripts/collective-photos/shoot.cjs <folder>`, then `python3 scripts/collective-photos/sheets.py <folder>`", "the commit that adds them", true],
  [/^(?:studio|fabric-shop)\/media\/offcuts\/[\w-]+\.webp$/, "Things made from offcuts", "`scripts/accessories/shoot.cjs` (the nine small makes: cut, sewn, done; the same files on both sites)", "Drawn by the Studio's own `renderAccessory`; the soft shapes were settled once by `scripts/accessories/settle.mjs`", "added in December", true],
  [/^(?:studio|fabric-shop)\/media\/paper\/(cuttingtable|snaps|robot)/, "Paper-doll setting", "Illustrations for the paper doll on Home", "Added with the paper-doll Home page", "Codex branch, merged in December", true],
  [/^studio\/media\/paper\//, "Paper-doll clothes", "`scripts/render-hero-stills.cjs` (the film's frames and every other top with every lower, cut out)", "`node scripts/render-hero-stills.cjs --only hero,paper` (always together: they mask the film)", "the commit that adds them", true],
  [/^studio\/media\/cloth\//, "Cloth surfaces", "`scripts/bake-surfaces.py` from CC0 scans on Poly Haven", "Only the relief and the light and dark of each cloth; listed in `studio/media/cloth/CREDITS.md`", "added in December", false],
  [/^fabric-shop\/media\/cloth\//, "Fabric photographs", "`scripts/bake-cloth.py` from CC0 scans on Poly Haven", "Cropped, lit and recoloured; listed in `fabric-shop/media/cloth/CREDITS.md`", "added in December", false],
  [/^studio\/media\/looks\//, "Collection stills", "`scripts/render-stills.cjs` (the six capsule looks)", "`node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs`", CF, true],
  [/^docs\/archive\/hero\/baseline\//, "Wave-0 baseline", "`scripts/evidence/render-baseline.cjs`", "Main's nearest look before the hero build, rendered at `31b6157` with `scripts/evidence/shots.json`", "wave 0 `9dda4b1`", true],
  [/^docs\/archive\/hero\/before\//, "Wave-0 before screenshots", "Playwright screenshots of the four local sites on main (`31b6157`) before the redesign", "Taken for the UX plan (session scratch `scratch/hero/ux/before/`), copied by 0A", "wave 0 `9dda4b1`", false],
  [/^docs\/archive\/hero\/demo\/[^/]+-strip-/, "Demo route", "`scripts/evidence/sheets.cjs` (contact strip of the route frames)", "`node scripts/evidence/sheets.cjs --only strips`", C5B, true],
  [/^docs\/archive\/hero\/demo\/nokey\//, "Demo route", "`scripts/evidence/capsule-route.cjs --mode nokey`", "Screenshots of the Studio served from the CEA worktree (= the Capsule CF tree + docs), the prepared example answering", C5B, true],
  [/^docs\/archive\/hero\/demo\/scripted\//, "Demo route", "`scripts/evidence/capsule-route.cjs --mode scripted`", "Screenshots of the Studio, its assistant runtime answered by the scripted model", C5B, true],
  [/^docs\/archive\/hero\/ux\/pairs\//, "UX evidence", "`scripts/evidence/sheets.cjs` (before / after pairs)", "`node scripts/evidence/sheets.cjs --only pairs` (before = `docs/archive/hero/before/`, after = this package's screenshots)", C5B, true],
  [/^docs\/archive\/hero\/(screens|puzzle|ux)\//, "Evidence stills", "`scripts/evidence/capsule-evidence.cjs`", "Screenshots and stage stills (`renderShot`) of the sites served from the capture worktree (CEA: the Capsule CF tree)", C5B, true],
  [/^docs\/(timeline|images)\//, "Timeline and README", "Screenshots of the sites, some of a saved version opened again on 30 December", "Captioned in `docs/TIMELINE.md` and `README.md`", "docs/submission-ready", false],
  [/^docs\/archive\/build-log\//, "Build log", "Screenshots, stills and composites of the sites at each stage", "Captioned in `docs/archive/BUILD-LOG.md`; dated by their file names (file times on the build machine)", "commits 15-28 on main (stage 15 adds none: its images are in docs/archive/hero/)", false],
];

function images() {
  const tracked = execFileSync("git", ["ls-files"], { cwd: ROOT, encoding: "utf8" }).split("\n");
  const fresh = execFileSync("git", ["ls-files", "--others", "--exclude-standard", "docs/archive", "docs/timeline", "docs/images"], { cwd: ROOT, encoding: "utf8" }).split("\n");
  return [...new Set([...tracked, ...fresh])].filter((f) => f && IMG.test(f) && !/(^|\/)(runtime|vendor|node_modules)\//.test(f) && fs.existsSync(path.join(ROOT, f))).sort();
}

function refHashes() {
  for (const f of [path.join(ROOT, "scratch/hero/ref-hashes.txt"), "/home/user/hackathon-ideas/scratch/hero/ref-hashes.txt"]) {
    try { return fs.readFileSync(f, "utf8").split("\n").filter((l) => l && !l.startsWith("#")).map((l) => l.split(/\s+/)[0]).filter(Boolean); } catch { /* next */ }
  }
  return null;
}

function build() {
  const files = images();
  const rows = files.map((f) => {
    const buf = fs.readFileSync(path.join(ROOT, f));
    const rule = RULES.find((r) => r[0].test(f)) || null;
    return { f, bytes: buf.length, sha: createHash("sha256").update(buf).digest("hex"), rule };
  });
  const groups = new Map();
  for (const r of rows) {
    const key = r.rule ? RULES.indexOf(r.rule) : -1;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  const lines = [
    "# Images: where every committed image comes from",
    "",
    "Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,",
    "an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's",
    "reference images. Most images are renders of our 3D stage or screenshots of our",
    "sites; the rest are brand files, CC0 fabric photographs, and the illustrations\nlisted below. None is a founder reference photo, none shows one, and",
    "none carries personal details. The reference hashes live only in git-ignored scratch",
    "(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.",
    "",
    `**${rows.length} images**, ${kb(rows.reduce((a, r) => a + r.bytes, 0))} in all.`,
    "",
    "## Sources",
    "",
    "| Images | Count | Size | Generator or source | How | Made in |",
    "|---|---|---|---|---|---|",
  ];
  for (const [key, list] of [...groups.entries()].sort((a, b) => a[0] - b[0])) {
    const r = RULES[key];
    const folders = [...new Set(list.map((x) => path.dirname(x.f)))];
    const where = folders.length <= 3 ? folders.map((d) => `\`${d}/\``).join(", ") : `\`${commonDir(folders)}/\` (${folders.length} folders)`;
    if (!r) lines.push(`| ${where} | ${list.length} | ${kb(list.reduce((a, x) => a + x.bytes, 0))} | **NO RULE** | | |`);
    else lines.push(`| ${where} | ${list.length} | ${kb(list.reduce((a, x) => a + x.bytes, 0))} | ${r[2]} | ${r[3]} | ${r[4]} |`);
  }
  lines.push("", "## Every file", "", "Listed per file except the wave-0 before screenshots and the build-log, timeline and README images, whose folders are listed above", "and whose files are captioned where they are used (`docs/archive/hero/UX-TASKS.md` pairs, `docs/archive/BUILD-LOG.md`).", "");
  for (const [key, list] of [...groups.entries()].sort((a, b) => a[0] - b[0])) {
    const r = RULES[key];
    if (r && !r[5]) continue;
    lines.push(`### ${r ? `${r[1]}: ${r[2].replace(/`/g, "")}` : "No rule"}`, "", "| File | Size | sha256 (first 12) |", "|---|---|---|");
    for (const x of list) lines.push(`| \`${x.f}\` | ${kb(x.bytes)} | \`${x.sha.slice(0, 12)}\` |`);
    lines.push("");
  }
  return { text: lines.join("\n"), rows };
}
function commonDir(dirs) {
  const parts = dirs.map((d) => d.split("/"));
  const out = [];
  for (let i = 0; parts.every((p) => i < p.length && p[i] === parts[0][i]); i++) out.push(parts[0][i]);
  return out.join("/") || ".";
}

const { text, rows } = build();
const problems = [];
for (const r of rows) if (!r.rule) problems.push(`no provenance rule: ${r.f}`);
for (const r of rows) if (/^docs\/archive\/hero\/(demo|screens|puzzle|ux|evidence)\//.test(r.f) && /\.jpe?g$/i.test(r.f) && r.bytes > 150 * 1024) problems.push(`over 150 KB: ${r.f} (${r.bytes})`);
const refs = refHashes();
if (refs == null) problems.push("scratch/hero/ref-hashes.txt not found: the founder-image check cannot run");
else if (!refs.length) problems.push("the reference hash list is empty: the founder-image check would match nothing");
else for (const r of rows) if (refs.includes(r.sha)) problems.push(`MATCHES A FOUNDER REFERENCE IMAGE: ${r.f}`);

if (process.argv.includes("--check")) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (cur !== text) problems.push("docs/archive/hero/IMAGES.md is out of date: run node scripts/evidence/images-index.mjs");
  console.log(`${rows.length} images; ${refs ? refs.length : 0} reference hash(es) checked; ${problems.length ? problems.length + " problem(s)" : "OK"}`);
  for (const p of problems) console.log(`  ${p}`);
  process.exit(problems.length ? 1 : 0);
}
fs.writeFileSync(OUT, text);
console.log(`wrote ${path.relative(ROOT, OUT)}: ${rows.length} images; ${refs ? refs.length : 0} reference hash(es) checked`);
for (const p of problems) console.log(`  ${p}`);
process.exit(problems.length ? 1 : 0);
