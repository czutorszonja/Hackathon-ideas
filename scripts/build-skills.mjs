#!/usr/bin/env node
// Builds the studio's design knowledge pack.
//
//   node scripts/build-skills.mjs                      writes studio/skills/topics.json from studio/skills/knowledge/*.md
//   node scripts/build-skills.mjs --check              writes nothing; exits 1 when topics.json is out of date
//   node scripts/build-skills.mjs --fashionpedia <file>
//        also regenerates studio/skills/vocab/fashionpedia-terms.json from Fashionpedia's
//        category_attributes_descriptions.json (KMnP/fashionpedia-api, data/demo/)
//
// Fails (exit 1) when a topic renders to more than 1,500 characters or has no credit line.
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SKILLS_DIR = join(REPO, "studio", "skills");
export const TOPIC_LIMIT = 1500;
export const VOCAB_LIMIT = 8192;

/** Every source a topic may credit. `short` is what the topic's credit line says. */
export const CREDITS = {
  pm: { short: "Pattern Making Skill, A. Delmas (MIT)", name: "Pattern Making Skill", author: "Adrien Delmas", licence: "MIT", url: "https://github.com/adriendelmas/pattern-making-skill", commit: "3d40085b8aab" },
  od: { short: "Open Design fashion skills (Apache-2.0)", name: "Open Design, fashion skills", author: "shoongpark-create and Open Design contributors", licence: "Apache-2.0", url: "https://github.com/shoongpark-create/open-design", commit: "9d59e1d2bdf9" },
  fs: { short: "Fashion Skill, D. Piaskowski (CC BY 4.0)", name: "Fashion Skill", author: "Dawid Piaskowski (googlarz)", licence: "CC BY 4.0", url: "https://github.com/googlarz/fashion-skill", commit: "da3224bba51d" },
  gc: { short: "GarmentCode, M. Korosteleva (MIT)", name: "GarmentCode", author: "Maria Korosteleva", licence: "MIT", url: "https://github.com/maria-korosteleva/GarmentCode", commit: "d44962997902" },
  cg: { short: "ChatGarment, S. Bian et al. (Apache-2.0)", name: "ChatGarment", author: "Siyuan Bian and co-authors", licence: "Apache-2.0", url: "https://github.com/biansy000/ChatGarment", commit: "798c34ac0431" },
  fp: { short: "Fashionpedia, M. Jia et al. (CC BY 4.0)", name: "Fashionpedia ontology and API", author: "Menglin Jia and co-authors", licence: "CC BY 4.0", url: "https://github.com/KMnP/fashionpedia-api", commit: "1ef732050e15" },
  ad: { short: "Art Direct, N. Raford (MIT)", name: "Art Direct", author: "Noah Raford", licence: "MIT", url: "https://github.com/nraford7/art-direct", commit: "2b2c4506abbe" },
  sz: { short: "SZUGAR practice", name: "SZUGAR practice", author: "SZUGAR", licence: "the site's own", url: "", commit: "" },
};

/** The last line of every topic: the sources it adapts, or "SZUGAR practice." */
export function creditLine(codes) {
  for (const c of codes) if (!CREDITS[c]) throw new Error(`unknown credit code '${c}'`);
  const ext = codes.filter((c) => c !== "sz").map((c) => CREDITS[c].short);
  if (!ext.length) return "SZUGAR practice.";
  return `Adapted, with changes, from: ${ext.join("; ")}${codes.includes("sz") ? "; with SZUGAR practice" : ""}.`;
}

/** The credit-line rule the tests share: a source with its licence in brackets, or SZUGAR practice. */
export const CREDIT_LINE_RE = /^(Adapted, with changes, from: .+\((MIT|Apache-2\.0|CC BY 4\.0)\).*\.|SZUGAR practice\.)$/;

export function parseTopic(src, file = "topic") {
  const m = src.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: no front matter`);
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  for (const k of ["id", "title", "use", "credit"]) if (!meta[k]) throw new Error(`${file}: front matter needs '${k}'`);
  return { id: meta.id, title: meta.title, use: meta.use, credit: meta.credit.split(",").map((s) => s.trim()).filter(Boolean), body: m[2].trim() };
}

/** What a design request receives for one topic: title, body, credit line. */
export function renderTopic(t) {
  return `${t.title}\n${t.body}\n${creditLine(t.credit)}`;
}

export function readTopics(dir = join(SKILLS_DIR, "knowledge")) {
  return readdirSync(dir).filter((f) => f.endsWith(".md")).sort().map((f) => ({ file: f, ...parseTopic(readFileSync(join(dir, f), "utf8"), f) }));
}

/** Problems that fail the build: over-long topics, missing credit lines, duplicate ids. */
export function topicProblems(topics) {
  const out = [];
  const seen = new Set();
  for (const t of topics) {
    if (seen.has(t.id)) out.push(`${t.file}: duplicate id ${t.id}`);
    seen.add(t.id);
    let text;
    try { text = renderTopic(t); } catch (e) { out.push(`${t.file}: ${e.message}`); continue; }
    if (text.length > TOPIC_LIMIT) out.push(`${t.file}: ${text.length} characters (limit ${TOPIC_LIMIT})`);
    if (!CREDIT_LINE_RE.test(text.split("\n").at(-1))) out.push(`${t.file}: no credit line`);
  }
  return out;
}

export function buildTopicsJson(topics) {
  const used = [...new Set(topics.flatMap((t) => t.credit))];
  const credits = Object.fromEntries(used.map((c) => [c, CREDITS[c]]));
  return JSON.stringify({
    version: 2,
    note: "SZUGAR design knowledge: original summaries, with changes, of open sources. See ATTRIBUTION.md and LICENSES/.",
    credits,
    topics: topics.map((t) => ({ id: t.id, title: t.title, use: t.use, credit: t.credit, text: renderTopic(t) })),
  }, null, 1) + "\n";
}

// ---------------------------------------------------------------------------
// Fashionpedia vocabulary subset
// ---------------------------------------------------------------------------

export const FASHIONPEDIA_COMMIT = "1ef732050e15";
const FP_CATEGORY_GROUPS = ["upperbody", "lowerbody", "wholebody", "garment parts", "closures"];
const FP_EXTRA_CATEGORIES = ["ruffle", "belt"];
const FP_ATTRIBUTE_GROUPS = { silhouette: "silhouette", "neckline type": "neckline", length: "length", "opening type": "opening", waistline: "waistline" };
const FP_TECHNIQUES = ["pleat", "gathering", "tiered", "ruched", "cutout", "slit", "quilted", "smocking", "perforated"];
// A garment-relevant subset of Fashionpedia's nicknames: tops, jackets, legs, skirts, dresses, coats, collars, lapels, sleeves.
const FP_NICKNAMES = [
  "crop (top)", "halter (top)", "tube (top)", "tunic (top)", "camisole", "tank (top)", "bolero", "crop (jacket)", "blazer",
  "bomber (jacket)", "mao (jacket)", "nehru (jacket)", "kimono", "culottes", "peg (pants)", "crop (pants)", "harem (pants)",
  "capri (pants)", "wrap (skirt)", "sheath (skirt)", "tulip (skirt)", "godet (skirt)", "accordion (skirt)", "hobble (skirt)",
  "ball gown (skirt)", "skater (skirt)", "sarong (skirt)", "wrap (dress)", "halter (dress)", "slip (dress)", "shift (dress)",
  "sheath (dress)", "bodycon (dress)", "gown", "kaftan", "wrap (coat)", "swing (coat)", "duster (coat)",
  "asymmetric (collar)", "mandarin (collar)", "banded (collar)", "stand-away (collar)", "oversized (collar)", "shawl (lapel)",
  "peak (lapel)", "set-in sleeve", "dropped-shoulder sleeve", "raglan (sleeve)", "cap (sleeve)", "tulip (sleeve)",
  "puff (sleeve)", "bell (sleeve)", "circular flounce (sleeve)", "poet (sleeve)", "dolman (sleeve), batwing (sleeve)",
  "bishop (sleeve)", "leg of mutton (sleeve)", "kimono (sleeve)",
];
export const FP_NOTICE = [
  "Fashionpedia API: Copyright (c) 2020, Menglin Jia. All rights reserved.",
  "Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:",
  "1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.",
  "2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.",
  "THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS \"AS IS\" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.",
];
export const FP_CREDIT = "Fashionpedia ontology (Menglin Jia, Mengyuan Shi, Mikhail Sirotenko, Yin Cui, Claire Cardie, Bharath Hariharan, Hartwig Adam, Serge Belongie; ECCV 2020), https://github.com/cvdfoundation/fashionpedia . Annotations licensed CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) according to the founder's checked table; not confirmed against the project page, which could not be reached from the build machine. Changes made: a subset of names and ids selected and reformatted. No endorsement implied.";

/** The compact vocabulary file from Fashionpedia's category_attributes_descriptions.json. */
export function buildFashionpediaVocab(src) {
  const cats = src.categories.filter((c) => FP_CATEGORY_GROUPS.includes(c.supercategory) || FP_EXTRA_CATEGORIES.includes(c.name));
  const byName = new Map(src.attributes.map((a) => [a.name, a]));
  const pick = (names, group) => names.map((n) => {
    const a = byName.get(n);
    if (!a) throw new Error(`Fashionpedia has no ${group} '${n}'`);
    return [a.id, a.name];
  });
  const attributes = {};
  for (const [group, key] of Object.entries(FP_ATTRIBUTE_GROUPS)) attributes[key] = src.attributes.filter((a) => a.supercategory === group).map((a) => [a.id, a.name]);
  attributes.technique = pick(FP_TECHNIQUES, "technique");
  attributes.nickname = pick(FP_NICKNAMES, "nickname");
  const doc = {
    source: `Fashionpedia ontology names and ids, from KMnP/fashionpedia-api data/demo/category_attributes_descriptions.json at commit ${FASHIONPEDIA_COMMIT}`,
    notice: FP_NOTICE,
    credit: FP_CREDIT,
    format: "categories: [id, name, group]; attributes: group -> [id, name]",
    categories: cats.map((c) => [c.id, c.name, c.supercategory]),
    attributes,
  };
  // One group per line keeps the file readable and small.
  const lines = ["{"];
  const entries = Object.entries(doc);
  entries.forEach(([k, v], i) => {
    const comma = i < entries.length - 1 ? "," : "";
    if (k === "attributes") {
      lines.push(` "attributes": {`);
      const groups = Object.entries(v);
      groups.forEach(([g, list], j) => lines.push(`  ${JSON.stringify(g)}: ${JSON.stringify(list)}${j < groups.length - 1 ? "," : ""}`));
      lines.push(` }${comma}`);
    } else lines.push(` ${JSON.stringify(k)}: ${JSON.stringify(v)}${comma}`);
  });
  lines.push("}");
  return lines.join("\n") + "\n";
}

/** Every term name in a vocabulary file. */
export function vocabTerms(vocab) {
  const out = new Set(vocab.categories.map((c) => c[1]));
  for (const list of Object.values(vocab.attributes)) for (const [, name] of list) out.add(name);
  return out;
}

function main(argv) {
  const check = argv.includes("--check");
  const fpIdx = argv.indexOf("--fashionpedia");
  const topics = readTopics();
  const problems = topicProblems(topics);
  for (const t of topics) {
    let n = 0;
    try { n = renderTopic(t).length; } catch { /* reported */ }
    console.log(`${t.id.padEnd(16)} ${String(n).padStart(5)} chars`);
  }
  const target = join(SKILLS_DIR, "topics.json");
  const json = buildTopicsJson(topics);
  if (check) {
    const now = existsSync(target) ? readFileSync(target, "utf8") : "";
    if (now !== json) problems.push("studio/skills/topics.json is out of date: run node scripts/build-skills.mjs");
  } else if (!problems.length) {
    writeFileSync(target, json);
    console.log(`\n${topics.length} topics; topics.json ${json.length} bytes`);
  }
  if (fpIdx >= 0) {
    const file = argv[fpIdx + 1];
    if (!file) problems.push("--fashionpedia needs the path of category_attributes_descriptions.json");
    else {
      try {
        const head = execFileSync("git", ["-C", dirname(file), "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
        if (!head.startsWith(FASHIONPEDIA_COMMIT)) console.warn(`warning: Fashionpedia clone is at ${head.slice(0, 12)}, the credits name ${FASHIONPEDIA_COMMIT}`);
      } catch { console.warn("warning: could not read the Fashionpedia clone's commit"); }
      const vocab = buildFashionpediaVocab(JSON.parse(readFileSync(file, "utf8")));
      const out = join(SKILLS_DIR, "vocab", "fashionpedia-terms.json");
      if (vocab.length > VOCAB_LIMIT) problems.push(`fashionpedia-terms.json would be ${vocab.length} bytes (limit ${VOCAB_LIMIT})`);
      else if (!check) { writeFileSync(out, vocab); console.log(`fashionpedia-terms.json ${vocab.length} bytes`); }
    }
  }
  if (problems.length) {
    console.error(`\n${problems.join("\n")}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2));
