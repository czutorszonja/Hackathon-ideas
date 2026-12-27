// The demo video has to fit in two minutes, and its recorder must never replace an earlier take.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { parts, savedBy, shortWait, whenShort } from "../demo/shorten.mjs";
import { STEPS } from "../demo/steps.mjs";

const RECORDER = new URL("../demo/record.mjs", import.meta.url).pathname;
const run = (dir, ...args) => spawnSync(process.execPath, [RECORDER, "--tools", dir, ...args], { encoding: "utf8", timeout: 20000, env: { ...process.env, NODE_PATH: "" } });

test("the demo's steps fit in the two minutes allowed, and each has words to say", () => {
  const total = STEPS.reduce((sum, step) => sum + step.seconds, 0);
  assert.ok(total <= 118, `the steps take ${total} seconds`);
  for (const step of STEPS) {
    const words = step.say.split(/\s+/).length;
    assert.ok(words >= 8 && words / step.seconds <= 2.6, `"${step.name}": ${words} words in ${step.seconds} s`);
    assert.equal(typeof step.run, "function");
  }
});

test("the recorder keeps earlier takes and says what is missing", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "demo-"));
  try {
    const take = path.join(dir, "take.mp4"), voice = path.join(dir, "voice.m4a");
    writeFileSync(take, "first take"); writeFileSync(voice, "voice");
    const again = run(dir, "--add-voice", voice, "--to", take, "--out", take);
    assert.notEqual(again.status, 0); assert.match(again.stderr, /already there/);
    assert.equal(readFileSync(take, "utf8"), "first take");
    const none = run(dir, "--add-voice", path.join(dir, "none.m4a"), "--to", take, "--out", path.join(dir, "b.mp4"));
    assert.notEqual(none.status, 0); assert.match(none.stderr, /There is no file/);
    const bare = run(dir, "--rehearse");
    assert.notEqual(bare.status, 0); assert.match(bare.stderr, /playwright-core is missing/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("a take with a real AI plays only its marked waits faster, and the step times follow", () => {
  const waits = [{ from: 10, to: 34 }, { from: 50, to: 51 }];
  assert.equal(shortWait(24), 2); assert.equal(shortWait(1), 1, "a short wait is left alone"); assert.equal(savedBy(waits), 22);
  assert.deepEqual([5, 10, 22, 34, 50.5, 60].map((t) => whenShort(t, waits)), [5, 10, 11, 12, 28.5, 38]);
  const cut = parts(waits, 2, 64);
  assert.deepEqual(cut.map((c) => [c.from, c.to, c.speed]), [[0, 12, 1], [12, 36, 12], [36, 52, 1], [52, 53, 1], [53, 64, 1]]);
  assert.equal(cut.reduce((sum, c) => sum + (c.to - c.from) / c.speed, 0), 64 - savedBy(waits));
});

test("the demo browser that holds the founder's key stays outside the project, and a take never clears the saved setups", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "demo-"));
  try {
    for (const how of ["--with-my-ai", "--set-up"]) {
      const inside = spawnSync(process.execPath, [RECORDER, how, "--rehearse", "--tools", dir, "--profile", new URL("../../demo-browser", import.meta.url).pathname], { encoding: "utf8", timeout: 20000 });
      assert.notEqual(inside.status, 0); assert.match(inside.stderr, /outside the project folder/);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const read = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");
  const kept = /const KEEP = \["([^"]+)", "([^"]+)"\]/.exec(read("scripts/demo/record.mjs"));
  assert.ok(read("studio/runtime/byok.js").includes(`"${kept[1]}"`) && read("studio/js/provider-bridge.js").includes(`"${kept[2]}"`));
});
