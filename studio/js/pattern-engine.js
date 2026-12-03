// Client for the browser pattern engine (pattern-worker.js). Nothing loads with the page: the worker, Pyodide
// (about 6 MB on the wire, once) and the engine start only when a visitor who has entered measurements asks for
// an engine pattern, and only after they agree to the download.
//
//   const engine = createPatternEngine({ confirm, onProgress });
//   const r = await engine.draft({ pieces, index, measurements, format: 'svg' });
//   // r = {ok:true, label, pieces:[{index, kind, ok, method, gaps, failures, seams, files, ms}], ms}
//   //   | {ok:false, reason}
//
// confirm({bytes, megabytes, saveData, text}) -> Promise<boolean>; called once per page before the download.
// onProgress({stage: 'download'|'ready'|'drafting'|'done', loaded, total, fraction}).
// Declining returns {ok:false, reason: 'You chose not to download the pattern engine'}.
import { translateLook, REASONS, ENGINE_LABEL } from './pattern-translate.js';

export { REASONS, ENGINE_LABEL };
export const ENGINE_DOWNLOAD_BYTES = 6_000_000;
export const CONSENT_TEXT = 'The pattern engine is a one-time download of about 6 MB. It drafts your pattern inside this browser tab; your measurements are not sent anywhere. Download it now?';
export const FIRST_TIMEOUT_MS = 280_000; // download on a slow phone plus start-up (the agent tool waits 300 s)
export const LATER_TIMEOUT_MS = 60_000;
const FORMATS = { svg: ['.svg'], dxf: ['.dxf'], both: ['.svg', '.dxf'] };

function saveDataOn() {
  try { return !!(globalThis.navigator && navigator.connection && navigator.connection.saveData); } catch { return false; }
}

function defaultConfirm({ text }) {
  try { return Promise.resolve(typeof globalThis.confirm === 'function' ? !!globalThis.confirm(text) : false); } catch { return Promise.resolve(false); }
}

/** Picks the files a visitor asked for, plus the seam table, from one engine run. */
export function pickFiles(files, format = 'svg') {
  const ext = FORMATS[format] || FORMATS.svg;
  const out = {};
  for (const [name, text] of Object.entries(files || {})) {
    if (name.includes('/')) continue; // engine extras (clo3d/) are not part of the download
    if (ext.some((e) => name.endsWith(e)) || /^seams_.*\.md$/.test(name)) out[name] = text;
  }
  return out;
}

/** The engine report's failure lines ("!!") and its seam summary line. */
export function readReport(report) {
  const text = String(report || '');
  return {
    failures: (text.match(/^ *!!.*$/gm) || []).map((l) => l.trim()),
    seams: ((text.match(/Seams: lengths match[^\n]*/) || [''])[0]).trim(),
  };
}

export function createPatternEngine({
  workerURL = new URL('./pattern-worker.js', import.meta.url),
  WorkerImpl = globalThis.Worker,
  confirm = defaultConfirm,
  onProgress = () => {},
} = {}) {
  let worker = null;
  let consent = null; // null = not asked yet on this page
  let started = false; // the engine has answered at least once
  let seq = 0;
  const pending = new Map();

  const start = () => {
    if (worker) return worker;
    worker = new WorkerImpl(workerURL, { type: 'module', name: 'szugar-pattern-engine' });
    worker.onmessage = ({ data }) => {
      const p = data && pending.get(data.id);
      if (data && data.type === 'progress') {
        const total = data.total || ENGINE_DOWNLOAD_BYTES;
        try { onProgress({ stage: data.stage, loaded: data.loaded || 0, total, fraction: Math.min(1, (data.loaded || 0) / total) }); } catch { /* the page's callback */ }
        return;
      }
      if (!p) return;
      pending.delete(data.id);
      clearTimeout(p.timer);
      p.resolve(data);
    };
    worker.onerror = (e) => {
      const reason = `The pattern engine did not start: ${(e && e.message) || 'worker error'}`;
      for (const [id, p] of pending) { clearTimeout(p.timer); p.resolve({ id, ok: false, code: -1, reason }); }
      pending.clear();
      try { worker.terminate(); } catch { /* gone */ }
      worker = null;
    };
    return worker;
  };

  /** Runs one engine command in the worker. Resolves {ok, code, report, files, ms, reason?}; never rejects. */
  const run = (cmd, input, args = []) => new Promise((resolve) => {
    const id = ++seq;
    const w = start();
    const timeoutMs = started ? LATER_TIMEOUT_MS : FIRST_TIMEOUT_MS;
    const timer = setTimeout(() => {
      pending.delete(id);
      resolve({ id, ok: false, code: -1, reason: `The pattern engine did not answer within ${Math.round(timeoutMs / 1000)} s` });
    }, timeoutMs);
    pending.set(id, { resolve: (r) => { if (r.ok || r.code >= 0) started = true; resolve(r); }, timer });
    w.postMessage({ id, cmd, input, args });
  });

  /** Asks once per page before the download. Returns true when the engine may load. */
  const ensureConsent = async () => {
    if (worker || consent === true) return true;
    const saveData = saveDataOn();
    let yes = false;
    try { yes = !!(await confirm({ bytes: ENGINE_DOWNLOAD_BYTES, megabytes: 6, saveData, text: CONSENT_TEXT })); } catch { yes = false; }
    consent = yes ? true : null; // a "no" is asked again on the visitor's next request
    return yes;
  };

  /**
   * Drafts the look's pieces that the engine can draft. pieces: [{kind, cut}] (the look's pieces);
   * index: one piece only; measurements: the visitor's (required); format: svg|dxf|both;
   * check: also engine-check pieces the studio drafts fully.
   */
  const draft = async ({ pieces, index, measurements, fit = { mode: 'measure' }, format = 'svg', check = false } = {}) => {
    const t0 = Date.now();
    const { pieces: translated, needsEngine } = translateLook(pieces, { index, measurements, fit });
    const usable = translated.filter((p) => p.ok);
    if (!usable.length) return { ok: false, reason: (translated[0] && translated[0].reason) || REASONS.studioOnly };
    if (!needsEngine && !check) return { ok: false, reason: REASONS.studioOnly };
    if (!(await ensureConsent())) return { ok: false, reason: REASONS.declined };
    const out = [];
    for (const p of translated) {
      if (!p.ok) { out.push({ index: p.index, kind: p.kind, ok: false, reason: p.reason }); continue; }
      if (p.method !== 'engine-drafted' && !check) continue;
      const files = {};
      let ms = 0, failures = [], seams = '', reason = null, okAll = true;
      for (const job of p.jobs) {
        const r = await run(job.cmd, job.input);
        ms += r.ms || 0;
        const rep = readReport(r.report);
        failures = failures.concat(rep.failures);
        seams = seams || rep.seams;
        Object.assign(files, pickFiles(r.files, format));
        if (!r.ok) { okAll = false; reason = r.reason || 'The pattern engine could not draft this piece.'; break; }
      }
      out.push({ index: p.index, kind: p.kind, ok: okAll, method: p.method, engineFeatures: p.engineFeatures, gaps: p.gaps, failures, seams, files, ms, ...(reason ? { reason } : {}) });
    }
    try { onProgress({ stage: 'done', loaded: 1, total: 1, fraction: 1 }); } catch { /* the page's callback */ }
    const drafted = out.filter((p) => p.ok && p.method);
    if (!drafted.length) return { ok: false, reason: (out.find((p) => p.reason) || {}).reason || 'The pattern engine could not draft these pieces.', pieces: out };
    return { ok: true, label: ENGINE_LABEL, pieces: out, ms: Date.now() - t0 };
  };

  return {
    run,
    draft,
    get loaded() { return !!worker && started; },
    dispose() {
      for (const [id, p] of pending) { clearTimeout(p.timer); p.resolve({ id, ok: false, code: -1, reason: 'The pattern engine was closed' }); }
      pending.clear();
      if (worker) { try { worker.terminate(); } catch { /* gone */ } }
      worker = null; started = false;
    },
  };
}
