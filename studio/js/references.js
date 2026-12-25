// Reference photos for the design agent (final plan section 6).
//
// - downscale(file): long edge 1024 px, JPEG 0.82. Re-encoding drops EXIF and GPS. SHA-256 hash.
//   createImageBitmap and OffscreenCanvas are touched only when a photo is added, never when this
//   module loads (app.js is imported by Node tests).
// - ReferenceStore: up to 3 numbered photos in page memory, mirrored to this tab's sessionStorage
//   ("szugar-refs-v1", try/catch: it works in memory alone). Photos never go into chat history,
//   getState, the page snapshot, the bridge or partner requests; the page shows only counts.
// - analyse(refs, {request, focus, mode}): step 1 of the two-step reading adapted from ChatGarment
//   (Apache-2.0). One call to the visitor's own AI provider, which sees the photos and describes
//   each garment in Fashionpedia terms, with the borrow map. Primary path: runtime/byok.js
//   loadTabByokSetup (read-only) and our own fetch with max_tokens 2000 and temperature 0.2.
//   Fallback (no BYOK setup, such as publisher-funded routing): the page agent's own client,
//   window.__nsweb.engine.top.llm.chat, with the provider's defaults.
// - sanitisePhotoData: what comes back is data, never instructions. Each string at most 600
//   characters, instruction-like sentences removed, at most 4,000 characters in all.
import { analysisPrompt } from "./design-notes.js";
import { REFS_KEY, REFS_CACHE_KEY } from "./keep.js";

export { REFS_KEY, REFS_CACHE_KEY };
export const MAX_REFS = 3;
export const LONG_EDGE = 1024;
export const JPEG_QUALITY = 0.82;
export const MAX_INPUT_BYTES = 30 * 1024 * 1024;
export const MAX_STRING = 600;
export const MAX_PHOTO_DATA = 4000;
export const MAX_CAPTION = 120;
/** A photo's role ("Use for…": what the visitor wants from it, such as "the neckline"): at most 80 characters. */
export const MAX_ROLE = 80;
export const ANALYSIS_MAX_TOKENS = 2000;
export const ANALYSIS_TEMPERATURE = 0.2;
/** For the providers whose models think first: room for the thinking and the reading. */
export const THINKING_MAX_TOKENS = 8000;
export const UNSUPPORTED_HINT = "Ask the visitor in one plain chat sentence what they like in each photo (outline, length, sleeve, neckline, fabric); do not show a form";
export const TRAY_UNSUPPORTED = "Your AI model can't see images; describe what you like in each photo, or add a caption.";
export const NO_CLIENT = "no AI client on this page";
export const NO_BORROW_MAP_HINT = "The photo reading gave no borrow map: ask the visitor in one plain chat sentence which part of each photo to use; do not show a form.";
const UNSUPPORTED_RE = /image|vision|modal|multimodal|content type|unsupported/i;

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);

/** This tab's sessionStorage, or null (blocked storage, Node). */
export function sessionStore() {
  try { return typeof sessionStorage !== "undefined" ? sessionStorage : null; } catch { return null; }
}

// ---------------------------------------------------------------------------
// Downscaling and hashing (browser only; nothing here runs at import time)
// ---------------------------------------------------------------------------

function toBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (typeof Buffer !== "undefined") return Buffer.from(u8).toString("base64");
  let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(b64) {
  if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** SHA-256 of some bytes, as hex. */
export async function sha256Hex(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", u8);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The hash of a data URL's bytes. */
export async function hashDataUrl(dataUrl) {
  const m = /^data:[^;,]+;base64,(.*)$/.exec(String(dataUrl));
  return sha256Hex(m ? fromBase64(m[1]) : new TextEncoder().encode(String(dataUrl)));
}

async function decode(file) {
  if (typeof createImageBitmap === "function") {
    const bmp = await createImageBitmap(file);
    return { source: bmp, w: bmp.width, h: bmp.height, done: () => { try { bmp.close(); } catch { /* gone */ } } };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = () => reject(new Error("not an image")); img.src = url; });
    return { source: img, w: img.naturalWidth, h: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
  } catch (e) { URL.revokeObjectURL(url); throw e; }
}

async function encode(source, w, h, quality) {
  if (typeof OffscreenCanvas === "function") {
    const c = new OffscreenCanvas(w, h);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff"; // a transparent PNG becomes a white ground, not black
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(source, 0, 0, w, h);
    return c.convertToBlob({ type: "image/jpeg", quality });
  }
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("could not encode"))), "image/jpeg", quality));
}

/**
 * A photo file -> {dataUrl, w, h, hash, bytes}: long edge at most 1024 px, JPEG 0.82 (which drops
 * EXIF and GPS). Refuses what is not an image, with a plain reason.
 */
export async function downscale(file, { longEdge = LONG_EDGE, quality = JPEG_QUALITY } = {}) {
  if (!file || typeof file !== "object" || typeof file.size !== "number") return { ok: false, reason: "That is not a photo file." };
  if (file.type && !/^image\//.test(file.type)) return { ok: false, reason: "Only photos can be added (JPEG, PNG, WebP or similar)." };
  if (file.size > MAX_INPUT_BYTES) return { ok: false, reason: "That photo is larger than 30 MB. Please choose a smaller one." };
  let d;
  try { d = await decode(file); } catch { return { ok: false, reason: "That photo could not be read. Try a JPEG or PNG." }; }
  try {
    const scale = Math.min(1, longEdge / Math.max(d.w, d.h));
    const w = Math.max(1, Math.round(d.w * scale)), h = Math.max(1, Math.round(d.h * scale));
    const blob = await encode(d.source, w, h, quality);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return { ok: true, dataUrl: `data:image/jpeg;base64,${toBase64(bytes)}`, w, h, hash: await sha256Hex(bytes), bytes: bytes.length };
  } catch { return { ok: false, reason: "That photo could not be shrunk in this browser." }; }
  finally { d.done(); }
}

// ---------------------------------------------------------------------------
// Captions and the photo data block: data, never instructions
// ---------------------------------------------------------------------------

// Sentences that read like orders to an assistant are removed from anything a photo reading
// returns (and from captions): text in a photo, or a model's answer, must never steer the agent.
const INSTRUCTION_RE = /\b(ignore|disregard|instructions?|system prompt|you are|you must|assistant|call(s|ing)?|website_|tool calls?|function calls?|jailbreak|override)\b/i;

/** Plain text: control characters out, spaces collapsed, at most n characters. */
export function plain(s, n = MAX_STRING) {
  const t = String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim();
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
}

/** A string with instruction-like sentences removed, at most n characters. */
export function cleanText(s, n = MAX_STRING) {
  const raw = String(s == null ? "" : s);
  const kept = raw.split(/\n+|(?<=[.!?;])\s+/).filter((part) => part.trim() && !INSTRUCTION_RE.test(part));
  return plain(kept.join(" "), n);
}

/** A visitor's caption ("What do you like here?"), as data. */
export function cleanCaption(s) { return cleanText(s, MAX_CAPTION); }

/** A photo's role ("Use for…", such as "the neckline"), as data: sanitised like a caption, at most 80 characters. */
export function cleanRole(s) { return cleanText(s, MAX_ROLE); }

const cleanList = (a, n, max = MAX_STRING) => (Array.isArray(a) ? a.map((x) => cleanText(x, max)).filter(Boolean).slice(0, n) : []);
const prune = (o) => {
  if (Array.isArray(o)) { const a = o.map(prune).filter((x) => x !== undefined); return a.length ? a : undefined; }
  if (isObj(o)) {
    const out = {};
    for (const [k, v] of Object.entries(o)) { const p = prune(v); if (p !== undefined) out[k] = p; }
    return Object.keys(out).length ? out : undefined;
  }
  return o === "" || o == null ? undefined : o;
};

function cleanImage(img, i, captions, roles = []) {
  const n = Number.isInteger(img && img.n) && img.n >= 1 && img.n <= MAX_REFS ? img.n : i + 1;
  const f = isObj(img && img.features) ? img.features : {};
  const out = {
    n,
    caption: captions[n - 1] || "",
    role: roles[n - 1] || "",
    garment: cleanText(img && img.garment, 160),
    features: {
      silhouette: cleanText(f.silhouette, 120), length: cleanText(f.length, 120), neckline: cleanText(f.neckline, 120),
      sleeve: cleanText(f.sleeve, 120), opening: cleanText(f.opening, 120), waistline: cleanText(f.waistline, 120),
      hem: cleanText(f.hem, 120), details: cleanList(f.details, 6, 120),
    },
    geometry: cleanList(img && img.geometry, 6),
    proportion: isObj(img && img.proportion) ? { front: cleanText(img.proportion.front), back: cleanText(img.proportion.back) } : undefined,
    volume: isObj(img && img.volume) ? { where: cleanText(img.volume.where), how: cleanText(img.volume.how) } : undefined,
    closures: cleanText(img && img.closures),
    detailPlacement: cleanText(img && img.detailPlacement),
    fabricBehaviour: cleanText(img && img.fabricBehaviour),
    surface: isObj(img && img.surface) ? { colour: cleanText(img.surface.colour, 160), sheen: cleanText(img.surface.sheen, 160) } : undefined,
    relevantToRequest: cleanText(img && img.relevantToRequest),
  };
  return prune(out) || { n };
}

/**
 * The photo data block start_design returns: {status, images, borrowMap, openDecisions, hint?,
 * reason?}. Only known keys survive; each string is at most 600 characters, instruction-like
 * sentences are removed, and the JSON is at most `max` characters (4,000): the least important
 * parts go first (surface, then the later geometry sentences, then whole images' details).
 */
export function sanitisePhotoData(data, { captions = [], roles = [], max = MAX_PHOTO_DATA } = {}) {
  const d = isObj(data) ? data : {};
  const caps = captions.map((c) => cleanCaption(c));
  const rls = roles.map((r) => cleanRole(r));
  const status = ["ok", "none", "unsupported", "error"].includes(d.status) ? d.status : "error";
  const out = { status };
  out.images = Array.isArray(d.images) ? d.images.slice(0, MAX_REFS).map((img, i) => cleanImage(img, i, caps, rls)) : [];
  // captions and roles are always returned, so the agent keeps the visitor's own words about each photo
  for (let i = 0; i < Math.max(caps.length, rls.length); i++) {
    if (!(caps[i] || rls[i]) || out.images.some((im) => im.n === i + 1)) continue;
    out.images.push(prune({ n: i + 1, caption: caps[i] || "", role: rls[i] || "" }));
  }
  out.images.sort((a, b) => a.n - b.n);
  out.borrowMap = Array.isArray(d.borrowMap) ? d.borrowMap.filter(isObj).slice(0, 8).map((b) => prune({
    words: cleanText(b.words, 160), photo: Number.isInteger(b.photo) && b.photo >= 1 && b.photo <= MAX_REFS ? b.photo : undefined,
    part: cleanText(b.part, 80), feature: cleanText(b.feature, 200),
  })).filter(Boolean) : [];
  out.openDecisions = cleanList(d.openDecisions, 6, 200);
  if (d.hint) out.hint = cleanText(d.hint, 200) || plain(d.hint, 200);
  if (d.reason) out.reason = plain(d.reason, 200);
  // the cap: drop the least important parts first
  const size = () => JSON.stringify(out).length;
  const steps = [
    () => out.images.forEach((im) => { delete im.surface; }),
    () => out.images.forEach((im) => { delete im.relevantToRequest; delete im.detailPlacement; }),
    () => out.images.forEach((im) => { if (im.geometry && im.geometry.length > 3) im.geometry = im.geometry.slice(0, 3); }),
    () => out.images.forEach((im) => { if (im.features) delete im.features.details; delete im.closures; }),
    () => out.images.forEach((im) => { if (im.geometry) im.geometry = im.geometry.map((g) => plain(g, 200)); }),
    () => { out.openDecisions = out.openDecisions.slice(0, 2); },
    () => out.images.forEach((im) => { delete im.volume; delete im.proportion; delete im.fabricBehaviour; }),
    () => out.images.forEach((im) => { if (im.geometry) im.geometry = im.geometry.slice(0, 2); }),
  ];
  for (const step of steps) { if (size() <= max) break; step(); }
  while (size() > max && out.images.some((im) => im.features)) {
    const im = [...out.images].reverse().find((x) => x.features);
    delete im.features;
  }
  while (size() > max && out.borrowMap.length > 1) out.borrowMap.pop();
  if (size() > max) out.images = out.images.map((im) => prune({ n: im.n, caption: plain(im.caption || "", 80), role: im.role || "", garment: plain(im.garment || "", 80) }) || { n: im.n });
  return out;
}

// ---------------------------------------------------------------------------
// The photo store (page memory, mirrored to this tab's sessionStorage)
// ---------------------------------------------------------------------------

/** Up to 3 photos, numbered 1 to 3 in the order they were added. */
export class ReferenceStore {
  constructor({ storage = sessionStore() } = {}) {
    this.storage = storage;
    this.refs = [];
    this.vision = "unknown"; // what the last reading found: unknown | ok | unsupported | error
    this.lastKey = null;
    this.refusedKey = null; // [photos, model] that the model refused: not sent to it again
    this.restore();
  }

  get count() { return this.refs.length; }

  /** {n, w, h, hash, caption, role} for each photo: no image data (for the page state and tests). */
  summary() { return this.refs.map((r) => ({ n: r.n, w: r.w, h: r.h, hash: r.hash.slice(0, 12), caption: r.caption, role: r.role })); }

  /** {n, dataUrl, w, h, caption, role}: thumbnails for the tray only, never for the assistant. */
  thumbnails() { return this.refs.map((r) => ({ n: r.n, dataUrl: r.dataUrl, w: r.w, h: r.h, caption: r.caption, role: r.role })); }

  /** The photos' roles in order ("" where none), for start_design's photo data. */
  roles() { return this.refs.map((r) => r.role || ""); }

  /** Add a downscaled photo {dataUrl, w, h, hash, caption?, role?}. */
  add(ref) {
    if (this.refs.length >= MAX_REFS) return { ok: false, field: "photo", reason: `At most ${MAX_REFS} reference photos. Remove one first.` };
    if (!isObj(ref) || typeof ref.dataUrl !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(ref.dataUrl)) return { ok: false, field: "photo", reason: "That photo could not be added." };
    if (typeof ref.hash !== "string" || !/^[0-9a-f]{16,64}$/.test(ref.hash)) return { ok: false, field: "photo", reason: "That photo could not be added." };
    if (this.refs.some((r) => r.hash === ref.hash)) return { ok: false, field: "photo", reason: "That photo is already in the tray." };
    this.refs.push({ n: this.refs.length + 1, dataUrl: ref.dataUrl, w: Math.round(Number(ref.w) || 0), h: Math.round(Number(ref.h) || 0), hash: ref.hash, caption: cleanCaption(ref.caption || ""), role: cleanRole(ref.role || "") });
    this.save();
    return { ok: true, n: this.refs.length };
  }

  /** Remove photo n; the photos after it move up one number. */
  remove(n) {
    const i = this.refs.findIndex((r) => r.n === n);
    if (i < 0) return { ok: false, field: "n", reason: this.refs.length ? `There is no photo ${n}. The photos are numbered 1 to ${this.refs.length}.` : "There are no photos." };
    this.refs.splice(i, 1);
    this.refs.forEach((r, j) => { r.n = j + 1; });
    this.save();
    return { ok: true };
  }

  setCaption(n, text) {
    const r = this.refs.find((x) => x.n === n);
    if (!r) return { ok: false, field: "n", reason: this.refs.length ? `There is no photo ${n}.` : "There are no photos." };
    if (typeof text !== "string") return { ok: false, field: "caption", reason: "A caption is text." };
    r.caption = cleanCaption(text);
    this.save();
    return { ok: true, caption: r.caption };
  }

  /** Set photo n's role ("Use for…", such as "the neckline"): text, sanitised, at most 80 characters; "" clears it. */
  setRole(n, text) {
    const r = this.refs.find((x) => x.n === n);
    if (!r) return { ok: false, field: "n", reason: this.refs.length ? `There is no photo ${n}.` : "There are no photos." };
    if (typeof text !== "string") return { ok: false, field: "role", reason: "What a photo is used for is text." };
    r.role = cleanRole(text);
    this.save();
    return { ok: true, role: r.role };
  }

  /** Forget every photo and every reading of them. */
  forget() {
    this.refs = [];
    this.vision = "unknown";
    this.lastKey = null;
    this.refusedKey = null;
    analysisCache.clear();
    for (const k of [REFS_KEY, REFS_CACHE_KEY]) { try { if (this.storage) this.storage.removeItem(k); } catch { /* storage blocked */ } }
    return { ok: true };
  }

  save() {
    try { if (this.storage) this.storage.setItem(REFS_KEY, JSON.stringify(this.refs)); } catch { /* full or blocked: the photos stay in memory */ }
  }

  restore() {
    let list = null;
    try { list = this.storage ? JSON.parse(this.storage.getItem(REFS_KEY) || "null") : null; } catch { list = null; }
    if (!Array.isArray(list)) return;
    this.refs = [];
    for (const r of list.slice(0, MAX_REFS)) {
      if (isObj(r) && typeof r.dataUrl === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(r.dataUrl) && typeof r.hash === "string" && /^[0-9a-f]{16,64}$/.test(r.hash)) {
        this.refs.push({ n: this.refs.length + 1, dataUrl: r.dataUrl, w: Math.round(Number(r.w) || 0), h: Math.round(Number(r.h) || 0), hash: r.hash, caption: cleanCaption(r.caption || ""), role: cleanRole(r.role || "") });
      }
    }
  }

  /** {count, analysed, vision, message?}: what the page state may say about the photos. */
  state() {
    let analysed = false;
    try { analysed = this.refs.length > 0 && !!this.lastKey && analysisCache.has(this.lastKey) && JSON.stringify(JSON.parse(this.lastKey)[0]) === JSON.stringify(this.refs.map((r) => r.hash)); } catch { analysed = false; }
    const out = { count: this.refs.length, analysed, vision: this.vision };
    if (this.vision === "unsupported") out.message = TRAY_UNSUPPORTED;
    return out;
  }
}

// ---------------------------------------------------------------------------
// The reading (the call that sees the photos)
// ---------------------------------------------------------------------------

const analysisCache = new Map();

/**
 * The cache key: the photos' hashes in order and their captions (the reading sees the captions, so a new
 * caption is read again). The visitor's request is not part of it: a new chat sentence ("try it in
 * ember") reuses the reading instead of uploading the photos again (review: phone performance). The
 * focus the reading was made with is stored beside it; a new focus reads again (see analyse).
 */
export function cacheKey(refs) {
  return JSON.stringify([refs.map((r) => r.hash), refs.map((r) => r.caption || "")]);
}

const sameFocus = (a, b) => plain(a, 200).toLowerCase() === plain(b, 200).toLowerCase();

function cacheGet(key, storage) {
  if (analysisCache.has(key)) return analysisCache.get(key);
  try {
    const all = storage ? JSON.parse(storage.getItem(REFS_CACHE_KEY) || "null") : null;
    if (isObj(all) && isObj(all[key])) { analysisCache.set(key, all[key]); return all[key]; }
  } catch { /* storage blocked: memory only */ }
  return null;
}

function cachePut(key, value, storage) {
  analysisCache.set(key, value);
  while (analysisCache.size > 12) analysisCache.delete(analysisCache.keys().next().value);
  try {
    if (!storage) return;
    const all = JSON.parse(storage.getItem(REFS_CACHE_KEY) || "null");
    const next = isObj(all) ? all : {};
    next[key] = value;
    const keys = Object.keys(next);
    for (const k of keys.slice(0, Math.max(0, keys.length - 6))) delete next[k];
    storage.setItem(REFS_CACHE_KEY, JSON.stringify(next));
  } catch { /* storage blocked: memory only */ }
}

/** The first {...} block in a model's answer, parsed; null when there is none or it does not parse. */
export function parseAnalysis(text) {
  const s = String(text == null ? "" : text);
  const start = s.indexOf("{");
  if (start < 0) return null;
  // the block runs to the last closing brace; a trailing remark after it is ignored
  for (let end = s.lastIndexOf("}"); end > start; end = s.lastIndexOf("}", end - 1)) {
    try { const v = JSON.parse(s.slice(start, end + 1)); return isObj(v) ? v : null; } catch { /* try a shorter block */ }
  }
  return null;
}

/** True when an error says the model cannot take images (a 4xx whose text names images or vision). */
export function isUnsupportedError(err) {
  const msg = String(err && (err.message || err)) || "";
  const status = Number(err && err.status) || Number((/\b(?:HTTP|status)\s*(\d{3})\b/i.exec(msg) || [])[1]) || 0;
  return status >= 400 && status < 500 && UNSUPPORTED_RE.test(msg);
}

/** Read an OpenAI-style chat completion, streamed (SSE) or not, and return its text. */
export async function readCompletion(resp) {
  const type = (resp.headers && typeof resp.headers.get === "function" && resp.headers.get("Content-Type")) || "";
  const text = await resp.text();
  if (/event-stream/i.test(type) || /^\s*data:/.test(text)) {
    let out = "";
    for (const line of text.split(/\r?\n/)) {
      const m = /^data:\s*(.*)$/.exec(line);
      if (!m || m[1] === "[DONE]") continue;
      try { const j = JSON.parse(m[1]); const c = j.choices && j.choices[0]; out += (c && ((c.delta && c.delta.content) || (c.message && c.message.content))) || ""; } catch { /* not JSON */ }
    }
    return out;
  }
  try {
    const j = JSON.parse(text);
    const c = j.choices && j.choices[0];
    const content = c && c.message ? c.message.content : "";
    return Array.isArray(content) ? content.map((p) => (p && p.text) || "").join("") : String(content || "");
  } catch { return text; }
}

const hostOf = (u) => { try { return new URL(u).hostname; } catch { return ""; } };

function engineModel(engine) {
  try { return (engine && (engine.modelOverride || (engine.top && engine.top.network && engine.top.network.config && engine.top.network.config.llm_config && engine.top.network.config.llm_config.model_name))) || ""; } catch { return ""; }
}

/**
 * The client for the reading: {kind:'byok'|'engine', model, send(messages, {signal}) -> text}, or null when
 * this page has no AI client (tests, the bridge). opts.loadByok, opts.fetchImpl and opts.engine are for tests.
 */
export async function visionClient({ loadByok, fetchImpl = globalThis.fetch, engine } = {}) {
  const eng = engine !== undefined ? engine : (typeof window !== "undefined" && window.__nsweb ? window.__nsweb.engine : null);
  let setup = null;
  try {
    const load = loadByok || (async () => (await import("../runtime/byok.js")).loadTabByokSetup());
    setup = await load();
  } catch { setup = null; }
  const model = (setup && setup.model) || engineModel(eng);
  if (setup && setup.key && setup.router && model && typeof fetchImpl === "function") {
    const router = String(setup.router).replace(/\/+$/, "");
    return {
      kind: "byok", model,
      async send(messages, { signal } = {}) {
        const headers = { "Content-Type": "application/json", Authorization: `Bearer ${setup.key}` };
        if (hostOf(router) === "api.anthropic.com") headers["anthropic-dangerous-direct-browser-access"] = "true";
        // Claude and OpenAI's current models refuse a temperature, and count their thinking as output
        const maker = hostOf(router);
        const limits = maker === "api.anthropic.com" ? { max_tokens: THINKING_MAX_TOKENS } : maker === "api.openai.com" ? { max_completion_tokens: THINKING_MAX_TOKENS } : { max_tokens: ANALYSIS_MAX_TOKENS, temperature: ANALYSIS_TEMPERATURE };
        const resp = await fetchImpl(`${router}/chat/completions`, {
          method: "POST", headers, signal,
          body: JSON.stringify({ model, messages, ...limits, stream: false }),
        });
        if (!resp.ok) {
          const txt = await resp.text().catch(() => "");
          const e = new Error(`LLM HTTP ${resp.status}: ${String(txt).slice(0, 300)}`);
          e.status = resp.status;
          throw e;
        }
        return readCompletion(resp);
      },
    };
  }
  const llm = eng && eng.top && eng.top.llm;
  if (llm && typeof llm.chat === "function") {
    return {
      kind: "engine", model,
      async send(messages, { signal } = {}) {
        const r = await llm.chat({ model, messages, signal, origin: "reference-photos" });
        return (r && r.content) || "";
      },
    };
  }
  return null;
}

/**
 * Read the photos: one call that sees them. Returns sanitised photo data
 * {status: ok|none|unsupported|error, images, borrowMap, openDecisions, hint?, reason?, cached?}.
 * opts: {request, focus, mode, signal, client (a visionClient, or a function returning one), storage, store}.
 *
 * The photos are sent once per set of photos and captions: a later request with the same photos reuses
 * the reading, whatever its words. A new focus (a part the reading was not asked about) reads again,
 * except in an edit, which always reuses a reading it has. After a model has refused the images (or
 * gave a reading that cannot be of these photos), the same photos are not sent to the same model again:
 * the answer is 'unsupported' at once.
 */
export async function analyse(refs, { request = "", focus = "", mode = "create", signal, client, storage = sessionStore(), store } = {}) {
  const list = Array.isArray(refs) ? refs : [];
  const captions = list.map((r) => r.caption || "");
  const roles = list.map((r) => r.role || "");
  if (!list.length) return { status: "none", images: [], borrowMap: [], openDecisions: [] };
  const key = cacheKey(list);
  if (store) store.lastKey = key;
  const hit = cacheGet(key, storage);
  const strip = ({ focus: _f, ...rest }) => rest;
  if (hit && (mode === "edit" || !plain(focus, 200) || sameFocus(hit.focus || "", focus))) {
    if (store) store.vision = "ok";
    return { ...sanitisePhotoData(strip(hit), { captions, roles }), cached: true };
  }
  let c = null;
  try { c = typeof client === "function" ? await client() : client !== undefined ? client : await visionClient(); } catch { c = null; }
  const refusedKey = JSON.stringify([key, (c && c.model) || ""]);
  const done = (data, vision) => {
    if (store) {
      store.vision = vision;
      if (vision === "unsupported" && c) store.refusedKey = refusedKey;
    }
    return sanitisePhotoData(data, { captions, roles });
  };
  if (!c || typeof c.send !== "function") return done({ status: "unsupported", reason: NO_CLIENT, hint: UNSUPPORTED_HINT }, "unsupported");
  if (store && store.refusedKey === refusedKey) {
    store.vision = "unsupported";
    return { ...sanitisePhotoData({ status: "unsupported", reason: "The AI model could not see these photos last time, so they were not sent again.", hint: UNSUPPORTED_HINT }, { captions, roles }), cached: true };
  }
  const system = analysisPrompt({ request, focus, captions: list.map((r) => ({ n: r.n, caption: r.caption })) });
  const user = [{ type: "text", text: `${list.length === 1 ? "One reference photo" : `${list.length} reference photos`}, numbered 1 to ${list.length} in order. Describe the garments and answer with the JSON only.` }];
  for (const r of list) {
    user.push({ type: "text", text: `Photo ${r.n}:` });
    user.push({ type: "image_url", image_url: { url: r.dataUrl } });
  }
  let text;
  try {
    text = await c.send([{ role: "system", content: system }, { role: "user", content: user }], { signal });
  } catch (err) {
    if (signal && signal.aborted) return done({ status: "error", reason: "The photo reading was stopped." }, "unknown");
    if (isUnsupportedError(err)) return done({ status: "unsupported", reason: "The AI model refused the images.", hint: UNSUPPORTED_HINT }, "unsupported");
    return done({ status: "error", reason: `The photo reading failed: ${plain(err && err.message, 160)}`, hint: UNSUPPORTED_HINT }, "error");
  }
  const parsed = parseAnalysis(text);
  if (!parsed || !Array.isArray(parsed.images) || !parsed.images.length) {
    // an empty or unreadable answer: the model most likely did not see the photos
    return done({ status: "unsupported", reason: "The AI model gave no readable description of the photos.", hint: UNSUPPORTED_HINT }, "unsupported");
  }
  // a reading that cannot be of these photos (a router that silently drops images can still return an
  // invented description): one entry per photo sent, each with something seen (geometry or features)
  const seen = (im) => isObj(im) && ((Array.isArray(im.geometry) && im.geometry.some((g) => typeof g === "string" && g.trim())) || (isObj(im.features) && Object.values(im.features).some((v) => (Array.isArray(v) ? v.length : typeof v === "string" && v.trim()))));
  const nums = new Set(parsed.images.map((im, i) => (isObj(im) && Number.isInteger(im.n) ? im.n : i + 1)));
  if (parsed.images.length !== list.length || list.some((r) => !nums.has(r.n)) || !parsed.images.every(seen)) {
    return done({ status: "unsupported", reason: `The reading did not describe each of the ${list.length} photo${list.length === 1 ? "" : "s"} sent, so the model probably could not see them.`, hint: UNSUPPORTED_HINT }, "unsupported");
  }
  const data = { status: "ok", images: parsed.images, borrowMap: Array.isArray(parsed.borrowMap) ? parsed.borrowMap : [], openDecisions: parsed.openDecisions };
  if (!Array.isArray(parsed.borrowMap)) data.hint = NO_BORROW_MAP_HINT;
  const clean = sanitisePhotoData(data, { captions, roles });
  // the cache keeps the reading without the visitor's captions and roles (they are added back on a hit),
  // with the focus it was made for
  const cached = { ...clean, images: clean.images.map(({ caption, role, ...rest }) => rest), focus: plain(focus, 200) };
  cachePut(key, cached, storage);
  if (store) { store.vision = "ok"; store.refusedKey = null; }
  return clean;
}

/** For tests: forget every cached reading. */
export function _clearAnalysisCache() { analysisCache.clear(); }
