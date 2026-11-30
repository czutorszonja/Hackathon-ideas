#!/usr/bin/env node
// Points the four SZUGAR sites at each other's addresses (origins).
//
//   node scripts/set-origins.mjs cloudflare                 # rewrite this repository
//   node scripts/set-origins.mjs local                      # and back (the committed default)
//   node scripts/set-origins.mjs cloudflare --out deploy/dist   # write ready-to-upload copies only
//   node scripts/set-origins.mjs path/to/my-origins.json    # your own four origins
//
// Profiles live in deploy/origins.json. A profile names four origins (https://host, no path):
// studio, pipacs, kavics and remnant_room. Every site file that names another site's
// address or network URL is rewritten from the origins in deploy/active-origins.json to the
// new ones: studio/js/config.js, the studio network's tools and link_labels, the studio's
// allowed_peers and bridge callers, the shops' bag and basket windows, the shop's and the
// designers' studio links, the generated designer pages and network files, and the blocks
// between <!-- set-origins:start --> and <!-- set-origins:end --> in the READMEs.
//
// In place (no --out): rewrites the files, runs designers/sync.mjs, rebuilds the four
// networks with the skill's build_network.mjs and runs it again with --check. Needs the
// starter kit (see scripts/skill-dir.mjs); --skip-build rewrites only.
//
// With --out <folder>: leaves this repository unchanged and writes <folder>/studio,
// <folder>/pipacs, <folder>/kavics and <folder>/remnant_room, each a site ready to upload:
// without tests/, README.md and the .hocon source, with the new origins, and checked for
// local addresses and file paths. Needs no starter kit, so a host's build step can run it.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REPO, skillDir } from "./skill-dir.mjs";

export const SITES = {
  studio: { folder: "studio", network: "szugar_studio", name: "SZUGAR Studio", extraCors: [] },
  pipacs: { folder: "designers/pipacs", network: "pipacs", name: "SZUGAR × Pipacs", extraCors: ["catalogue.json"] },
  kavics: { folder: "designers/kavics", network: "kavics", name: "SZUGAR × Kavics", extraCors: ["catalogue.json"] },
  remnant_room: { folder: "fabric-shop", network: "remnant_room", name: "The Remnant Room", extraCors: [] },
};
const KEYS = Object.keys(SITES);
const PROFILES_FILE = "deploy/origins.json";
const ACTIVE_FILE = "deploy/active-origins.json";
// Folders searched for addresses, and what is never rewritten in them.
const SCAN_ROOTS = ["studio", "fabric-shop", "designers"];
const SKIP_DIRS = new Set(["tests", "runtime", "vendor", "node_modules", ".git"]);
const TEXT_EXT = new Set([".js", ".mjs", ".cjs", ".json", ".html", ".hocon", ".css", ".txt", ".svg", ".webmanifest", ".xml"]);
const READMES = ["README.md", "studio/README.md", "fabric-shop/README.md", "designers/README.md", "designers/pipacs/README.md", "designers/kavics/README.md"];
const MARK_START = "<!-- set-origins:start -->";
const MARK_END = "<!-- set-origins:end -->";
const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);
// In a hosted copy, nothing outside the runtime may name a local host or a file path.
const LEAK_RE = /127\.0\.0\.1|localhost|\[::1\]|\/home\/|\/root\/|\/Users\/|\/tmp\/|file:\/\/|[A-Z]:\\\\/;
export const CSP_SANDBOX = "Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";

function fail(message) {
  const error = new Error(message);
  error.userFacing = true;
  throw error;
}

/** Checks a map of the four origins. Returns true when all are local (loopback) ones. */
export function validateOrigins(origins, label) {
  if (!origins || typeof origins !== "object") fail(`${label}: expected an object with ${KEYS.join(", ")}.`);
  const extra = Object.keys(origins).filter((k) => !KEYS.includes(k) && !k.startsWith("_"));
  if (extra.length) fail(`${label}: unknown site ${extra.join(", ")}. Sites: ${KEYS.join(", ")}.`);
  const hosts = [];
  for (const key of KEYS) {
    const value = origins[key];
    if (typeof value !== "string" || !value) fail(`${label}: ${key} is missing.`);
    let url;
    try { url = new URL(value); } catch { fail(`${label}: ${key} "${value}" is not an address.`); }
    if (url.origin !== value) fail(`${label}: ${key} "${value}" must be an origin only, like https://szugar-studio.pages.dev (no path, no slash at the end).`);
    hosts.push(url);
  }
  const values = KEYS.map((k) => origins[k]);
  if (new Set(values).size !== values.length) fail(`${label}: each site needs its own origin.`);
  const local = hosts.map((u) => LOOPBACK.has(u.hostname));
  if (local.every(Boolean)) return true;
  if (local.some(Boolean)) fail(`${label}: mixes local and hosted origins. Use all hosted or all local.`);
  const plain = KEYS.filter((k, i) => hosts[i].protocol !== "https:");
  if (plain.length) fail(`${label}: hosted sites need https: ${plain.join(", ")}.`);
  return false;
}

/** The origins for a profile name in deploy/origins.json, or from a JSON file. */
export function loadTarget(arg, repo = REPO) {
  const looksLikeFile = arg.endsWith(".json") || arg.includes("/") || arg.includes(path.sep);
  if (looksLikeFile) {
    const file = path.resolve(arg);
    if (!existsSync(file)) fail(`No file ${arg}.`);
    const data = JSON.parse(readFileSync(file, "utf8"));
    const origins = data.origins || data;
    return { profile: path.relative(repo, file).split(path.sep).join("/"), origins: pick(origins) };
  }
  const { profiles } = JSON.parse(readFileSync(path.join(repo, PROFILES_FILE), "utf8"));
  if (!profiles[arg]) fail(`No profile "${arg}" in ${PROFILES_FILE}. Profiles: ${Object.keys(profiles).join(", ")}.`);
  return { profile: arg, origins: pick(profiles[arg]) };
}

function pick(origins) {
  if (!origins || typeof origins !== "object") return origins;
  const out = {};
  for (const key of Object.keys(origins)) out[key] = origins[key];
  return out;
}

function readActive(repo) {
  const file = path.join(repo, ACTIVE_FILE);
  if (!existsSync(file)) fail(`${ACTIVE_FILE} is missing: it records the origins the files name now.`);
  return JSON.parse(readFileSync(file, "utf8"));
}

function activeText(profile, origins) {
  const ordered = Object.fromEntries(KEYS.map((k) => [k, origins[k]]));
  return `${JSON.stringify({
    _note: "Written by scripts/set-origins.mjs: the origins the files in this repository name now. Do not edit by hand.",
    profile,
    origins: ordered,
  }, null, 2)}\n`;
}

/** Every text file under the given roots that may name a site's address. */
export function listFiles(base, roots, { skipDirs = SKIP_DIRS, skipFile = () => false } = {}) {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!skipDirs.has(entry.name)) walk(full);
      } else if (entry.isFile() && TEXT_EXT.has(path.extname(entry.name)) && !skipFile(full)) {
        out.push(full);
      }
    }
  };
  for (const root of roots) {
    const dir = path.join(base, root);
    if (existsSync(dir)) walk(dir);
  }
  return out.sort();
}

function escapeRe(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Replaces each old origin with its new one, in one pass, never inside a longer host. */
export function makeReplacer(from, to) {
  const map = new Map();
  for (const key of KEYS) if (from[key] !== to[key]) map.set(from[key], to[key]);
  if (!map.size) return (text) => text;
  const sorted = [...map.keys()].sort((a, b) => b.length - a.length);
  const re = new RegExp(`(?<![\\w.+-])(?:${sorted.map(escapeRe).join("|")})(?![\\w.-])`, "g");
  return (text) => text.replace(re, (found) => map.get(found));
}

function originPattern(origins) {
  const list = KEYS.map((k) => origins[k]).sort((a, b) => b.length - a.length);
  return new RegExp(`(?<![\\w.+-])(?:${list.map(escapeRe).join("|")})(?![\\w.-])`);
}

/** The host:port of each origin, as a page might print it without the scheme. */
function hostForms(origins) {
  return KEYS.map((k) => new URL(origins[k]).host);
}

function rewriteReadme(text, replace) {
  let out = "";
  let rest = text;
  for (;;) {
    const start = rest.indexOf(MARK_START);
    if (start < 0) return out + rest;
    const end = rest.indexOf(MARK_END, start);
    if (end < 0) fail(`A README has ${MARK_START} without ${MARK_END}.`);
    out += rest.slice(0, start) + replace(rest.slice(start, end)) + MARK_END;
    rest = rest.slice(end + MARK_END.length);
  }
}

/** Problems with a site's _headers: CORS on the public agent files, the sandbox CSP, no framing block. */
export function headersProblems(text, site) {
  const problems = [];
  const blocks = new Map();
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (/^\S/.test(line)) { current = line.trim(); blocks.set(current, blocks.get(current) || []); } else if (current) blocks.get(current).push(line.trim());
  }
  const publicFiles = ["agent-manifest.json", `${site.network}.network.json`, "links.json", "agent-mcp.json",
    ".well-known/nsdeploy.json", ".well-known/nsdeploy-agent.json", ...site.extraCors];
  for (const file of publicFiles) {
    if (!(blocks.get(`/${file}`) || []).includes("Access-Control-Allow-Origin: *")) problems.push(`/${file} needs Access-Control-Allow-Origin: *`);
  }
  if (!(blocks.get("/runtime/sandbox-worker.js") || []).includes(CSP_SANDBOX)) problems.push(`/runtime/sandbox-worker.js needs ${CSP_SANDBOX}`);
  for (const [route, lines] of blocks) {
    if (lines.some((l) => /^X-Frame-Options:|frame-ancestors/i.test(l)) && (route === "/*" || route.startsWith("/bridge"))) problems.push(`${route} must not block framing: callers load bridge/action-bridge.html in a frame`);
    if (lines.some((l) => /^Access-Control-Allow-Origin/i.test(l)) && !publicFiles.includes(route.slice(1))) problems.push(`${route} has a CORS header but is not a public agent file`);
  }
  return problems;
}

/** Text files of one hosted site copy that name a local host or a file path, outside runtime/ and vendor/. */
export function leaks(dir, skipDirs = ["runtime", "vendor"]) {
  const found = [];
  for (const file of listFiles(dir, ["."], { skipDirs: new Set(skipDirs) })) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((line, i) => {
      const m = line.match(LEAK_RE);
      if (m) found.push(`${path.relative(dir, file)}:${i + 1}: ${m[0]}`);
    });
  }
  return found;
}

function run(args, env) {
  execFileSync(process.execPath, args, { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, ...env } });
}

function rebuild(repo, skill) {
  const build = path.join(skill, "scripts", "build_network.mjs");
  const env = { AGENTIFY_SKILL_DIR: skill };
  console.log("Syncing the designer sites (designers/sync.mjs)...");
  run([path.join(repo, "designers", "sync.mjs")], env);
  for (const key of KEYS) {
    const site = SITES[key];
    const hocon = path.join(repo, site.folder, `${site.network}.hocon`);
    const manifest = path.join(repo, site.folder, "agent-manifest.json");
    run([build, hocon, "--manifest", manifest], env);
    try {
      run([build, hocon, "--manifest", manifest, "--check"], env);
    } catch {
      fail(`build_network.mjs --check failed for ${site.folder}.`);
    }
    console.log(`Built and checked ${site.network} (${site.folder}).`);
  }
}

/** Rewrites the repository in place. Returns the files it changed (relative paths). */
export function setInPlace(repo, target, { build = true, skill = skillDir() } = {}) {
  const active = readActive(repo);
  validateOrigins(active.origins, ACTIVE_FILE);
  const local = validateOrigins(target.origins, target.profile);
  if (build && !skill) fail("Cannot find the agentify-website skill to rebuild the networks. Clone https://github.com/cognizant-ai-labs/agentic-web next to this repository, set AGENTIFY_SKILL_DIR, or add --skip-build. Nothing was changed.");

  const files = listFiles(repo, SCAN_ROOTS, { skipFile: (f) => path.basename(f) === "README.md" });
  const texts = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
  // The tree must name the active origins, and not already name a new one that it would
  // then turn back into a local one on the way back.
  const fromRe = originPattern(active.origins);
  if (![...texts.values()].some((t) => fromRe.test(t))) fail(`No site file names the origins in ${ACTIVE_FILE} (${active.profile}). Was it edited by hand?`);
  const changedKeys = KEYS.filter((k) => active.origins[k] !== target.origins[k]);
  if (changedKeys.length) {
    const newOnly = Object.fromEntries(KEYS.map((k) => [k, changedKeys.includes(k) ? target.origins[k] : "\u0000"]));
    const clash = changedKeys.map((k) => newOnly[k]);
    for (const [file, text] of texts) {
      for (const origin of clash) {
        if (new RegExp(`(?<![\\w.+-])${escapeRe(origin)}(?![\\w.-])`).test(text)) fail(`${path.relative(repo, file)} already names ${origin}, which is not in ${ACTIVE_FILE}. Switching would not be reversible. Remove it first.`);
      }
    }
  }

  const replace = makeReplacer(active.origins, target.origins);
  const changed = [];
  for (const [file, text] of texts) {
    const next = replace(text);
    if (next !== text) { writeFileSync(file, next); changed.push(path.relative(repo, file)); }
  }
  for (const rel of READMES) {
    const file = path.join(repo, rel);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, "utf8");
    const next = rewriteReadme(text, replace);
    if (next !== text) { writeFileSync(file, next); changed.push(rel); }
  }
  writeFileSync(path.join(repo, ACTIVE_FILE), activeText(target.profile, target.origins));

  if (build) rebuild(repo, skill);

  // Nothing may still name a replaced origin or its host.
  const after = listFiles(repo, SCAN_ROOTS, { skipFile: (f) => path.basename(f) === "README.md" });
  const oldOrigins = changedKeys.map((k) => active.origins[k]);
  // A local host:port printed without its scheme is a missed address too (a hosted name
  // may also be a made-up email domain, so only local ones are looked for).
  const oldHosts = changedKeys.map((k) => new URL(active.origins[k])).filter((u) => LOOPBACK.has(u.hostname))
    .map((u) => u.host).filter((h) => !hostForms(target.origins).includes(h));
  const stale = [];
  for (const file of after) {
    const text = readFileSync(file, "utf8");
    for (const needle of [...oldOrigins, ...oldHosts]) if (text.includes(needle)) stale.push(`${path.relative(repo, file)}: ${needle}`);
  }
  if (stale.length) fail(`These files still name an old address; add them to set-origins or fix them:\n  ${stale.join("\n  ")}`);
  if (!local) {
    const found = KEYS.flatMap((k) => leaks(path.join(repo, SITES[k].folder), [...SKIP_DIRS]).map((l) => `${SITES[k].folder}/${l}`));
    if (found.length) fail(`Local addresses or file paths left in the sites:\n  ${found.join("\n  ")}`);
  }
  for (const key of KEYS) {
    const problems = headersProblems(readFileSync(path.join(repo, SITES[key].folder, "_headers"), "utf8"), SITES[key]);
    if (problems.length) fail(`${SITES[key].folder}/_headers: ${problems.join("; ")}`);
  }
  return changed;
}

/** Writes upload-ready copies of the four sites under outDir. Leaves the repository unchanged. */
export function writeOut(repo, target, outDir) {
  const active = readActive(repo);
  validateOrigins(active.origins, ACTIVE_FILE);
  const local = validateOrigins(target.origins, target.profile);
  const out = path.resolve(outDir);
  const siteDirs = KEYS.map((k) => path.join(repo, SITES[k].folder));
  if (out === repo || siteDirs.some((d) => out === d || out.startsWith(d + path.sep) || d.startsWith(out + path.sep))) {
    fail("--out must be a folder of its own, such as deploy/dist, not a site folder or one that holds them.");
  }
  mkdirSync(out, { recursive: true });
  const replace = makeReplacer(active.origins, target.origins);
  for (const key of KEYS) {
    const site = SITES[key];
    const src = path.join(repo, site.folder);
    const dest = path.join(out, key);
    rmSync(dest, { recursive: true, force: true });
    cpSync(src, dest, {
      recursive: true,
      filter: (from) => {
        const rel = path.relative(src, from);
        if (!rel) return true;
        const parts = rel.split(path.sep);
        if (parts.includes("node_modules") || parts.includes(".DS_Store")) return false;
        if (parts[0] === "tests" || rel === "README.md" || rel.endsWith(".hocon")) return false;
        return true;
      },
    });
    for (const file of listFiles(dest, ["."], { skipDirs: new Set(["runtime", "vendor"]) })) {
      const text = readFileSync(file, "utf8");
      const next = replace(text);
      if (next !== text) writeFileSync(file, next);
    }
    for (const need of ["index.html", "_headers", "agent-manifest.json", `${site.network}.network.json`, "bridge/action-bridge.html", ".well-known/nsdeploy.json"]) {
      if (!existsSync(path.join(dest, need))) fail(`${site.folder}: ${need} is missing. Build the network first.`);
    }
    const problems = headersProblems(readFileSync(path.join(dest, "_headers"), "utf8"), site);
    if (problems.length) fail(`${site.folder}/_headers: ${problems.join("; ")}`);
    if (!local) {
      const found = leaks(dest);
      if (found.length) fail(`${key}: local addresses or file paths left:\n  ${found.join("\n  ")}`);
    }
  }
  return KEYS.map((k) => path.join(out, k));
}

function usage() {
  const { profiles } = JSON.parse(readFileSync(path.join(REPO, PROFILES_FILE), "utf8"));
  const active = existsSync(path.join(REPO, ACTIVE_FILE)) ? readActive(REPO).profile : "unknown";
  console.log(`Usage: node scripts/set-origins.mjs <profile | file.json> [--out <folder>] [--skip-build]
Profiles in ${PROFILES_FILE}: ${Object.keys(profiles).join(", ")}. Now: ${active}.`);
}

async function main(argv) {
  const args = [...argv];
  const take = (flag) => {
    const i = args.indexOf(flag);
    if (i < 0) return undefined;
    const value = args[i + 1];
    if (!value || value.startsWith("--")) fail(`${flag} needs a folder.`);
    args.splice(i, 2);
    return value;
  };
  const outDir = take("--out");
  const skip = args.includes("--skip-build");
  const rest = args.filter((a) => a !== "--skip-build");
  if (rest.length !== 1 || rest[0].startsWith("--")) { usage(); process.exitCode = rest.length ? 1 : 0; return; }
  const target = loadTarget(rest[0]);
  if (outDir) {
    const dirs = writeOut(REPO, target, outDir);
    console.log(`Wrote the four sites for "${target.profile}":`);
    for (const key of KEYS) console.log(`  ${path.relative(process.cwd(), dirs[KEYS.indexOf(key)]) || "."}  ->  ${target.origins[key]}`);
    return;
  }
  const changed = setInPlace(REPO, target, { build: !skip });
  console.log(`Now using "${target.profile}". ${changed.length} files changed.`);
  for (const key of KEYS) console.log(`  ${SITES[key].name}: ${target.origins[key]}`);
  if (skip) console.log("Networks were not rebuilt (--skip-build): run this again where the starter kit is.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(REPO, "scripts", "set-origins.mjs")) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.userFacing ? error.message : error);
    process.exitCode = 1;
  });
}
