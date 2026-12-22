// The no-key router at /fallback/v1 (agent-manifest.json llm_router.base_url): OpenAI-style
// chat completions answered by script-model.mjs. Runs in the Studio's Cloudflare worker
// (studio/_worker.js) and locally in scripts/dev-fallback.mjs. Reject credentials on
// both endpoints without echoing them or inspecting the visitor's chat for key-like text.

import { scriptedStep, asEventStream, MODEL } from "./script-model.mjs";

const MAX_BYTES = 400_000;
const keyField = /^(?:authorization|(?:x[-_]?(?:goog[-_]?)?)?api[-_]?key|key|access[-_]?token)$/i;
const refuseKey = () => text(400, "This no-key script takes no key. Your own key goes to your provider, not to this site.");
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
  if ([...request.headers.keys(), ...url.searchParams.keys()].some(k => keyField.test(k))) return refuseKey();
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
  if (Object.keys(body).some(k => keyField.test(k))) return refuseKey();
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
