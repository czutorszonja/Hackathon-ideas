// Keeps the visitor's studio work in this browser tab, so following a link away and coming
// back (Back, or a reload) finds it as it was. Per-viewer convenience only: nothing leaves
// the browser, and every read and write may fail (private windows, blocked storage), in
// which case the studio simply starts fresh.
//
// - The page snapshot (measurements, fit, outfit, cloth, scan figures) goes in
//   sessionStorage: it lasts as long as the tab and is gone when the tab is closed.
// - A scan file the visitor chose to use is too big for that, so it goes in IndexedDB,
//   one record per tab. It stays on the device until the visitor presses "Forget my scan"
//   or "Start again", or until the studio next opens after that tab has closed (the page
//   says so). A tab holds a Web Lock for as long as it is open, so opening the studio in a
//   second tab never deletes the scan of a tab that is still open.
// - The snapshot also holds the designed looks (at most 8), the last options set, the
//   design intent and the selection: text and numbers only, never a photo.
// - And how the look is worn (assembly.js): each piece's uid and which face is out, the pieces
//   under Can attach (`available`), the assembly undo stack and whether the prepared example
//   is on. Saved looks (listed in History) are kept apart, by assembly.js, in localStorage.
// - Reference photos are kept apart from the snapshot, by references.js, under REFS_KEY
//   (and their readings under REFS_CACHE_KEY), in this tab's sessionStorage. They never
//   enter the snapshot; Start again forgets them with everything else.

const STATE_KEY = "szugar-studio-state";
const TAB_KEY = "szugar-studio-tab";
const DB_NAME = "szugar-studio";
const STORE = "scan";
const LOCK_PREFIX = "szugar-studio-tab-";
const MAX_SCAN_BYTES = 60 * 1024 * 1024;
export const REFS_KEY = "szugar-refs-v1";
export const REFS_CACHE_KEY = "szugar-refs-analysis-v1";
// What a snapshot may hold of the design work; anything else is dropped before saving.
const DESIGN_KEYS = ["looks", "lookId", "optionsSet", "designIntent", "selection"];
// What it holds of how the look is worn (assembly.js).
const ASSEMBLY_KEYS = ["available", "assemblyUndo", "assemblyRedo", "stepPieces", "sample"];

function session() {
  try { return window.sessionStorage; } catch { return null; }
}

function locks() {
  try { return typeof navigator !== "undefined" && navigator.locks && typeof navigator.locks.request === "function" ? navigator.locks : null; } catch { return null; }
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** This tab's id (made on first use). */
function tabId() {
  const s = session();
  if (!s) return null;
  try {
    let id = s.getItem(TAB_KEY);
    if (!id) { id = newId(); s.setItem(TAB_KEY, id); }
    return id;
  } catch { return null; }
}

let held = null;
/**
 * Hold this tab's lock while the page is open (the browser lets it go when the tab closes
 * or leaves the page). A duplicated tab copies the session, id included: when another open
 * tab already holds that id's lock, this tab takes a new id.
 */
function holdTab() {
  if (held) return held;
  const L = locks();
  const s = session();
  if (!L || !s) return (held = Promise.resolve(false));
  held = (async () => {
    for (let attempt = 0; attempt < 2; attempt++) {
      const id = tabId();
      if (!id) return false;
      const got = await new Promise((resolve) => {
        L.request(LOCK_PREFIX + id, { ifAvailable: true }, (lock) => {
          resolve(!!lock);
          return lock ? new Promise(() => {}) : undefined; // keep it until the page goes
        }).catch(() => resolve(false));
      });
      if (got) return true;
      try { s.setItem(TAB_KEY, newId()); } catch { return false; }
    }
    return false;
  })();
  return held;
}

export function loadState() {
  const s = session();
  if (!s) return null;
  try {
    const raw = s.getItem(STATE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function saveState(snapshot) {
  const s = session();
  if (!s) return false;
  try { s.setItem(STATE_KEY, JSON.stringify(withoutImages(snapshot))); tabId(); return true; } catch { return false; }
}

/**
 * A snapshot with no image data: any string that holds a data: URL is dropped, so a photo can
 * never reach this tab's saved state by mistake (photos have their own key, REFS_KEY).
 */
export function withoutImages(snapshot) {
  const walk = (v) => {
    if (typeof v === "string") return /data:[a-z]+\/[\w.+-]+;base64,/i.test(v) ? undefined : v;
    if (Array.isArray(v)) return v.map(walk).filter((x) => x !== undefined);
    if (v && typeof v === "object") {
      const out = {};
      for (const [k, x] of Object.entries(v)) { const w = walk(x); if (w !== undefined) out[k] = w; }
      return out;
    }
    return v;
  };
  return walk(snapshot);
}

/** The design part of a snapshot (looks, options set, intent, selection), for tests and the view. */
export function designPart(snapshot) {
  const out = {};
  for (const k of DESIGN_KEYS) if (snapshot && snapshot[k] !== undefined) out[k] = snapshot[k];
  return withoutImages(out);
}

/**
 * How the look is worn, from a snapshot: each piece's {uid, kind, faceOut, reversible}, the pieces
 * under Can attach, the undo stack and the prepared example. For tests and the view.
 */
export function assemblyPart(snapshot) {
  const out = {};
  for (const k of ASSEMBLY_KEYS) if (snapshot && snapshot[k] !== undefined) out[k] = snapshot[k];
  out.pieces = Array.isArray(snapshot && snapshot.modules)
    ? snapshot.modules.map((m) => ({ uid: m.uid, kind: m.kind, faceOut: m.faceOut || "side1", reversible: m.reversible !== false }))
    : [];
  return withoutImages(out);
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("no IndexedDB")); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const out = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(out && "result" in out ? out.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

/** Keep the scan file in use for this tab: {name, bytes (ArrayBuffer), heightCm}. */
export async function saveScan(scan) {
  try {
    if (!scan || !(scan.bytes instanceof ArrayBuffer) || scan.bytes.byteLength > MAX_SCAN_BYTES) return false;
    await holdTab();
    const tab = tabId();
    if (!tab) return false;
    await withStore("readwrite", (st) => st.put({ tab, name: String(scan.name || "scan"), bytes: scan.bytes, heightCm: scan.heightCm ?? null }, `tab:${tab}`));
    return true;
  } catch { return false; }
}

/** The scan file this tab kept, or null. */
export async function loadScan() {
  try {
    await holdTab();
    const tab = tabId();
    if (!tab) return null;
    const rec = await withStore("readonly", (st) => st.get(`tab:${tab}`));
    return rec && rec.bytes instanceof ArrayBuffer ? rec : null;
  } catch { return null; }
}

/** Delete this tab's scan file. */
export async function forgetScan() {
  const tab = tabId();
  try { if (tab) await withStore("readwrite", (st) => st.delete(`tab:${tab}`)); } catch { /* nothing kept */ }
}

/** Forget everything this tab kept. */
export async function forgetAll() {
  const s = session();
  for (const k of [STATE_KEY, REFS_KEY, REFS_CACHE_KEY]) { try { if (s) s.removeItem(k); } catch { /* nothing kept */ } }
  await forgetScan();
}

/**
 * Delete scan files left by tabs that have closed: every record whose tab holds no lock now
 * (this tab's own record is kept, for Back and reload). Without Web Locks a tab can't tell
 * an open tab from a closed one, so only a fresh tab deletes the others' records.
 */
export async function tidyUp() {
  try {
    const s = session();
    let fresh = false;
    try { fresh = !!s && !s.getItem(TAB_KEY); } catch { /* storage blocked */ }
    await holdTab();
    const mine = tabId();
    const L = locks();
    let open = null;
    if (!L || typeof L.query !== "function") { if (!fresh) return; } else {
      const q = await L.query();
      open = new Set((q.held || []).map((l) => l.name).filter((n) => n && n.startsWith(LOCK_PREFIX)).map((n) => n.slice(LOCK_PREFIX.length)));
    }
    const keys = await withStore("readonly", (st) => st.getAllKeys());
    const stale = (keys || []).filter((k) => {
      const tab = String(k).startsWith("tab:") ? String(k).slice(4) : null; // older pages kept one record, "current"
      if (tab === mine) return false;
      return !open || !tab || !open.has(tab);
    });
    if (stale.length) await withStore("readwrite", (st) => { for (const k of stale) st.delete(k); });
  } catch { /* storage blocked: nothing kept */ }
}
