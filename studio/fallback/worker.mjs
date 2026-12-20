// The Studio's Cloudflare Pages worker (advanced mode). The deploy (.github/workflows/deploy.yml)
// bundles this file with handler.mjs and script-model.mjs into the hosted copy's _worker.js.
// studio/_routes.json sends only /fallback/* here; every other path is served as a static file,
// with _headers, and never reaches this code.
import { handleFallback } from "./handler.mjs";

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/fallback/v1/")) return handleFallback(request);
    return env.ASSETS.fetch(request);
  },
};
