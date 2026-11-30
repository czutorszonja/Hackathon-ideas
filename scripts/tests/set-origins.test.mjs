// Checks scripts/set-origins.mjs on a temporary copy of the repository: switching to
// hosted origins and back gives a byte-identical tree, every address is rewritten, the
// upload copies hold no local address or file path, and bad origins are refused.
// Run from the repository root: node --test "scripts/tests/*.test.mjs"
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { SITES, headersProblems, leaks, listFiles, loadTarget, makeReplacer, validateOrigins } from "../set-origins.mjs";
import { REPO, skillDir } from "../skill-dir.mjs";

const SKILL = skillDir();
const PROD = {
  studio: "https://szugar-studio.example.org",
  pipacs: "https://szugar-pipacs.example.org",
  kavics: "https://szugar-kavics.example.org",
  remnant_room: "https://szugar-remnant-room.example.org",
};
const LOCAL = loadTarget("local").origins;
// Where each site's address must appear once hosted (the places PLAN.md lists).
const EXPECTED = {
  "studio/js/config.js": ["remnant_room", "pipacs", "kavics"],
  "studio/szugar_studio.hocon": ["pipacs", "kavics", "remnant_room"],
  "studio/szugar_studio.network.json": ["pipacs", "kavics", "remnant_room"],
  "studio/bridge/bridge-actions.js": ["pipacs", "kavics", "remnant_room"],
  "studio/agent-manifest.json": ["pipacs", "kavics", "remnant_room"],
  "fabric-shop/bridge/basket-window.js": ["studio"],
  "fabric-shop/js/catalog.js": ["studio"],
  "designers/_template/bridge/bag-window.js": ["studio"],
  "designers/_template/js/collective.js": ["studio"],
  "designers/pipacs/bridge/bag-window.js": ["studio"],
  "designers/pipacs/js/collective.js": ["studio"],
  "designers/pipacs/index.html": ["studio"],
  "designers/kavics/bridge/bag-window.js": ["studio"],
  "designers/kavics/js/collective.js": ["studio"],
  "designers/kavics/index.html": ["studio"],
};

/** A copy of what set-origins touches, without .git, scratch/ or deploy/dist. */
function copyRepo() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "szugar-origins-"));
  for (const item of ["studio", "fabric-shop", "designers", "standard", "deploy", "scripts", "README.md", "package.json"]) {
    cpSync(path.join(REPO, item), path.join(dir, item), {
      recursive: true,
      filter: (src) => !/[\\/](node_modules|dist)([\\/]|$)/.test(path.relative(REPO, src)),
    });
  }
  return dir;
}

function snapshot(dir) {
  const out = new Map();
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else out.set(path.relative(dir, full), createHash("sha256").update(readFileSync(full)).digest("hex"));
    }
  };
  walk(dir);
  return out;
}

function setOrigins(dir, args) {
  return execFileSync(process.execPath, [path.join(dir, "scripts", "set-origins.mjs"), ...args], {
    cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, AGENTIFY_SKILL_DIR: SKILL || "" },
  });
}

function refusal(dir, args) {
  try {
    setOrigins(dir, args);
  } catch (error) {
    return String(error.stderr);
  }
  return null;
}

test("origins are checked: hosted ones need https, one each, no path, not mixed with local", () => {
  assert.equal(validateOrigins(LOCAL, "local"), true);
  assert.equal(validateOrigins(PROD, "prod"), false);
  assert.equal(validateOrigins(loadTarget("cloudflare").origins, "cloudflare"), false);
  assert.equal(validateOrigins(loadTarget("netlify").origins, "netlify"), false);
  const bad = [
    [{ ...PROD, studio: "http://szugar-studio.example.org" }, /need https: studio/],
    [{ ...PROD, kavics: PROD.pipacs }, /its own origin/],
    [{ ...PROD, pipacs: "https://szugar.example.org/pipacs" }, /origin only/],
    [{ ...PROD, pipacs: "https://szugar.example.org/" }, /origin only/],
    [{ ...PROD, remnant_room: LOCAL.remnant_room }, /mixes local and hosted/],
    [{ ...PROD, shop: "https://x.example.org" }, /unknown site shop/],
    [{ studio: PROD.studio }, /pipacs is missing/],
  ];
  for (const [origins, re] of bad) assert.throws(() => validateOrigins(origins, "test"), re);
  assert.throws(() => loadTarget("nowhere"), /No profile "nowhere"/);
});

test("the Cloudflare profile is the four proposed Pages projects", () => {
  assert.deepEqual(loadTarget("cloudflare").origins, {
    studio: "https://szugar-studio.pages.dev",
    pipacs: "https://szugar-pipacs.pages.dev",
    kavics: "https://szugar-kavics.pages.dev",
    remnant_room: "https://szugar-remnant-room.pages.dev",
  });
  assert.equal(JSON.parse(readFileSync(path.join(REPO, "deploy", "active-origins.json"), "utf8")).profile, "local",
    "the committed tree uses the local profile");
});

test("addresses are swapped in one pass, never inside a longer host or port", () => {
  const swap = makeReplacer(LOCAL, PROD);
  assert.equal(swap('"http://[::1]:8082/pipacs"'), '"https://szugar-pipacs.example.org/pipacs"');
  assert.equal(swap("http://localhost:80810/ http://localhost:8081.x http://127.0.0.1:8080"), "http://localhost:80810/ http://localhost:8081.x https://szugar-studio.example.org");
  const crossed = makeReplacer(LOCAL, { ...LOCAL, pipacs: LOCAL.kavics, kavics: LOCAL.pipacs });
  assert.equal(crossed("http://[::1]:8082 http://[::1]:8083"), "http://[::1]:8083 http://[::1]:8082");
});

test("every site's _headers gives CORS on its public agent files and the sandbox worker's CSP", () => {
  for (const site of Object.values(SITES)) {
    const text = readFileSync(path.join(REPO, site.folder, "_headers"), "utf8");
    assert.deepEqual(headersProblems(text, site), [], site.folder);
  }
  const studio = SITES.studio;
  const good = readFileSync(path.join(REPO, "studio", "_headers"), "utf8");
  assert.match(headersProblems(good.replace("/links.json\n  Access-Control-Allow-Origin: *\n", ""), studio).join(), /links\.json needs/);
  assert.match(headersProblems(`${good}/bridge/*\n  X-Frame-Options: DENY\n`, studio).join(), /must not block framing/);
  assert.match(headersProblems(`${good}/js/*\n  Access-Control-Allow-Origin: *\n`, studio).join(), /not a public agent file/);
  assert.match(headersProblems(good.replace("connect-src 'none'", "connect-src *"), studio).join(), /sandbox-worker\.js needs/);
});

test("hosted and back to local gives a byte-identical tree; upload copies match the rebuilt sites", { timeout: 180_000 }, (t) => {
  const dir = copyRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const before = snapshot(dir);
  const prodFile = path.join(dir, "prod-origins.json");
  writeFileSync(prodFile, JSON.stringify(PROD));
  const build = SKILL ? [] : ["--skip-build"];

  // Upload copies, written from the local tree without touching it.
  const out = path.join(dir, "out");
  setOrigins(dir, [prodFile, "--out", out]);
  for (const [key, site] of Object.entries(SITES)) {
    const copy = path.join(out, key);
    assert.deepEqual(leaks(copy), [], `${key}: local addresses or paths`);
    assert.ok(!existsSync(path.join(copy, "tests")) && !existsSync(path.join(copy, "README.md")), key);
    assert.ok(!existsSync(path.join(copy, `${site.network}.hocon`)), key);
    assert.deepEqual(headersProblems(readFileSync(path.join(copy, "_headers"), "utf8"), site), []);
  }
  rmSync(out, { recursive: true });
  rmSync(prodFile);
  assert.deepEqual(snapshot(dir), before, "--out left the tree unchanged");
  writeFileSync(prodFile, JSON.stringify(PROD));
  setOrigins(dir, [prodFile, "--out", out]);

  // In place, with designers/sync.mjs and the network builds when the kit is here.
  setOrigins(dir, [prodFile, ...build]);
  for (const [file, keys] of Object.entries(EXPECTED)) {
    const text = readFileSync(path.join(dir, file), "utf8");
    for (const key of keys) assert.ok(text.includes(PROD[key]), `${file} names ${key}'s hosted origin`);
  }
  for (const site of Object.values(SITES)) {
    const files = listFiles(path.join(dir, site.folder), ["."], { skipDirs: new Set(["tests", "runtime", "vendor"]) });
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      for (const origin of Object.values(LOCAL)) assert.ok(!text.includes(origin), `${path.relative(dir, file)} still names ${origin}`);
    }
  }
  for (const rel of ["studio/README.md", "fabric-shop/README.md", "designers/README.md", "designers/pipacs/README.md"]) {
    const text = readFileSync(path.join(dir, rel), "utf8");
    const block = text.slice(text.indexOf("<!-- set-origins:start -->"), text.indexOf("<!-- set-origins:end -->"));
    assert.match(block, /check_partner\.mjs/, rel);
    for (const origin of Object.values(LOCAL)) assert.ok(!block.includes(origin), `${rel} check_partner block still names ${origin}`);
    assert.match(text, /--port 808\d/, `${rel} keeps its local run commands`);
  }
  // The upload copies are the same files as the rebuilt sites (only dev files left out),
  // so rewriting the built network files equals rebuilding them.
  for (const [key, site] of Object.entries(SITES)) {
    const copy = snapshot(path.join(out, key));
    const built = snapshot(path.join(dir, site.folder));
    for (const [file, hash] of copy) assert.equal(hash, built.get(file), `${key}/${file}`);
  }
  rmSync(out, { recursive: true });
  rmSync(prodFile);

  setOrigins(dir, ["local", ...build]);
  const after = snapshot(dir);
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter((f) => before.get(f) !== after.get(f));
  assert.deepEqual(changed, [], "the tree is byte-identical after the round trip");
});

test("set-origins refuses to start when the tree does not match deploy/active-origins.json", (t) => {
  const dir = copyRepo();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const before = snapshot(dir);
  const active = path.join(dir, "deploy", "active-origins.json");
  const edited = JSON.parse(readFileSync(active, "utf8"));
  edited.origins = { ...PROD };
  writeFileSync(active, JSON.stringify(edited));
  assert.match(refusal(dir, ["local", "--skip-build"]), /No site file names the origins/);
  writeFileSync(active, readFileSync(path.join(REPO, "deploy", "active-origins.json")));
  // A hosted origin the tree already names elsewhere would not come back on the way back.
  const config = path.join(dir, "studio", "js", "config.js");
  writeFileSync(config, `${readFileSync(config, "utf8")}// see https://szugar-studio.pages.dev\n`);
  assert.match(refusal(dir, ["cloudflare", "--skip-build"]), /already names https:\/\/szugar-studio\.pages\.dev/);
  writeFileSync(config, readFileSync(path.join(REPO, "studio", "js", "config.js")));
  assert.match(refusal(dir, ["cloudflare", "--out", path.join(dir, "studio")]), /must be a folder of its own/);
  assert.deepEqual(snapshot(dir), before, "nothing was changed");
});
