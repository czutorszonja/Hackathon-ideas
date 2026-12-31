#!/usr/bin/env node
// The timeline as it is shared, at https://szugar-timeline.pages.dev: docs/timeline/index.html without its links to
// the GitHub repository, so nothing on it breaks once the repository is private.
//
//   node scripts/timeline/public.mjs <folder>        write the page and only the files it uses
//
// It reads the finished page, not the git history. .github/workflows/deploy-timeline.yml puts the folder online.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { REPO, TIMELINE, intro } from "./story.mjs";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../docs/timeline");
if (!process.argv[2]) { console.error("Say which folder to write: node scripts/timeline/public.mjs <folder>"); process.exit(1); }
const OUT = path.resolve(process.argv[2]);
const attr = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const repo = REPO.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

let page = fs.readFileSync(path.join(DIR, "index.html"), "utf8")
  .replace(new RegExp(`<a href="${repo}/commit/[^"]*">([^<]*)</a>`, "g"), "$1") // the saved step's number stays, as text
  .replace(new RegExp(`<a href="${repo}[^"]*">[^<]*</a> ?`, "g"), "");
const [, title] = page.match(/<title>([^<]*)<\/title>/);
const [, about] = page.match(/<meta name="description" content="([^"]*)">/);
// What LinkedIn, Reddit and messages show for a shared link. They need whole addresses.
page = page.replace("</title>", `</title>
<meta property="og:type" content="article">
<meta property="og:site_name" content="SZUGAR">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${TIMELINE}">
<meta property="og:image" content="${TIMELINE}${intro.last.src}">
<meta property="og:image:alt" content="${attr(intro.last.alt)}">
<meta name="twitter:card" content="summary_large_image">`);
if (/github/i.test(page)) { console.error("The page still names GitHub."); process.exit(1); }

const files = new Set([...page.matchAll(/(?:src|href)="(?!https?:|#|data:)([^"]+)"|url\("([^"]+)"\)/g)].map((m) => m[1] || m[2]));
fs.rmSync(OUT, { recursive: true, force: true });
for (const f of files) {
  fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true });
  fs.copyFileSync(path.join(DIR, f), path.join(OUT, f));
}
fs.writeFileSync(path.join(OUT, "index.html"), page);
// Without a 404 page, Cloudflare answers every wrong address with the timeline itself.
fs.writeFileSync(path.join(OUT, "404.html"), `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found</title></head>
<body><p>This page is not here. <a href="/">How SZUGAR was made</a></p></body></html>
`);
console.log(`${path.relative(process.cwd(), OUT)}: the page and ${files.size} files`);
