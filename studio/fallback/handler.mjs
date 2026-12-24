// The no-key router at /fallback/v1 (agent-manifest.json llm_router.base_url): OpenAI-style
// chat completions answered by script-model.mjs. Runs in the Studio's Cloudflare worker
// (studio/_worker.js) and locally in scripts/dev-fallback.mjs. It takes no credential: a header,
// an address or a body field that carries one is refused with 400, and so is a chat with a
// key-like text in it (the page keeps such a message back; this is the second net). The answer
// never repeats the value.

import { holdsKey, typedKey } from "../js/key-shape.js";
import { scriptedStep, asEventStream, MODEL } from "./script-model.mjs";

const MAX_BYTES = 400_000;
// names that carry a credential, whatever stands before them: x-goog-api-key, Proxy-Authorization, X-Auth-Token
const keyName = (name) => /^(?:key|auth)$|(?:authorization|apikey|accesskey|secretkey|secret|password|token|credentials?)$/.test(String(name).toLowerCase().replace(/[-_]/g, ""));
// the page keeps the visitor's AI setups in this cookie; other cookies are not looked at
const keyCookie = (cookie) => /nsweb_byok|(?:^|;)\s*[\w-]*(?:api[-_]?key|access[-_]?token)=/i.test(cookie || "") || holdsKey(cookie || "");
const refuseKey = () => text(400, "This no-key script takes no key. Your own key goes to your provider, not to this site.");
const refuseChat = () => text(400, "This chat holds something that looks like a key or a password, so it was not answered. Choose New chat and leave it out. A key goes in Your AI setups.");

/** True when a field anywhere in the body is named like a credential. The tools' own definitions are left out. */
function namesKey(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 6) return false;
  if (Array.isArray(value)) return value.some((v) => namesKey(v, depth + 1));
  return Object.entries(value).some(([k, v]) => !(depth === 0 && /^(?:tools|functions)$/.test(k)) && (keyName(k) || namesKey(v, depth + 1)));
}

/** True when a message holds a key: the visitor's words are read more strictly than the rest. */
function saysKey(messages) {
  const texts = (c) => (typeof c === "string" ? [c] : Array.isArray(c) ? c.map((x) => String((x && x.text) || "")) : []);
  return (Array.isArray(messages) ? messages : []).some((m) => m && m.role !== "system" && (texts(m.content).some(m.role === "user" ? typedKey : holdsKey) || (m.tool_calls || []).some((t) => holdsKey((t && t.function && t.function.arguments) || ""))));
}
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
};

function text(status, message) {
  return new Response(message, { status, headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

/**
 * Answer one request to /fallback/v1/*.
 *
 * :param request: A Fetch API Request.
 * :return: A Response.
 */
export async function handleFallback(request) {
  const url = new URL(request.url);
  if ([...request.headers.keys(), ...url.searchParams.keys()].some(keyName) || [...url.searchParams.values()].some(holdsKey) || keyCookie(request.headers.get("cookie"))) return refuseKey();
  const path = url.pathname.replace(/\/+$/, "");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (path.endsWith("/models") && request.method === "GET") {
    return new Response(JSON.stringify({ object: "list", data: [{ id: MODEL, object: "model", owned_by: "szugar" }] }), { headers: { ...CORS, "Content-Type": "application/json" } });
  }
  if (!path.endsWith("/chat/completions")) return text(404, "Not found.");
  if (request.method !== "POST") return text(405, "Use POST.");
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return text(413, "That request is too long for the no-key script. Add your own key in Your AI setups.");
  let body;
  try { body = JSON.parse(raw); } catch { return text(400, "The request was not JSON."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return text(400, "Expected a chat request.");
  if (namesKey(body)) return refuseKey();
  if (saysKey(body.messages)) return refuseChat();
  let step;
  try { step = scriptedStep(body); } catch (err) {
    // a sentence no test foresaw: the visitor still gets an answer, and the log the reason
    console.error(err);
    step = { content: "Sorry, the small script stumbled over that. Try it in other words, such as “make the skirt navy”." };
  }
  return new Response(asEventStream(step), {
    headers: { ...CORS, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", "X-Nsdeploy-LLM-Route": "mock" },
  });
}
