// The demo video has to fit in two minutes, and its recorder must never replace an earlier take.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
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
