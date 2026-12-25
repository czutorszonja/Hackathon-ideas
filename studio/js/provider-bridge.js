// Sends the effort a visitor chose (ai.html) to their own AI provider.
//
// The runtime talks to every provider in one way: OpenAI's Chat Completions, with no effort
// setting (runtime/llm.js, which this site does not change). Two providers need more than an
// extra field:
//   - Anthropic ignores reasoning_effort on that address, so with an effort chosen the same
//     request goes to Claude's own Messages API (output_config.effort).
//   - OpenAI's newer models take tools and effort together only on its Responses API.
// Everywhere else the level goes along as reasoning_effort (OpenRouter: reasoning.effort). If a
// provider refuses the level, the message goes once more without it and the page is told.
//
// installEffort() wraps the page's fetch. It touches one kind of request only: a chat request
// with this tab's own key, to this tab's own provider, while an effort is chosen (or for the
// OpenAI models that need the other address). Keys stay in the request they came in: from the
// browser to that provider. Every other request passes through untouched.
import { EFFORT_IDS, makerOf } from "./ai-models.js";

const TAB_ITEM = "szugar-ai-effort";
const SAVED_ITEM = "szugar-ai-efforts-v1";
/** Room for a reply and the thinking before it. */
export const MAX_OUT = 64000;
/** The page event for a level the provider would not take: detail {effort, model}. */
export const EFFORT_REFUSED = "szugar:effort-refused";

const store = (name) => { try { return globalThis[name] || null; } catch { return null; } };
const clean = (v) => (EFFORT_IDS.includes(v) ? v : "");

/** The effort saved with each setup: {setupId: level}. */
export function savedEfforts(local = store("localStorage")) {
  try {
    const v = JSON.parse((local && local.getItem(SAVED_ITEM)) || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, e]) => [k, clean(e)]).filter(([, e]) => e)) : {};
  } catch { return {}; }
}
export const effortOf = (id, local = store("localStorage")) => savedEfforts(local)[id] || "";
/** Keep a setup's effort ("" forgets it). */
export function saveEffort(id, effort, local = store("localStorage")) {
  if (!id || !local) return;
  const all = savedEfforts(local);
  if (clean(effort)) all[id] = clean(effort); else delete all[id];
  try { local.setItem(SAVED_ITEM, JSON.stringify(all)); } catch { /* storage is off: the model's own setting */ }
}
/** Use a level in this tab from now on. */
export function useEffort(effort, session = store("sessionStorage")) {
  try { if (session) session.setItem(TAB_ITEM, clean(effort)); } catch { /* storage is off */ }
}
/** The level this tab uses: the one applied here, else the selected setup's. */
export function activeEffort({ session = store("sessionStorage"), local = store("localStorage"), selectedId = "" } = {}) {
  try {
    const tab = session && session.getItem(TAB_ITEM);
    if (tab !== null && tab !== undefined) return clean(tab);
  } catch { /* storage is off */ }
  return effortOf(selectedId, local);
}

const text = (c) => (typeof c === "string" ? c : Array.isArray(c) ? c.map((p) => (p && (p.text || "")) || "").join("") : c == null ? "" : String(c));
const json = (s) => { try { const v = JSON.parse(s || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } };
const safeId = (id, n) => { const s = String(id || "").replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 64); return s || `call_${n}`; };

// ---------------------------------------------------------------------------
// Claude's Messages API
// ---------------------------------------------------------------------------

function claudeParts(content) {
  if (!Array.isArray(content)) { const t = text(content); return t.trim() ? [{ type: "text", text: t }] : []; }
  const out = [];
  for (const p of content) {
    if (p && p.type === "text" && String(p.text || "").trim()) out.push({ type: "text", text: p.text });
    const url = p && p.type === "image_url" && p.image_url && String(p.image_url.url || "");
    if (!url) continue;
    const data = /^data:(image\/[a-z+.-]+);base64,(.+)$/is.exec(url);
    out.push({ type: "image", source: data ? { type: "base64", media_type: data[1].toLowerCase(), data: data[2] } : { type: "url", url } });
  }
  return out;
}

/** A Chat Completions request as a Messages request with the chosen effort. */
export function toClaude(body, effort) {
  const system = [];
  const messages = [];
  const add = (role, content) => {
    if (!content.length) return;
    const last = messages[messages.length - 1];
    if (last && last.role === role) last.content.push(...content);
    else messages.push({ role, content });
  };
  let n = 0;
  for (const m of body.messages || []) {
    if (!m) continue;
    if (m.role === "system" || m.role === "developer") { const t = text(m.content); if (t.trim()) system.push(t); continue; }
    if (m.role === "tool") { add("user", [{ type: "tool_result", tool_use_id: safeId(m.tool_call_id, n), content: text(m.content) || "(empty)" }]); continue; }
    if (m.role === "assistant") {
      const parts = claudeParts(m.content);
      for (const c of m.tool_calls || []) parts.push({ type: "tool_use", id: safeId(c.id, ++n), name: c.function.name, input: json(c.function.arguments) });
      add("assistant", parts);
      continue;
    }
    add("user", claudeParts(m.content));
  }
  const out = { model: body.model, max_tokens: Math.max(Number(body.max_tokens) || 0, MAX_OUT), stream: true, messages };
  if (system.length) out.system = system.join("\n\n");
  const tools = (body.tools || []).filter((t) => t && t.function).map((t) => ({ name: t.function.name, description: t.function.description || "", input_schema: t.function.parameters || { type: "object", properties: {} } }));
  if (tools.length) { out.tools = tools; out.tool_choice = { type: "auto" }; }
  if (effort) out.output_config = { effort };
  // Claude 4.6 to 4.8 think only when asked; 4.5 has no adaptive thinking, and from 5 on it is always there
  if (/^claude-(opus|sonnet)-4-[678](-|$)/.test(body.model)) out.thinking = { type: "adaptive" };
  // the agents send the same instructions at every step: let Claude read them from its cache
  out.cache_control = { type: "ephemeral" };
  return out;
}

const STOP = { end_turn: "stop", stop_sequence: "stop", tool_use: "tool_calls", max_tokens: "length", model_context_window_exceeded: "length", refusal: "content_filter" };

/** Turns Claude's stream events into Chat Completions chunks. */
export function fromClaude() {
  let model = null;
  let call = -1;
  let said = false;
  const slots = new Map();
  const chunk = (delta, finish_reason = null, usage) => ({ object: "chat.completion.chunk", model, choices: [{ index: 0, delta, finish_reason }], ...(usage ? { usage } : {}) });
  let tokens = 0;
  return (ev) => {
    if (ev.type === "message_start") {
      model = ev.message.model;
      const u = ev.message.usage || {};
      tokens = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      return [chunk({ role: "assistant" })];
    }
    if (ev.type === "content_block_start" && ev.content_block.type === "tool_use") {
      call += 1;
      slots.set(ev.index, call);
      return [chunk({ tool_calls: [{ index: call, id: ev.content_block.id, type: "function", function: { name: ev.content_block.name, arguments: "" } }] })];
    }
    if (ev.type === "content_block_delta") {
      if (ev.delta.type === "text_delta" && ev.delta.text) { said = true; return [chunk({ content: ev.delta.text })]; }
      if (ev.delta.type === "input_json_delta" && ev.delta.partial_json && slots.has(ev.index)) return [chunk({ tool_calls: [{ index: slots.get(ev.index), function: { arguments: ev.delta.partial_json } }] })];
      return [];
    }
    if (ev.type === "message_delta") {
      const why = ev.delta && ev.delta.stop_reason;
      const out = [];
      if (why === "refusal" && !said) out.push(chunk({ content: "The AI provider declined this request. Try it in other words." }));
      const done = (ev.usage && ev.usage.output_tokens) || 0;
      out.push(chunk({}, STOP[why] || "stop", { prompt_tokens: tokens, completion_tokens: done, total_tokens: tokens + done }));
      return out;
    }
    if (ev.type === "error") throw new Error((ev.error && ev.error.message) || "The AI provider stopped answering.");
    return [];
  };
}

// ---------------------------------------------------------------------------
// OpenAI's Responses API
// ---------------------------------------------------------------------------

/** OpenAI models that take the agents' tools only on the Responses API, or only there with an effort. */
export function needsResponses(model, effort) {
  const v = /^(?:gpt-(\d+)(?:\.(\d+))?|(o\d))/.exec(String(model || ""));
  if (!v) return false;
  return Boolean(v[1] && Number(v[1]) >= 6) || Boolean(effort);
}

/** A Chat Completions request as a Responses request; nothing is stored at OpenAI. */
export function toResponses(body, effort) {
  const input = [];
  for (const m of body.messages || []) {
    if (!m) continue;
    if (m.role === "tool") { input.push({ type: "function_call_output", call_id: String(m.tool_call_id || ""), output: text(m.content) }); continue; }
    if (m.role === "assistant") {
      const t = text(m.content);
      if (t.trim()) input.push({ role: "assistant", content: t });
      for (const c of m.tool_calls || []) input.push({ type: "function_call", call_id: String(c.id || ""), name: c.function.name, arguments: c.function.arguments || "{}" });
      continue;
    }
    const role = m.role === "system" ? "developer" : m.role;
    const content = Array.isArray(m.content)
      ? m.content.map((p) => (p.type === "image_url" ? { type: "input_image", image_url: p.image_url.url } : { type: "input_text", text: p.text || "" }))
      : text(m.content);
    input.push({ role, content });
  }
  const out = { model: body.model, input, stream: true, store: false };
  const tools = (body.tools || []).filter((t) => t && t.function).map((t) => ({ type: "function", name: t.function.name, description: t.function.description || "", parameters: t.function.parameters || { type: "object", properties: {} }, strict: false }));
  if (tools.length) { out.tools = tools; out.tool_choice = "auto"; }
  if (effort) out.reasoning = { effort };
  return out;
}

/** Turns the Responses stream's events into Chat Completions chunks. */
export function fromResponses() {
  let model = null;
  let call = -1;
  const slots = new Map();
  const chunk = (delta, finish_reason = null, usage) => ({ object: "chat.completion.chunk", model, choices: [{ index: 0, delta, finish_reason }], ...(usage ? { usage } : {}) });
  return (ev) => {
    if (ev.response && ev.response.model) model = ev.response.model;
    if (ev.type === "response.output_text.delta") return [chunk({ content: ev.delta })];
    if (ev.type === "response.refusal.delta") return [chunk({ content: ev.delta })];
    if (ev.type === "response.output_item.added" && ev.item && ev.item.type === "function_call") {
      call += 1;
      slots.set(ev.output_index, call);
      return [chunk({ tool_calls: [{ index: call, id: ev.item.call_id, type: "function", function: { name: ev.item.name, arguments: "" } }] })];
    }
    if (ev.type === "response.function_call_arguments.delta" && slots.has(ev.output_index)) return [chunk({ tool_calls: [{ index: slots.get(ev.output_index), function: { arguments: ev.delta } }] })];
    if (ev.type === "response.completed" || ev.type === "response.incomplete") {
      const u = ev.response.usage || {};
      return [chunk({}, ev.type === "response.incomplete" ? "length" : call >= 0 ? "tool_calls" : "stop", { prompt_tokens: u.input_tokens || 0, completion_tokens: u.output_tokens || 0, total_tokens: u.total_tokens || 0 })];
    }
    if (ev.type === "response.failed" || ev.type === "error") {
      const e = (ev.response && ev.response.error) || ev.error || ev;
      throw new Error(e.message || "The AI provider stopped answering.");
    }
    return [];
  };
}

// ---------------------------------------------------------------------------
// Streams
// ---------------------------------------------------------------------------

/** A provider's event stream, read event by event through `turn`, as a Chat Completions stream. */
export function translate(resp, turn, whole = false) {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  let buf = "";
  const events = (s, last) => {
    buf += s;
    const out = [];
    const lines = buf.split(/\r?\n/);
    buf = last ? "" : lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const raw = line.slice(5).trim();
      if (!raw || raw === "[DONE]") continue;
      let ev;
      try { ev = JSON.parse(raw); } catch { continue; }
      out.push(...turn(ev));
    }
    return out;
  };
  const headers = { "Content-Type": "text/event-stream" };
  if (whole) {
    // a caller that asked for no stream gets one completion, put together here
    return resp.text().then((t) => {
      let content = "";
      let model = null;
      let finish = "stop";
      for (const c of events(t, true)) { model = c.model; content += c.choices[0].delta.content || ""; finish = c.choices[0].finish_reason || finish; }
      return new Response(JSON.stringify({ object: "chat.completion", model, choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: finish }] }), { status: 200, headers: { "Content-Type": "application/json" } });
    });
  }
  const reader = resp.body.getReader();
  const body = new ReadableStream({
    async pull(ctrl) {
      try {
        for (;;) {
          const { value, done } = await reader.read();
          const out = events(value ? dec.decode(value, { stream: !done }) : "", done);
          for (const c of out) ctrl.enqueue(enc.encode(`data: ${JSON.stringify(c)}\n\n`));
          if (done) { ctrl.enqueue(enc.encode("data: [DONE]\n\n")); ctrl.close(); return; }
          if (out.length) return;
        }
      } catch (err) {
        reader.cancel(err).catch(() => {});
        ctrl.error(err);
      }
    },
    cancel(why) { return reader.cancel(why).catch(() => {}); },
  });
  return Promise.resolve(new Response(body, { status: 200, headers }));
}

// ---------------------------------------------------------------------------
// The wrapped fetch
// ---------------------------------------------------------------------------

/** A refusal that is about the effort level, by the provider's own words. */
export const aboutEffort = (status, said) => status >= 400 && status < 500 && status !== 401 && status !== 403 && status !== 429 && /effort|reasoning|output_config|thinking/i.test(String(said || ""));

/**
 * The request this provider needs for a chat body and an effort:
 * {url, headers, body, turn} (turn null: the reply needs no translation).
 */
export function plan(maker, base, body, effort, key) {
  if (maker === "anthropic" && effort) {
    return { url: `${base}/messages`, headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: toClaude(body, effort), turn: fromClaude };
  }
  if (maker === "openai" && needsResponses(body.model, effort)) {
    return { url: `${base}/responses`, headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` }, body: toResponses(body, effort), turn: fromResponses };
  }
  if (!effort) return null;
  return { url: `${base}/chat/completions`, headers: null, body: maker === "openrouter" ? { ...body, reasoning: { effort } } : { ...body, reasoning_effort: effort }, turn: null };
}

/**
 * Wrap win.fetch (once).
 *
 * :param opts.setup: () -> {key, router} | null: this tab's own AI setup, read at each request.
 * :param opts.effort: () -> level | "": the effort in use, read at each request.
 * :return: a function that puts the page's fetch back.
 */
export function installEffort({ win = globalThis, setup, effort }) {
  const real = win.fetch;
  if (!real || real.szugarEffort) return () => {};
  const refused = new Set();
  const wrapped = async function fetch(input, init) {
    const pass = () => real.call(win, input, init);
    if (typeof input !== "string" || !init || init.method !== "POST" || typeof init.body !== "string" || !input.endsWith("/chat/completions")) return pass();
    let mine = null;
    try { mine = setup(); } catch { mine = null; }
    const base = input.slice(0, -"/chat/completions".length);
    const key = mine && mine.key;
    if (!key || key === "demo" || String(mine.router || "").replace(/\/+$/, "") !== base) return pass();
    const h = init.headers || {};
    if ((h.Authorization || h.authorization) !== `Bearer ${key}`) return pass();
    let body;
    try { body = JSON.parse(init.body); } catch { return pass(); }
    const maker = makerOf(base);
    const send = (level) => {
      const p = plan(maker, base, body, level, key);
      if (!p) return pass();
      return real.call(win, p.url, { ...init, headers: p.headers || h, body: JSON.stringify(p.body) }).then((resp) => (resp.ok && p.turn ? translate(resp, p.turn(), body.stream === false) : resp));
    };
    let level = "";
    try { level = clean(effort()); } catch { level = ""; }
    const mark = `${base}|${body.model}|${level}`;
    if (!level || refused.has(mark)) return send("");
    const resp = await send(level);
    if (resp.ok) return resp;
    const said = await resp.clone().text().catch(() => "");
    if (!aboutEffort(resp.status, said)) return resp;
    refused.add(mark);
    try { win.document.dispatchEvent(new win.CustomEvent(EFFORT_REFUSED, { detail: { effort: level, model: body.model } })); } catch { /* no page to tell */ }
    return send("");
  };
  wrapped.szugarEffort = true;
  win.fetch = wrapped;
  return () => { if (win.fetch === wrapped) win.fetch = real; };
}
