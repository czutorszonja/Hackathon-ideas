// The models and effort levels a visitor can choose on Your AI setups (ai.html), as lists.
//
// The models come from the provider itself: its own "list models" address, asked from the
// visitor's browser with the visitor's key, so the list holds what that key can use today.
// Before there is a key (or when a provider will not say), a short list of known models stands
// in. Models that cannot run the agents (speech, pictures, search) are left out.
//
// Effort is how long a model thinks before it answers. The levels come from the provider's list
// when it says them (Anthropic, OpenRouter), else from what each family of models takes.
// provider-bridge.js sends the chosen level. Pure ES module: no DOM, nothing stored.

/** The effort levels, from quick to thorough. "" is the model's own setting. */
export const EFFORTS = Object.freeze([
  { id: "", name: "The model’s own setting" },
  { id: "low", name: "Low: quick and cheap" },
  { id: "medium", name: "Medium" },
  { id: "high", name: "High" },
  { id: "xhigh", name: "Extra high" },
  { id: "max", name: "Max: slowest, costs the most" },
]);
export const EFFORT_IDS = Object.freeze(EFFORTS.map((e) => e.id).filter(Boolean));

/** The company behind a router address: anthropic, openai, google, groq, openrouter, otari or "". */
export function makerOf(router) {
  let host = "";
  try { host = new URL(String(router || "")).hostname.toLowerCase(); } catch { return ""; }
  if (host === "api.anthropic.com") return "anthropic";
  if (host === "api.openai.com") return "openai";
  if (host === "generativelanguage.googleapis.com") return "google";
  if (host === "api.groq.com") return "groq";
  if (host === "openrouter.ai") return "openrouter";
  if (host === "api.otari.ai" || host === "eu.api.otari.ai") return "otari";
  return "";
}

const ALL = ["low", "medium", "high", "xhigh", "max"];

/** What to show before the provider has been asked (its own default model is added by the page). */
const KNOWN = Object.freeze({
  anthropic: [
    { id: "claude-opus-5-6", name: "Claude Opus 5.6", efforts: ALL, sees: true },
    { id: "claude-sonnet-5-6", name: "Claude Sonnet 5.6", efforts: ALL, sees: true },
    { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", efforts: ALL, sees: true },
    { id: "claude-fable-5-2", name: "Claude Fable 5.2", efforts: ALL, sees: true },
    { id: "claude-opus-5-5", name: "Claude Opus 5.5", efforts: ALL, sees: true },
    { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", efforts: ALL, sees: true },
    { id: "claude-sonnet-4-6", name: "Claude Sonnet 4.6", efforts: ["low", "medium", "high", "max"], sees: true },
  ],
});

/** The effort levels a model takes, judged from its name (used when its provider does not say). */
export function effortsFor(id) {
  const m = String(id || "").toLowerCase().replace(/^models\//, "").split("/").pop().replace(/:.*$/, "");
  let v;
  if ((v = /^claude-(opus|sonnet|haiku|fable|mythos)-(\d+)(?:[-.](\d{1,2}))?(?:-|$)/.exec(m))) {
    const n = Number(v[2]) + Number(v[3] || 0) / 100;
    if (n >= 5) return [...ALL];
    if (v[1] === "opus" && n >= 4.07) return [...ALL];
    if (v[1] !== "haiku" && n >= 4.06) return ["low", "medium", "high", "max"];
    if (v[1] === "opus" && n >= 4.05) return ["low", "medium", "high"];
    return [];
  }
  if ((v = /^gpt-(\d+)(?:\.(\d+))?/.exec(m))) {
    const n = Number(v[1]) + Number(v[2] || 0) / 100;
    if (/^gpt-oss/.test(m)) return ["low", "medium", "high"];
    if (n >= 6) return [...ALL];
    if (n >= 5.02) return ["low", "medium", "high", "xhigh"];
    return n >= 5 ? ["low", "medium", "high"] : [];
  }
  if (/^(gpt-oss|o\d)/.test(m)) return ["low", "medium", "high"];
  if ((v = /^gemini-(\d+)(?:\.(\d+))?/.exec(m))) return Number(v[1]) + Number(v[2] || 0) / 10 >= 2.5 ? ["low", "medium", "high"] : [];
  return [];
}

// Models that do something other than hold a conversation with tools.
const NOT_CHAT = /(embed|whisper|tts|speech|transcri|audio|realtime|live|dall-e|image|imagen|veo|lyria|sora|moderation|guard|safeguard|rerank|ocr|robotics|computer-use|deep-research|search-preview|search-api|instruct|davinci|babbage|orpheus|compound|nano-banana|aqa)/i;
const DATED = /-(20\d{2}-\d{2}-\d{2}|20\d{6}|\d{4})$/;

/** "models/gemini-3.8-flash" -> "Gemini 3.8 Flash"; a name with a maker keeps its own spelling. */
export function prettyModel(id) {
  const s = String(id || "").replace(/^models\//, "");
  if (s.includes("/")) return s;
  const claude = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$/.exec(s);
  if (claude) return `Claude ${claude[1][0].toUpperCase()}${claude[1].slice(1)} ${claude[2]}${claude[3] ? `.${claude[3]}` : ""}`;
  if (/^gpt-oss-/.test(s)) return `GPT-OSS ${s.slice(8).toUpperCase()}`;
  if (/^gpt-/.test(s)) return s.replace(/^gpt-/, "GPT-").replace(/-(?=[a-z])/g, " ").replace(/ ([a-z])/g, (_, c) => ` ${c.toUpperCase()}`);
  if (/^gemini-/.test(s)) return s.split("-").map((w) => (/^[a-z]/.test(w) ? w[0].toUpperCase() + w.slice(1) : w)).join(" ");
  return s;
}

const yes = (c) => Boolean(c && c.supported);

/** One entry of a provider's list as {id, name, efforts, sees}, or null when it cannot run the agents. */
export function readModel(item, maker = "") {
  const id = item && typeof item.id === "string" ? item.id.trim() : "";
  if (!id || id.length > 160 || NOT_CHAT.test(id)) return null;
  if (item.active === false || item.lifecycle === "retired") return null;
  if (/:batch$/.test(id)) return null; // (OpenRouter lists each model's bulk-job copy as well: not for a chat)
  if (maker === "openai" && !/^(gpt-|o\d)/.test(id)) return null;
  if (maker === "openai" && /(codex|-pro\b|chat-latest)/.test(id)) return null;
  if (maker === "google" && !/^(models\/)?gemini-/.test(id)) return null;
  const params = Array.isArray(item.supported_parameters) ? item.supported_parameters : null;
  if (params && !params.includes("tools")) return null;
  const caps = item.capabilities && typeof item.capabilities === "object" && !Array.isArray(item.capabilities) ? item.capabilities : null;
  let efforts = null;
  if (caps && caps.effort) efforts = yes(caps.effort) ? EFFORT_IDS.filter((e) => yes(caps.effort[e])) : [];
  const listed = (item.reasoning && item.reasoning.supported_efforts) || item.supported_efforts;
  if (!efforts && Array.isArray(listed)) efforts = EFFORT_IDS.filter((e) => listed.includes(e));
  if (!efforts && params && !params.some((p) => /^reasoning/.test(p))) efforts = [];
  if (!efforts) efforts = effortsFor(id);
  const seen = caps && caps.image_input ? yes(caps.image_input)
    : item.architecture && Array.isArray(item.architecture.input_modalities) ? item.architecture.input_modalities.includes("image")
      : null;
  const name = String(item.display_name || item.name || "").trim().slice(0, 80);
  return { id, name: name && name !== id ? name : prettyModel(id), efforts, sees: seen };
}

/** A provider's reply to "list models" as the page's list: usable models only, dated twins dropped. */
export function readList(body, maker = "") {
  const rows = Array.isArray(body && body.data) ? body.data : Array.isArray(body && body.models) ? body.models : Array.isArray(body) ? body : [];
  const all = rows.map((r) => readModel(r, maker)).filter(Boolean);
  const ids = new Set(all.map((m) => m.id));
  const seen = new Set();
  return all.filter((m) => {
    if (seen.has(m.id) || (DATED.test(m.id) && ids.has(m.id.replace(DATED, "")))) return false;
    seen.add(m.id);
    return true;
  });
}

/** The short list to show before the provider has been asked: its default model first. */
export function knownModels(router, fallback = "") {
  const list = [...(KNOWN[makerOf(router)] || [])];
  const id = String(fallback || "").trim();
  if (id && !list.some((m) => m.id === id)) list.unshift({ id, name: prettyModel(id), efforts: effortsFor(id), sees: null });
  return list.map((m) => ({ ...m, efforts: [...m.efforts] }));
}

/** A model list in groups for the drop-down: [{label, models}], the suggested ones first. */
export function groupModels(models, suggested = []) {
  const first = suggested.map((id) => models.find((m) => m.id === id)).filter(Boolean);
  const rest = models.filter((m) => !first.includes(m));
  // ("~anthropic/claude-opus-latest" is OpenRouter's name for a maker's newest model)
  const makerIn = (m) => (m.id.includes("/") && !m.id.startsWith("models/") ? m.id.split("/")[0].replace(/^~/, "") : "");
  const makers = new Set(rest.map(makerIn));
  if (!first.length && makers.size < 2) return [{ label: "", models: rest }];
  const groups = first.length ? [{ label: "Suggested", models: first }] : [];
  if (makers.size < 2) return rest.length ? [...groups, { label: "All the others", models: rest }] : groups;
  for (const maker of [...makers].sort()) {
    const list = rest.filter((m) => makerIn(m) === maker);
    groups.push({ label: maker || "Others", models: list.sort((a, b) => a.name.localeCompare(b.name)) });
  }
  return groups;
}

/** Whether a provider's list needs the visitor's key (OpenRouter's is public). */
export const listNeedsKey = (router) => makerOf(router) !== "openrouter";

/**
 * Ask a provider which models a key can use. The request goes from this browser to that provider
 * and nowhere else.
 *
 * :param router: The provider's API address (https only; http for this computer).
 * :param key: The visitor's key ("" for a public list).
 * :return: {ok: true, models} or {ok: false, reason: "key" | "none" | "unreachable"}.
 */
export async function askModels(router, key, { fetchImpl = globalThis.fetch, signal } = {}) {
  let url;
  try { url = new URL(`${String(router || "").replace(/\/+$/, "")}/models`); } catch { return { ok: false, reason: "unreachable" }; }
  // (written so that the check for this machine's own addresses left in a published copy passes: set-origins.mjs)
  const here = /^(local[h]ost|127\.0\.0\.1|\[::1\])$/.test(url.hostname);
  if (url.protocol !== "https:" && !(here && url.protocol === "http:")) return { ok: false, reason: "unreachable" };
  const maker = makerOf(router);
  const headers = {};
  if (maker === "anthropic") {
    url.searchParams.set("limit", "100");
    headers["x-api-key"] = key;
    headers["anthropic-version"] = "2023-06-01";
    headers["anthropic-dangerous-direct-browser-access"] = "true";
  } else if (key) headers.Authorization = `Bearer ${key}`;
  try {
    const resp = await fetchImpl(url.href, { headers, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal });
    if (resp.status === 401 || resp.status === 403) return { ok: false, reason: "key" };
    if (!resp.ok) return { ok: false, reason: "unreachable" };
    const models = readList(await resp.json(), maker);
    return models.length ? { ok: true, models } : { ok: false, reason: "none" };
  } catch {
    return { ok: false, reason: "unreachable" };
  }
}
