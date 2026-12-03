// Module Web Worker: the pattern-making engine (Pattern Making Skill, A. Delmas, MIT; pure-stdlib Python,
// unmodified) under self-hosted Pyodide 0.27.7 (MPL-2.0; CPython stdlib, PSF licence).
// Started only on demand, when a visitor with measurements asks for an engine pattern (pattern-engine.js).
//
// Isolation:
//  - `jsglobals: Object.create(null)`: `import js` would see an empty object; then the `js` and `pyodide_js`
//    modules are unregistered and dropped from sys.modules, so Python cannot reach this worker's globals,
//    fetch or the Pyodide API.
//  - The engine's files are unpacked into Pyodide's in-memory file system; nothing is mounted.
//  - The worker is served with `connect-src 'self'` (studio/_headers), so even the worker itself can only
//    fetch from this site.
//  - An AssertionError (or any other exception) in the engine is caught: exit code 99 and {ok:false, reason}.
//
// Messages in:  {id, cmd: 'garment'|'piece'|'block'|'template', input, args}
// Messages out: {id, type:'progress', stage, loaded, total}  and
//               {id, type:'result', ok, code, report, files: {name: text}, ms, bootMs, reason?}
import { loadPyodide } from '../vendor/pyodide-0.27.7/pyodide.mjs';

export const PYODIDE_VERSION = '0.27.7';
export const PYODIDE_URL = new URL('../vendor/pyodide-0.27.7/', import.meta.url);
export const ENGINE_ZIP_URL = new URL('../vendor/pattern-making/pattern-engine-3d40085.zip', import.meta.url);
// Uncompressed sizes of what is downloaded, for the progress bar (about 6 MB on the wire with brotli or gzip:
// 5.4 MB brotli, 5.8 MB gzip, measured on the vendored files). pyodide.asm.js is loaded as a script, not
// fetched, so it is counted when the engine has started.
export const DOWNLOAD_PARTS = Object.freeze({ 'pyodide.asm.wasm': 10105545, 'pyodide.asm.js': 1255688, 'python_stdlib.zip': 2360737, 'pyodide-lock.json': 112205, 'pattern-engine-3d40085.zip': 153793 });

// Runs the CLI as `python pattern.py <argv>` would, capturing its printed report.
const CLI_PY = `
import sys, io, runpy, contextlib
for _m in ("js", "pyodide_js"):
    sys.modules.pop(_m, None)
sys.path.insert(0, "/engine/scripts")
def cli(*argv):
    buf = io.StringIO()
    code = 0
    sys.argv = ["pattern.py", *argv]
    with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf):
        try:
            runpy.run_path("/engine/scripts/pattern.py", run_name="__main__")
        except SystemExit as e:
            code = e.code if isinstance(e.code, int) else (0 if e.code is None else 1)
        except AssertionError:
            import traceback
            traceback.print_exc()
            code = 99
        except Exception:
            import traceback
            traceback.print_exc()
            code = 99
    return code, buf.getvalue()
`;

/** Reads every file under `dir` in Pyodide's file system as text. */
function readTree(py, dir) {
  const files = {};
  const rd = (d) => {
    for (const e of py.FS.readdir(d)) {
      if (e === '.' || e === '..') continue;
      const p = `${d}/${e}`;
      if (py.FS.isDir(py.FS.stat(p).mode)) rd(p);
      else files[p.slice(dir.length + 1)] = py.FS.readFile(p, { encoding: 'utf8' });
    }
  };
  try { rd(dir); } catch { /* nothing written */ }
  return files;
}

/** A plain reason from an engine report that failed. */
export function failureReason(code, report) {
  const lines = String(report || '').trim().split('\n').map((l) => l.trim()).filter(Boolean);
  const bad = lines.filter((l) => /^!!/.test(l));
  const last = lines.at(-1) || '';
  if (code === 99) return `The pattern engine could not draft this piece (${last.slice(0, 200) || 'internal check failed'}).`;
  if (bad.length) return `The pattern engine's checks failed: ${bad.slice(0, 3).join(' ').slice(0, 300)}`;
  return `The pattern engine stopped with code ${code}: ${last.slice(0, 200)}`;
}

/**
 * Starts Pyodide with the engine. Shared by this worker and scripts/engine-check.mjs (Node).
 * zip: ArrayBuffer or Uint8Array of pattern-engine-3d40085.zip; indexURL: the Pyodide folder.
 */
export async function bootEngine({ zip, indexURL = PYODIDE_URL.href, load = loadPyodide } = {}) {
  const t0 = performance.now();
  const py = await load({ indexURL, jsglobals: Object.create(null), stdout: () => {}, stderr: () => {} });
  for (const name of ['js', 'pyodide_js']) { try { py.unregisterJsModule(name); } catch { /* not registered */ } }
  const bytes = zip instanceof ArrayBuffer ? new Uint8Array(zip) : new Uint8Array(zip.buffer, zip.byteOffset, zip.byteLength); // a plain view (Pyodide refuses Node Buffers)
  py.unpackArchive(bytes, 'zip', { extractDir: '/engine' });
  py.FS.mkdirTree('/work');
  py.runPython(CLI_PY);
  const cli = py.globals.get('cli');
  let n = 0;
  return {
    py,
    bootMs: Math.round(performance.now() - t0),
    /** Runs one command. input: a JSON-able object written to a file and passed as the first argument. */
    run(cmd, input, args = []) {
      const job = `/work/j${++n}.json`, out = `/out/j${n}`;
      const argv = [String(cmd)];
      if (input !== undefined && input !== null) { py.FS.writeFile(job, JSON.stringify(input, null, 1)); argv.push(job); }
      argv.push(...args.map(String), '--out', out);
      const t = performance.now();
      const res = cli(...argv);
      const [code, report] = res.toJs();
      res.destroy();
      const ms = Math.round(performance.now() - t);
      const files = readTree(py, out);
      const ok = code === 0;
      return ok ? { ok, code, report, files, ms } : { ok, code, report, files, ms, reason: failureReason(code, report) };
    },
  };
}

// ---------------------------------------------------------------------------
// Worker side (skipped when this module is imported by Node for the engine check).
// ---------------------------------------------------------------------------

const IN_WORKER = typeof WorkerGlobalScope !== 'undefined' && typeof self !== 'undefined' && self instanceof WorkerGlobalScope;

if (IN_WORKER) {
  let current = 0; // id of the job whose progress is reported
  let loaded = 0;
  const total = Object.values(DOWNLOAD_PARTS).reduce((a, b) => a + b, 0);
  const progress = (stage) => self.postMessage({ id: current, type: 'progress', stage, loaded: Math.min(loaded, total), total });

  // Count the bytes of the big downloads as they stream in, for the progress bar. The response keeps its
  // headers (application/wasm), so streaming compilation still works.
  const nativeFetch = self.fetch.bind(self);
  const countingFetch = async (input, init) => {
    const res = await nativeFetch(input, init);
    const url = String(input && input.url ? input.url : input);
    if (!res.ok || !res.body || !Object.keys(DOWNLOAD_PARTS).some((p) => url.endsWith(p))) return res;
    const reader = res.body.getReader();
    const body = new ReadableStream({
      async pull(ctrl) {
        const { done, value } = await reader.read();
        if (done) { ctrl.close(); return; }
        loaded += value.byteLength;
        progress('download');
        ctrl.enqueue(value);
      },
      cancel(reason) { return reader.cancel(reason); },
    });
    return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  };

  let ready = null;
  const boot = async () => {
    self.fetch = countingFetch;
    try {
      progress('download');
      const zipRes = await countingFetch(ENGINE_ZIP_URL.href);
      if (!zipRes.ok) throw new Error(`engine download failed (${zipRes.status})`);
      const zip = await zipRes.arrayBuffer();
      const engine = await bootEngine({ zip });
      loaded = total; // pyodide.asm.js came in as a script, outside the counting fetch
      progress('ready');
      return engine;
    } finally {
      self.fetch = nativeFetch;
    }
  };

  self.onmessage = async ({ data }) => {
    const { id, cmd, input, args = [] } = data || {};
    current = id;
    try {
      ready ||= boot();
      const engine = await ready;
      progress('drafting');
      const r = engine.run(cmd, input, args);
      self.postMessage({ id, type: 'result', ...r, bootMs: engine.bootMs });
    } catch (e) {
      ready = null; // a failed start can be retried
      self.postMessage({ id, type: 'result', ok: false, code: -1, reason: `The pattern engine did not start: ${String((e && e.message) || e).slice(0, 200)}` });
    }
  };
}
