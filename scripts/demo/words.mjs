// The founder's own words for the demo, read from a text file that stays out of this project:
//
//   [Home]
//   What I say while this step plays.
//
//   [The bag]
//   (quiet)
//
// The names are the steps of steps.mjs. A step without words, or with "(quiet)", is silent.
export const PACE = 2.6; // words a second that can still be followed

/** {lines: one per step ("" when silent), problems: what does not fit} */
export function wordsFor(steps, text) {
  const said = new Map(), problems = []; let name = null;
  for (const line of String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const head = /^\s*\[(.+?)\]\s*$/.exec(line);
    if (head) { name = steps.find((s) => s.name.toLowerCase() === head[1].toLowerCase())?.name || null; if (!name) problems.push(`There is no step called "${head[1]}". The steps are: ${steps.map((s) => s.name).join(", ")}.`); else said.set(name, ""); continue; }
    if (name && line.trim()) said.set(name, `${said.get(name)} ${line.trim()}`.trim());
  }
  if (!said.size) problems.push("The words file has no step names in it, such as [Home].");
  const lines = steps.map((s) => (said.get(s.name) || "").replace(/^\((?:quiet|silent)\)$/i, ""));
  steps.forEach((s, i) => { const n = lines[i] ? lines[i].split(/\s+/).length : 0; if (n / s.seconds > PACE) problems.push(`"${s.name}": ${n} words need about ${Math.ceil(n / 2.5)} seconds, and the step has ${s.seconds}.`); });
  return { lines, problems };
}
