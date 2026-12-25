// The AI setup's lists (ai-models.js) and how a chosen effort reaches each provider
// (provider-bridge.js), driven through the runtime's own client with a stand-in network.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as M from "../js/ai-models.js";
import * as B from "../js/provider-bridge.js";
import { LlmClient } from "../runtime/llm.js";
import { visionClient } from "../js/references.js";

const caps = (levels) => ({ image_input: { supported: true }, effort: { supported: levels.length > 0, ...Object.fromEntries(["low", "medium", "high", "xhigh", "max"].map((e) => [e, { supported: levels.includes(e) }])) } });
const reply = (body, status = 200) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status });
const sse = (events) => reply(events.map((e) => `event: ${e.type || "x"}\ndata: ${JSON.stringify(e)}\n\n`).join(""));
const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test("models: a provider's own list, without what cannot run the agents", () => {
  const claude = M.readList({ data: [
    { id: "claude-opus-5-6", display_name: "Claude Opus 5.6", lifecycle: "active", capabilities: caps(["low", "medium", "high", "xhigh", "max"]) },
    { id: "claude-haiku-4-5-20251001", display_name: "Claude Haiku 4.5", lifecycle: "active", capabilities: caps([]) },
    { id: "claude-old", display_name: "Old", lifecycle: "retired", capabilities: caps([]) },
  ] }, "anthropic");
  assert.deepEqual(claude.map((m) => [m.name, m.efforts.length, m.sees]), [["Claude Opus 5.6", 5, true], ["Claude Haiku 4.5", 0, true]]);
  const openai = M.readList({ data: ["gpt-6-astra", "gpt-5.5", "gpt-5.5-2026-04-02", "gpt-5.5-pro", "gpt-image-2", "gpt-realtime", "whisper-1", "text-embedding-3-large", "gpt-4o-mini-tts", "o3", "sora-2"].map((id) => ({ id })) }, "openai");
  assert.deepEqual(openai.map((m) => m.id), ["gpt-6-astra", "gpt-5.5", "o3"]);
  const google = M.readList({ data: ["models/gemini-3.8-flash", "models/gemini-embedding-2", "models/gemini-3.8-flash-image", "models/veo-4", "models/gemini-3.8-flash-preview-tts"].map((id) => ({ id })) }, "google");
  assert.deepEqual(google.map((m) => m.name), ["Gemini 3.8 Flash"]);
  const router = M.readList({ data: [
    { id: "anthropic/claude-opus-5.6", name: "Anthropic: Claude Opus 5.6", supported_parameters: ["tools", "reasoning"], reasoning: { supported_efforts: ["max", "xhigh", "high", "medium", "low"] }, architecture: { input_modalities: ["text", "image"] } },
    { id: "anthropic/claude-opus-5.6:batch", name: "Anthropic: Claude Opus 5.6 (batch)", supported_parameters: ["tools", "reasoning"] },
    { id: "some/no-tools", name: "No tools", supported_parameters: ["temperature"] },
    { id: "some/plain", name: "Plain", supported_parameters: ["tools"] },
  ] }, "openrouter");
  assert.deepEqual(router.map((m) => [m.id, m.efforts.length]), [["anthropic/claude-opus-5.6", 5], ["some/plain", 0]]);
  assert.deepEqual(M.readList("nonsense"), []);
});

test("a router's models come by maker, each maker's newest among its own", async () => {
  const { groupModels } = await import("../js/ai-models.js");
  const groups = groupModels(["a/one", "b/two", "~a/one-latest"].map((id) => ({ id, name: id.replace("~", "") })), ["b/two"]);
  assert.deepEqual(groups.map((g) => [g.label, g.models.map((m) => m.id)]), [["Suggested", ["b/two"]], ["All the others", ["a/one", "~a/one-latest"]]]);
  const more = groupModels(["a/one", "b/two", "~a/one-latest"].map((id) => ({ id, name: id.replace("~", "") })));
  assert.deepEqual(more.map((g) => [g.label, g.models.length]), [["a", 2], ["b", 1]]);
});

test("models: before a key, a short known list with the provider's default first", () => {
  const known = M.knownModels("https://api.anthropic.com/v1", "claude-opus-5-6");
  assert.equal(known[0].id, "claude-opus-5-6");
  assert.ok(known.every((m) => m.efforts.length >= 4));
  assert.deepEqual(M.knownModels("https://api.otari.ai/api/v1", "alibaba/qwen3.8-flash").map((m) => m.id), ["alibaba/qwen3.8-flash"]);
  assert.deepEqual(M.EFFORTS.map((e) => e.id), ["", "low", "medium", "high", "xhigh", "max"]);
});

test("models: the key goes to its provider and nowhere else", async () => {
  const seen = [];
  const fetchImpl = async (url, init) => { seen.push([url, init]); return reply({ data: [{ id: "claude-opus-5-6", display_name: "Claude Opus 5.6", capabilities: caps(["low", "max"]) }] }); };
  const got = await M.askModels("https://api.anthropic.com/v1", "sk-ant-x", { fetchImpl });
  assert.deepEqual(got.models[0].efforts, ["low", "max"]);
  assert.equal(new URL(seen[0][0]).origin, "https://api.anthropic.com");
  assert.ok(!seen[0][0].includes("sk-ant-x"));
  assert.equal(seen[0][1].headers["x-api-key"], "sk-ant-x");
  assert.equal((await M.askModels("http://example.com/v1", "k", { fetchImpl })).ok, false);
  assert.equal(seen.length, 1, "a key is never sent over plain http");
  assert.equal((await M.askModels("https://api.openai.com/v1", "k", { fetchImpl: async () => reply({}, 401) })).reason, "key");
  assert.equal((await M.askModels("https://api.openai.com/v1", "k", { fetchImpl: async () => { throw new TypeError("no"); } })).reason, "unreachable");
});

test("effort: kept with each setup, and per tab", () => {
  const local = memory(), session = memory();
  B.saveEffort("p1", "xhigh", local);
  B.saveEffort("p2", "nonsense", local);
  assert.equal(B.effortOf("p1", local), "xhigh");
  assert.equal(B.effortOf("p2", local), "");
  assert.equal(B.activeEffort({ session, local, selectedId: "p1" }), "xhigh");
  B.useEffort("low", session);
  assert.equal(B.activeEffort({ session, local, selectedId: "p1" }), "low");
  B.saveEffort("p1", "", local);
  assert.deepEqual(B.savedEfforts(local), {});
});

/** Run the runtime's own client through the wrapped fetch. */
async function talk({ router, model, effort, answers, tools = TOOLS, messages = TALK, key = "k-1" }) {
  const calls = [];
  const events = [];
  const win = {
    fetch: async (url, init) => { calls.push({ url, headers: init.headers, body: JSON.parse(init.body) }); return answers.shift(); },
    document: { dispatchEvent: (e) => events.push(e.detail) },
    CustomEvent: class { constructor(type, o) { this.type = type; this.detail = o.detail; } },
  };
  const off = B.installEffort({ win, setup: () => ({ key: "k-1", router }), effort: () => effort });
  const real = globalThis.fetch;
  globalThis.fetch = win.fetch;
  try {
    const said = [];
    const out = await new LlmClient({ baseUrl: router, apiKey: key }).chat({ model, messages, tools, onContentDelta: (t) => said.push(t) });
    return { calls, events, out, said };
  } finally { globalThis.fetch = real; off(); }
}
const TOOLS = [{ type: "function", function: { name: "make_design", description: "Make it", parameters: { type: "object", properties: { design: { type: "string" } }, required: ["design"] } } }];
const TALK = [
  { role: "system", content: "You are a stylist." },
  { role: "user", content: "A red skirt" },
  { role: "assistant", content: "", tool_calls: [{ id: "call.1", type: "function", function: { name: "make_design", arguments: "{\"design\":\"red\"}" } }] },
  { role: "tool", tool_call_id: "call.1", name: "make_design", content: "{\"ok\":true}" },
  { role: "user", content: "longer" },
];
const CLAUDE = () => sse([
  { type: "message_start", message: { model: "claude-opus-5-6", usage: { input_tokens: 10, cache_read_input_tokens: 5 } } },
  { type: "content_block_start", index: 0, content_block: { type: "thinking", thinking: "" } },
  { type: "content_block_delta", index: 0, delta: { type: "signature_delta", signature: "x" } },
  { type: "content_block_start", index: 1, content_block: { type: "text", text: "" } },
  { type: "content_block_delta", index: 1, delta: { type: "text_delta", text: "One mom" } },
  { type: "content_block_delta", index: 1, delta: { type: "text_delta", text: "ent." } },
  { type: "content_block_start", index: 2, content_block: { type: "tool_use", id: "toolu_1", name: "make_design", input: {} } },
  { type: "content_block_delta", index: 2, delta: { type: "input_json_delta", partial_json: "{\"design\":" } },
  { type: "content_block_delta", index: 2, delta: { type: "input_json_delta", partial_json: "\"long\"}" } },
  { type: "content_block_start", index: 3, content_block: { type: "tool_use", id: "toolu_2", name: "make_design", input: {} } },
  { type: "message_delta", delta: { stop_reason: "tool_use" }, usage: { output_tokens: 7 } },
  { type: "message_stop" },
]);

test("effort: Claude gets it on its own Messages API, and the runtime reads the answer as before", async () => {
  const { calls, out, said } = await talk({ router: "https://api.anthropic.com/v1", model: "claude-opus-5-6", effort: "xhigh", answers: [CLAUDE()] });
  const { url, headers, body } = calls[0];
  assert.equal(url, "https://api.anthropic.com/v1/messages");
  assert.equal(headers["x-api-key"], "k-1");
  assert.deepEqual(body.output_config, { effort: "xhigh" });
  assert.equal(body.system, "You are a stylist.");
  assert.equal(body.thinking, undefined, "Claude 5 thinks without being asked");
  assert.deepEqual(body.messages.map((m) => [m.role, m.content.map((c) => c.type)]), [["user", ["text"]], ["assistant", ["tool_use"]], ["user", ["tool_result", "text"]]]);
  assert.equal(body.messages[1].content[0].id, body.messages[2].content[0].tool_use_id);
  assert.match(body.messages[1].content[0].id, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(body.messages[1].content[0].input, { design: "red" });
  assert.equal(body.tools[0].input_schema.required[0], "design");
  assert.equal(out.content, "One moment.");
  assert.deepEqual(said, ["One mom", "ent."]);
  assert.equal(out.finishReason, "tool_calls");
  assert.deepEqual(out.toolCalls.map((t) => [t.id, t.function.name, t.function.arguments]), [["toolu_1", "make_design", "{\"design\":\"long\"}"], ["toolu_2", "make_design", "{}"]]);
  assert.equal(out.usage.prompt_tokens, 15);
});

test("effort: Claude 4.6 to 4.8 are asked to think; a provider error mid-answer reaches the visitor", async () => {
  assert.deepEqual(B.toClaude({ model: "claude-opus-4-8", messages: [] }, "low").thinking, { type: "adaptive" });
  assert.equal(B.toClaude({ model: "claude-opus-4-5", messages: [] }, "low").thinking, undefined);
  await assert.rejects(talk({ router: "https://api.anthropic.com/v1", model: "claude-opus-5-6", effort: "low", answers: [sse([{ type: "message_start", message: { model: "m" } }, { type: "error", error: { message: "Overloaded" } }])] }), /Overloaded/);
});

test("effort: OpenAI's newer models use the Responses API, with nothing stored there", async () => {
  const answer = () => sse([
    { type: "response.created", response: { model: "gpt-6-astra" } },
    { type: "response.output_text.delta", delta: "Right." },
    { type: "response.output_item.added", output_index: 1, item: { type: "function_call", call_id: "c9", name: "make_design" } },
    { type: "response.function_call_arguments.delta", output_index: 1, delta: "{\"design\":\"x\"}" },
    { type: "response.completed", response: { model: "gpt-6-astra", usage: { input_tokens: 3, output_tokens: 4, total_tokens: 7 } } },
  ]);
  const a = await talk({ router: "https://api.openai.com/v1", model: "gpt-6-astra", effort: "", answers: [answer()] });
  assert.equal(a.calls[0].url, "https://api.openai.com/v1/responses");
  assert.equal(a.calls[0].body.store, false);
  assert.equal(a.calls[0].body.reasoning, undefined);
  assert.deepEqual(a.calls[0].body.input.map((i) => i.type || i.role), ["developer", "user", "function_call", "function_call_output", "user"]);
  assert.deepEqual([a.out.content, a.out.toolCalls[0].id, a.out.toolCalls[0].function.arguments, a.out.finishReason], ["Right.", "c9", "{\"design\":\"x\"}", "tool_calls"]);
  const b = await talk({ router: "https://api.openai.com/v1", model: "gpt-5.5", effort: "high", answers: [answer()] });
  assert.deepEqual(b.calls[0].body.reasoning, { effort: "high" });
});

const PLAIN = () => sse([{ model: "m", choices: [{ delta: { content: "ok" }, finish_reason: "stop" }] }]);

test("effort: other providers get reasoning_effort; a refused level is dropped once and the page is told", async () => {
  const g = await talk({ router: "https://generativelanguage.googleapis.com/v1beta/openai", model: "models/gemini-3.8-flash", effort: "low", answers: [PLAIN()] });
  assert.equal(g.calls[0].body.reasoning_effort, "low");
  assert.ok(g.calls[0].url.endsWith("/chat/completions"));
  const o = await talk({ router: "https://openrouter.ai/api/v1", model: "x/y", effort: "high", answers: [PLAIN()] });
  assert.deepEqual(o.calls[0].body.reasoning, { effort: "high" });
  const r = await talk({ router: "https://api.otari.ai/api/v1", model: "x/y", effort: "high", answers: [reply({ error: { message: "reasoning_effort is not supported" } }, 400), PLAIN()] });
  assert.equal(r.calls.length, 2);
  assert.equal(r.calls[1].body.reasoning_effort, undefined);
  assert.equal(r.out.content, "ok");
  assert.deepEqual(r.events, [{ effort: "high", model: "x/y" }]);
  await assert.rejects(talk({ router: "https://api.otari.ai/api/v1", model: "x/y", effort: "high", answers: [reply({ error: { message: "bad key" } }, 401)] }), /401/);
});

test("effort: with none chosen, or for another key or address, the request is untouched", async () => {
  const none = await talk({ router: "https://api.anthropic.com/v1", model: "claude-opus-5-6", effort: "", answers: [PLAIN()] });
  assert.equal(none.calls[0].url, "https://api.anthropic.com/v1/chat/completions");
  assert.deepEqual(Object.keys(none.calls[0].body).sort(), ["messages", "model", "stream", "tool_choice", "tools"]);
  const other = await talk({ router: "https://api.anthropic.com/v1", model: "claude-opus-5-6", effort: "max", key: "someone-else", answers: [PLAIN()] });
  assert.equal(other.calls[0].url, "https://api.anthropic.com/v1/chat/completions");
});

test("photos: Claude and OpenAI are asked without a temperature, and Claude gets the picture itself", async () => {
  const bodies = [];
  const fetchImpl = async (url, init) => { bodies.push(JSON.parse(init.body)); return reply({ choices: [{ message: { content: "{}" } }] }); };
  for (const router of ["https://api.anthropic.com/v1", "https://api.openai.com/v1", "https://api.otari.ai/api/v1"]) {
    const c = await visionClient({ loadByok: async () => ({ key: "k", router, model: "m" }), fetchImpl, engine: null });
    await c.send([{ role: "user", content: "hi" }]);
  }
  assert.deepEqual(bodies.map((b) => [b.temperature, b.max_tokens, b.max_completion_tokens]), [[undefined, 8000, undefined], [undefined, undefined, 8000], [0.2, 2000, undefined]]);
  const body = B.toClaude({ model: "claude-opus-5-6", messages: [{ role: "user", content: [{ type: "text", text: "Photo 1:" }, { type: "image_url", image_url: { url: "data:image/jpeg;base64,QUJD" } }] }] }, "low");
  assert.deepEqual(body.messages[0].content[1], { type: "image", source: { type: "base64", media_type: "image/jpeg", data: "QUJD" } });
  const whole = await B.translate(CLAUDE(), B.fromClaude(), true);
  assert.equal((await whole.json()).choices[0].message.content, "One moment.");
});

test("the model button: short names, the usual models first, and the ones used in this chat one press away", async () => {
  const { effortName, menuModels, shortName } = await import("../js/ai-switch.js");
  assert.deepEqual(["claude-opus-5-6", "alibaba/qwen3.8-flash", "openai/gpt-oss-120b:free", "models/gemini-3.8-flash", ""].map(shortName), ["Claude Opus 5.6", "qwen3.8-flash", "GPT-OSS 120B", "Gemini 3.8 Flash", ""]);
  assert.deepEqual(["", "xhigh", "low"].map(effortName), ["", "extra high", "low"]);
  const m = (id) => ({ id, name: id, efforts: [] });
  const live = ["a", "b", "c", "d", "e", "f"].map(m);
  const ids = ({ first, more }) => [first, more].map((l) => l.map((x) => x.id).join(""));
  assert.deepEqual(ids(menuModels(live, ["a", "b", "x", "c", "d", "e"].map(m), ["a"])), ["abcd", "ef"], "only what the key can use");
  assert.deepEqual(ids(menuModels(live, [m("a")], ["a", "f"])), ["af", "bcde"]);
  assert.deepEqual(ids(menuModels(live, [m("a")], ["", "z"])), ["az", "bcdef"], "the model in use shows even when the list leaves it out");
});
