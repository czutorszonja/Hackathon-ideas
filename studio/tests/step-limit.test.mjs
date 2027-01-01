// The design example in the guide, and what the chat says when a model never stops calling tools.
import test from "node:test";
import assert from "node:assert/strict";
import { StudioPage } from "../js/app.js";
import { DESIGN_EXAMPLE } from "../js/design-spec.js";
import { runAgentManual } from "../runtime/runner.js";

test("the guide's example design is accepted by the page exactly as it is written", async () => {
  const page = new StudioPage();
  const r = page.makeDesign({ mode: "create", scope: "new", design: DESIGN_EXAMPLE });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(r.warnings.filter((w) => !/^sameOutline|^A shorts base was added/.test(w)), []);
  for (const request of ["white jeans", "Design a trousers, with futuristic design"]) {
    const s = await new StudioPage().startDesign({ mode: "create", request });
    assert.ok(s.guide.example.endsWith(DESIGN_EXAMPLE), request);
    assert.ok(s.guide.decor, request);
  }
});

test("a front agent that only calls tools ends in words a visitor can use; another agent keeps the plain reason", async () => {
  const run = async (isTop) => {
    const notes = [], spec = { instructions: "x", max_steps: 2, tools: [] };
    const trace = { start: () => 1, end() {}, fail() {}, update() {}, note: (type, data) => notes.push({ type, ...data }) };
    const ctx = {
      isTop, frontMan: "front", displayOrigin: "here", trace, slyData: {}, composition: null,
      network: { name: "n", config: {}, getAgentSpec: (name) => (name === "front" ? spec : null) },
      llm: { chat: async () => ({ content: "", toolCalls: [{ id: "a", function: { name: "nothing", arguments: "{}" } }] }) },
    };
    const error = await runAgentManual(ctx, "front", "hello", null, []).then(() => null, (e) => e);
    return { error, notes };
  };
  const top = await run(true);
  assert.match(top.error.message, /ran out of tries.*AI model settings/);
  assert.doesNotMatch(top.error.message, /front|steps on tool calls/);
  assert.ok(top.notes.some((n) => n.type === "step_limit" && n.maxSteps === 2));
  assert.match((await run(false)).error.message, /used all 2 of its steps on tool calls/);
});
