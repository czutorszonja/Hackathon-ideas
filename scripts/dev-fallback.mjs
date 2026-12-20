// Local stand-in for the Studio's Cloudflare worker (studio/_worker.js): serves the no-key
// script at /fallback/v1 (studio/fallback/handler.mjs) and passes every other request to the
// Studio's static server. Usage: node scripts/dev-fallback.mjs [port=8082] [static=http://127.0.0.1:8080]
import { createServer } from "node:http";
import { handleFallback } from "../studio/fallback/handler.mjs";

const port = Number(process.argv[2] || 8082);
const upstream = process.argv[3] || "http://127.0.0.1:8080";
const LOG = process.env.FALLBACK_LOG || "";

createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  let out;
  if (url.pathname.startsWith("/fallback/v1/")) {
    if (LOG && body) (await import("node:fs")).appendFileSync(LOG, body.toString() + "\n");
    out = await handleFallback(new Request(url, { method: req.method, headers: req.headers, body: req.method === "GET" || req.method === "HEAD" ? undefined : body }));
  } else {
    const headers = { ...req.headers };
    delete headers.host;
    out = await fetch(upstream + req.url, { method: req.method, headers, body: req.method === "GET" || req.method === "HEAD" ? undefined : body, redirect: "manual" });
  }
  const h = {};
  out.headers.forEach((v, k) => { if (k !== "content-encoding" && k !== "content-length" && k !== "transfer-encoding") h[k] = v; });
  res.writeHead(out.status, h);
  res.end(Buffer.from(await out.arrayBuffer()));
}).listen(port, "127.0.0.1", () => console.log(`Studio with its no-key script on http://127.0.0.1:${port}/`));
