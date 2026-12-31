// The development timeline (docs/timeline) is written from one file, scripts/timeline/story.mjs: the page and the
// short version on GitHub say the same, every picture is there, and it keeps to the site's words.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { stages, threads, intro } from "../timeline/story.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), DIR = path.join(ROOT, "docs/timeline");
const read = (f) => fs.readFileSync(path.join(DIR, f), "utf8");

test("the timeline's page and README are what the story says", (t) => {
  try { execFileSync("git", ["cat-file", "-e", `${stages[0].commit}^{commit}`], { cwd: ROOT, stdio: "pipe" }); } catch { return t.skip("needs the whole git history, for the dates of the commits"); }
  execFileSync("node", [path.join(ROOT, "scripts/timeline/build.mjs"), "--check"], { stdio: "pipe" });
});

test("every picture and file the timeline shows is there, with words for people who can't see it", () => {
  for (const p of [intro.first, intro.last, ...[...stages, ...threads].flatMap((s) => s.pics)]) {
    assert.ok(fs.existsSync(path.join(DIR, p.src)), p.src);
    assert.ok(p.alt.length > 20, `${p.src} says what it shows`);
  }
  for (const t of threads) assert.match(read("index.html"), new RegExp(`href="#${t.id}"[\\s\\S]*id="${t.id}"`), `${t.id} is in the list of steps and on the page`);
  for (const f of ["index.html", "README.md"]) for (const [, u] of read(f).matchAll(/(?:src|href)="(?!https?:|#|data:)([^"]+)"/g)) assert.ok(fs.existsSync(path.join(DIR, u)), `${f}: ${u}`);
});

test("the timeline keeps to the site's words and asks nothing of another website", () => {
  for (const f of ["index.html", "README.md"]) {
    const t = read(f);
    assert.doesNotMatch(t.replace(/<style>[\s\S]*?<\/style>/g, ""), /\bcloth\b|\bmakers\b|\d ?% of/i, f);
  }
  assert.doesNotMatch(read("index.html"), /<(?:script|link(?! rel="canonical")|img)[^>]+(?:src|href)="https?:/, "no file from elsewhere (a canonical link loads nothing)");
  assert.doesNotMatch(read("index.html"), /text-transform|letter-spacing/);
});

test("the shared copy has no link to the repository, and every file it uses", (t) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), "timeline-"));
  t.after(() => fs.rmSync(out, { recursive: true, force: true }));
  execFileSync("node", [path.join(ROOT, "scripts/timeline/public.mjs"), out], { stdio: "pipe" });
  const page = fs.readFileSync(path.join(out, "index.html"), "utf8");
  assert.doesNotMatch(page, /github/i);
  for (const p of [intro.first, intro.last, ...[...stages, ...threads].flatMap((s) => s.pics)]) assert.ok(fs.existsSync(path.join(out, p.src)), p.src);
  for (const [, u] of page.matchAll(/url\("([^"]+)"\)/g)) assert.ok(fs.existsSync(path.join(out, u)), u);
  assert.match(page, /property="og:image" content="https:\/\/[^"]+\.jpg"/);
});
