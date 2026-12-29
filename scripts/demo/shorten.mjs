// Shortens the waits of a take filmed with a real AI model. While a wait lasts, the picture itself
// says "sped up" (record.mjs draws it), and only those parts are played faster.
import { spawn } from "node:child_process";

/** A wait is marked on the picture after this many seconds. */
export const MIN_WAIT = 1.5;
const FASTER = 12; // times
const LEAST = 1.2; // seconds: long enough to read the mark

/** How long a marked wait lasts in the short version. `by`: a part played a few times faster, so it can still be followed. */
export const shortWait = (seconds, by = 0) => (by ? seconds / by : Math.min(seconds, Math.max(LEAST, seconds / FASTER)));

/** The seconds taken out of a list of waits, [{from, to, by?}]. */
export const savedBy = (waits) => waits.reduce((sum, w) => sum + (w.to - w.from) - shortWait(w.to - w.from, w.by), 0);

/** Where a moment of the take lands in the short version. */
export function whenShort(t, waits) {
  let out = t;
  for (const w of waits) {
    if (t <= w.from) break;
    const long = w.to - w.from, into = Math.min(t, w.to) - w.from;
    out -= into - (into / long) * shortWait(long, w.by);
  }
  return out;
}

/** The take cut in parts: normal, sped up, normal… `offset` is where second 0 of the waits lies in the file. */
export function parts(waits, offset, length) {
  const out = []; let at = 0;
  for (const w of waits) {
    const from = Math.max(at, w.from + offset), to = Math.min(length, w.to + offset);
    if (to - from <= 0) continue;
    if (from > at) out.push({ from: at, to: from, speed: 1 });
    out.push({ from, to, speed: (to - from) / shortWait(to - from, w.by) }); at = to;
  }
  if (length > at) out.push({ from: at, to: length, speed: 1 });
  return out;
}

const run = (ffmpeg, args) => new Promise((done) => {
  const p = spawn(ffmpeg, args, { stdio: ["ignore", "ignore", "pipe"] }); let said = "";
  p.stderr.on("data", (d) => { said += d; });
  p.on("error", (e) => done({ code: 1, said: e.message })); p.on("exit", (code) => done({ code, said }));
});

/** The length of a video in seconds. */
export async function durationOf(ffmpeg, file) {
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec((await run(ffmpeg, ["-hide_banner", "-i", file])).said);
  if (!m) throw new Error(`The length of ${file} could not be read.`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/** Writes the short version of `from` to `to`; the long one stays. */
export async function shorten(ffmpeg, { from, to, waits, offset }) {
  const cut = parts(waits, offset, await durationOf(ffmpeg, from)); const n = (x) => x.toFixed(3);
  const graph = `[0:v]split=${cut.length}${cut.map((_, i) => `[i${i}]`).join("")};${cut.map((c, i) => `[i${i}]trim=${n(c.from)}:${n(c.to)},setpts=(PTS-STARTPTS)/${n(c.speed)}[o${i}]`).join(";")};${cut.map((_, i) => `[o${i}]`).join("")}concat=n=${cut.length}:v=1,fps=30[v]`;
  const { code, said } = await run(ffmpeg, ["-y", "-hide_banner", "-loglevel", "warning", "-i", from, "-filter_complex", graph, "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", to]);
  if (code !== 0) throw new Error(`The waits could not be shortened: ${said.trim().slice(-300)}`);
}
