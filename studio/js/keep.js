// Keeps the visitor's studio work in this browser tab, so following a link away and coming
// back (Back, or a reload) finds it as it was. Per-viewer convenience only: nothing leaves
// the browser, and every read and write may fail (private windows, blocked storage), in
// which case the studio simply starts fresh.
//
// - The page snapshot (measurements, fit, outfit, cloth, scan figures) goes in
//   sessionStorage: it lasts as long as the tab and is gone when the tab is closed.
// - A scan file the visitor chose to use is too big for that, so it goes in IndexedDB,
//   tagged with this tab's id; a scan left by a tab that has since closed is deleted on the
//   next visit.

const STATE_KEY = "szugar-studio-state";
const TAB_KEY = "szugar-studio-tab";
const DB_NAME = "szugar-studio";
const STORE = "scan";
const MAX_SCAN_BYTES = 60 * 1024 * 1024;

function session() {
  try { return window.sessionStorage; } catch { return null; }
}

/** This tab's id (made on first use). */
function tabId() {
  const s = session();
  if (!s) return null;
  try {
    let id = s.getItem(TAB_KEY);
    if (!id) { id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`; s.setItem(TAB_KEY, id); }
    return id;
  } catch { return null; }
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
  try { s.setItem(STATE_KEY, JSON.stringify(snapshot)); tabId(); return true; } catch { return false; }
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
    const tab = tabId();
    if (!tab) return false;
    await withStore("readwrite", (st) => st.put({ tab, name: String(scan.name || "scan"), bytes: scan.bytes, heightCm: scan.heightCm ?? null }, "current"));
    return true;
  } catch { return false; }
}

/** The scan file this tab kept, or null. A scan kept by another (closed) tab is deleted. */
export async function loadScan() {
  try {
    const rec = await withStore("readonly", (st) => st.get("current"));
    if (!rec) return null;
    if (rec.tab !== tabId()) { await forgetScan(); return null; }
    return rec.bytes instanceof ArrayBuffer ? rec : null;
  } catch { return null; }
}

export async function forgetScan() {
  try { await withStore("readwrite", (st) => st.delete("current")); } catch { /* nothing kept */ }
}

/** Forget everything this tab kept. */
export async function forgetAll() {
  const s = session();
  try { if (s) s.removeItem(STATE_KEY); } catch { /* nothing kept */ }
  await forgetScan();
}

/** On a visit in a new tab, delete a scan an earlier (closed) tab left behind. */
export async function tidyUp() {
  const s = session();
  let fresh = false;
  try { fresh = !!s && !s.getItem(TAB_KEY); } catch { /* storage blocked */ }
  if (fresh) await forgetScan();
}
