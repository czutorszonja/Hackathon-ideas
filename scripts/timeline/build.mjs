#!/usr/bin/env node
// The development timeline: docs/timeline/index.html (the page) and docs/timeline/README.md (the short version
// GitHub shows in that folder), both from scripts/timeline/story.mjs.
//
//   node scripts/timeline/build.mjs [--tests 1300]   write both; --tests is the number the full run ended with
//   node scripts/timeline/build.mjs --check          every picture and commit is there, and the files are up to date
//
// The facts are counted, never typed: days and commits from git, pictures from the two folders.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { REPO, SITE, TIMELINE, intro, before, stages, threads, dropped, bugs, stayed, honest } from "./story.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = path.join(ROOT, "docs/timeline");
const FACTS = path.join(DIR, "facts.json");
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const problems = [];

/** Width and height of a JPEG, so the page keeps the room for each picture before it arrives. */
function size(file) {
  const b = fs.readFileSync(file);
  for (let i = 2; i < b.length;) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`no size: ${file}`);
}
const all = [intro.first, intro.last, ...[before, ...stages, ...threads].flatMap((s) => s.pics)];
for (const p of all) {
  const f = path.join(DIR, p.src);
  if (!fs.existsSync(f)) { problems.push(`missing picture: ${p.src}`); p.w = 4; p.h = 3; continue; }
  [p.w, p.h] = size(f);
}
function commit(sha) {
  try { const [h, at, when] = git("log", "-1", "--format=%h%x09%at%x09%ad", "--date=format:%-d %b, %H:%M", sha).split("\t"); return { h, at: Number(at), when }; }
  catch { problems.push(`no such commit: ${sha}`); return { h: sha, at: 0, when: "" }; }
}

const span = (s) => (s.to ? `${s.from} – ${s.to}` : s.from);
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const check = process.argv.includes("--check");
let facts = fs.existsSync(FACTS) ? JSON.parse(fs.readFileSync(FACTS, "utf8")) : {};
if (!check) {
  const days = (Date.parse(git("log", "-1", "--format=%as")) - Date.parse(git("log", "--reverse", "--format=%as").split("\n")[0])) / 864e5 + 1;
  const pictures = ["docs/timeline", "docs/archive/build-log"].reduce((n, d) => n + fs.readdirSync(path.join(ROOT, d)).filter((f) => /\.(jpe?g|png)$/.test(f)).length, 0);
  facts = { days, commits: +git("rev-list", "--count", "HEAD"), pictures, tests: +(arg("--tests") || facts.tests || 0) };
}
const n = (x) => Number(x).toLocaleString("en-GB");
const factRow = [[facts.days, "days"], [facts.commits, "saved steps (commits)"], [facts.pictures, "pictures kept"], [facts.tests, "automatic tests"]].filter(([x]) => x);

// ---------- the page ----------
const kind = (as) => (/^Kept|^After/.test(as) ? "kept" : /^Rejected|^Before|^Dropped/.test(as) ? "out" : "try");
const fig = (p) => `<figure style="--r:${(p.w / p.h).toFixed(3)}"><a href="${p.src}" data-big><img src="${p.src}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}" loading="lazy" decoding="async"></a>
<figcaption>${p.as ? `<b class="as ${kind(p.as)}">${esc(p.as)}</b> ` : ""}<span>${esc(p.text)}</span> <time>${esc(p.when)}</time></figcaption></figure>`;
/** A picture with `row` starts a row of that height, so a before and its after stand side by side. */
const rowsOf = (pics) => pics.reduce((rows, p) => { if (p.row || !rows.length) rows.push([]); rows[rows.length - 1].push(p); return rows; }, []);
const letter = (i) => "AB"[i];
const stage = (s, mark, h = "h2") => `<li class="stage" id="${s.id}"><span class="dot" aria-hidden="true">${mark}</span>
<p class="when">${esc(span(s))}</p>
<${h}>${esc(s.title)}</${h}>
${s.quote ? `<blockquote><p>“${esc(s.quote)}”</p></blockquote>\n` : ""}<p class="what">${esc(s.text)}</p>
${rowsOf(s.pics).map((row) => `<div class="pics"${row[0].row ? ` style="--wide:${row[0].row}px;--cap:1.15"` : ""}>${row.map(fig).join("\n")}</div>`).join("\n")}</li>`;
const steps = [...stages.flatMap((s) => [[s.commit, s.title], ...(s.steps || [])]), ...threads.flatMap((t) => t.steps)].map(([sha, title]) => ({ title, ...commit(sha) })).sort((a, b) => a.at - b.at);
const proof = steps.map((c) => `<tr><td>${esc(c.when)}</td><td>${esc(c.title)}</td><td><a href="${REPO}/commit/${c.h}">${c.h}</a></td></tr>`).join("\n");
const css = fs.readFileSync(path.join(ROOT, "scripts/timeline/page.css"), "utf8");
const js = fs.readFileSync(path.join(ROOT, "scripts/timeline/page.js"), "utf8");
const page = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>How SZUGAR was made</title>
<meta name="description" content="How the SZUGAR website was made, from 28 November to 31 December 2026: what was tried, what was thrown away, and why.">
<link rel="canonical" href="${TIMELINE}">
<link rel="icon" href="mark.svg">
<style>
${css}</style>
</head>
<body>
<header class="top">
<a class="brand" href="${SITE}"><img src="wordmark.webp" width="700" height="254" alt="SZUGAR"></a>
<a class="open" href="${SITE}">Open the website</a>
</header>
<main>
<section class="intro">
<p class="hand">How SZUGAR was made</p>
<h1>${esc(intro.title)}</h1>
${intro.text.map((t) => `<p class="lead">${esc(t)}</p>`).join("\n")}
<dl class="facts">${factRow.map(([x, w]) => `<div><dt>${esc(w)}</dt><dd>${n(x)}</dd></div>`).join("")}</dl>
<div class="pics pair">${fig({ ...intro.first, as: "First" })}
${fig({ ...intro.last, as: "Now" })}</div>
</section>
<nav class="steps" aria-label="The steps"><ol>
<li><a href="#${before.id}"><b>★</b> <span>${esc(before.title)}</span> <time>${esc(span(before))}</time></a></li>
${stages.map((s, i) => `<li><a href="#${s.id}"><b>${i + 1}</b> <span>${esc(s.title)}</span> <time>${esc(span(s))}</time></a></li>`).join("\n")}
${threads.map((s, i) => `<li><a href="#${s.id}"><b>${letter(i)}</b> <span>${esc(s.title)}</span> <time>${esc(span(s))}</time></a></li>`).join("\n")}
</ol></nav>
<ol class="line">
${stage(before, "★")}
${stages.map((s, i) => stage(s, i + 1)).join("\n")}
</ol>
<section class="threads">
<h2>Two things that got better all the way through</h2>
<ol class="line">
${threads.map((s, i) => stage(s, letter(i), "h3")).join("\n")}
</ol>
</section>
<section class="end">
<h2>What was thrown away, and why</h2>
<ul class="dropped">${dropped.map(([a, b]) => `<li><b>${esc(a)}</b> ${esc(b)}.</li>`).join("\n")}</ul>
<h2>The bugs that took the longest</h2>
<div class="bugs">${bugs.map((b) => { const c = commit(b.commit); return `<article><p class="when">${esc(b.days)}</p><h3>${esc(b.title)}</h3><p>${esc(b.text)} <a href="${REPO}/commit/${c.h}">${c.h}</a></p></article>`; }).join("\n")}</div>
<h2>What stayed the same</h2>
<ul class="stayed">${stayed.map((s) => `<li>${esc(s)}</li>`).join("\n")}</ul>
<h2>Proof that it was built</h2>
<div class="wide"><table><thead><tr><th>When (UTC)</th><th>What</th><th>Saved step</th></tr></thead><tbody>
${proof}
</tbody></table></div>
<p class="small">${esc(honest)}</p>
<p class="small">SZUGAR, its idea and every design decision are the founder’s, Szonja Czutor. The code was written by AI coding assistants under the founder’s direction. Lines in quotation marks are the founder’s own words from the build chats, and in the first part from their 2023 portfolio.</p>
<p class="more"><a href="${REPO}/blob/main/docs/TIMELINE.md">The longer story</a> <a href="${REPO}/commits/main">Every saved step</a> <a href="${SITE}">Open the website</a></p>
</section>
</main>
<dialog id="big" aria-label="Picture"><img alt=""><p></p><button type="button" data-step="-1" aria-label="Previous picture">‹</button><button type="button" data-step="1" aria-label="Next picture">›</button><button type="button" data-close aria-label="Close">×</button></dialog>
<script>
${js}</script>
</body>
</html>
`;

// ---------- the short version GitHub shows ----------
// Rows of two or three, so the pictures stay large enough to read; a phone's tall screen takes a quarter.
const cell = (p, across) => `<td valign="top" width="${p.w / p.h < 0.8 ? 25 : Math.floor(100 / across)}%"><a href="${p.src}"><img src="${p.src}" alt="${esc(p.alt)}"></a><br>${p.as ? `<b>${esc(p.as)}</b> · ` : ""}${esc(p.text)}<br><sub>${esc(p.when)}</sub></td>`;
const table = (pics) => { const across = pics.length === 4 ? (pics.every((p) => p.w / p.h < 1.3) ? 4 : 2) : Math.min(3, pics.length); const rows = [];
  for (let i = 0; i < pics.length; i += across) rows.push(`<table><tr>${pics.slice(i, i + across).map((p) => cell(p, across)).join("")}</tr></table>`);
  return rows.join("\n\n"); };
const md = `# How SZUGAR was made

<!-- Written by scripts/timeline/build.mjs from scripts/timeline/story.mjs. Change the story there. -->

**${intro.title}** ${intro.text.join(" ")}

[Open the website](${SITE}) · [See this as one page to scroll](${TIMELINE}) · [The longer story](../TIMELINE.md) · [About the project](../../README.md)

${factRow.map(([x, w]) => `**${n(x)}** ${w}`).join(" · ")}

${table([{ ...intro.first, as: "First" }, { ...intro.last, as: "Now" }])}

## ${before.title}

**${span(before)}** · “${before.quote}”

${before.text}

${table(before.pics)}

${stages.map((s, i) => `## ${i + 1}. ${s.title}

**${span(s)}**${s.quote ? ` · “${s.quote}”` : ""}

${s.text}

${rowsOf(s.pics).map(table).join("\n\n")}
`).join("\n")}
## Two things that got better all the way through

${threads.map((s, i) => `### ${letter(i)}. ${s.title}

**${span(s)}**

${s.text}

${rowsOf(s.pics).map(table).join("\n\n")}
`).join("\n")}
## What was thrown away, and why

${dropped.map(([a, b]) => `- **${a}**: ${b}.`).join("\n")}

## The bugs that took the longest

${bugs.map((b) => `- **${b.title}** (${b.days}). ${b.text} [${commit(b.commit).h}](${REPO}/commit/${commit(b.commit).h})`).join("\n")}

## What stayed the same

${stayed.map((s) => `- ${s}`).join("\n")}

## Proof that it was built

| When (UTC) | What | Saved step |
| --- | --- | --- |
${steps.map((c) => `| ${c.when} | ${c.title} | [${c.h}](${REPO}/commit/${c.h}) |`).join("\n")}

${honest} Lines in quotation marks are the founder’s own words from the build chats, and in the first part from their 2023 portfolio.
`;

const out = [[path.join(DIR, "index.html"), page], [path.join(DIR, "README.md"), md], [FACTS, JSON.stringify(facts) + "\n"]];
if (check) for (const [f, t] of out) if (!fs.existsSync(f) || fs.readFileSync(f, "utf8") !== t) problems.push(`out of date: ${path.relative(ROOT, f)} (run node scripts/timeline/build.mjs)`);
if (!check) for (const [f, t] of out) fs.writeFileSync(f, t);
console.log(`${stages.length} steps and ${threads.length} threads, ${all.length} pictures, ${JSON.stringify(facts)}; ${problems.length ? problems.length + " problem(s)" : "OK"}`);
for (const p of problems) console.log("  " + p);
process.exit(problems.length ? 1 : 0);
