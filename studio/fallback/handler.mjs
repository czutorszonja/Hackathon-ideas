// The no-key router at /fallback/v1 (agent-manifest.json llm_router.base_url): OpenAI-style
// chat completions answered by script-model.mjs. Runs in the Studio's Cloudflare worker
// (studio/_worker.js) and locally in scripts/dev-fallback.mjs. It takes no key: a request
// with an Authorization header is refused, so a visitor's key can never be used here.

import { scriptedStep, asEventStream, MODEL } from "./script-model.mjs";

const MAX_BYTES = 400_000;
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
  const path = new URL(request.url).pathname.replace(/\/+$/, "");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (path.endsWith("/models") && request.method === "GET") {
    return new Response(JSON.stringify({ object: "list", data: [{ id: MODEL, object: "model", owned_by: "szugar" }] }), { headers: { ...CORS, "Content-Type": "application/json" } });
  }
  if (!path.endsWith("/chat/completions")) return text(404, "Not found.");
  if (request.method !== "POST") return text(405, "Use POST.");
  if (request.headers.get("Authorization")) return text(400, "This no-key script takes no key. Your own key goes to your provider, not to this site.");
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return text(413, "That request is too long for the no-key script. Add your own key in Your AI setups.");
  let body;
  try { body = JSON.parse(raw); } catch { return text(400, "The request was not JSON."); }
  const step = scriptedStep(body);
  return new Response(asEventStream(step), {
    headers: { ...CORS, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", "X-Nsdeploy-LLM-Route": "mock" },
  });
}
