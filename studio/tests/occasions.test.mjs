// Whole outfits for an occasion or a style (js/occasions.js): each look can be worn, is in the shop's fabrics, and its
// colours sit together. The looks themselves were put together by eye on the mannequin.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LOOKS, TABLE, lookOf, looksFor } from "../js/occasions.js";
import { cloth } from "../js/swatches.js";
import { harmonious } from "../js/stylist.js";
import { themeWords } from "../js/understand.js";
import { NoKeyChat } from "./helpers/no-key-chat.mjs";

const skirt = (l) => l.lower.item.parts.some((x) => /^skirt-/.test(x.kind));
const ids = (l) => [l.lower, l.top, l.sleeves].filter(Boolean).map((x) => x.item.id).join("+");

test("every look has a skirt or trousers and a top, in fabrics the shop has, and its base where it needs one", () => {
  for (const name of Object.keys(LOOKS)) {
    const l = lookOf(name), kinds = l.lower.item.parts.map((x) => x.kind);
    assert.equal(l.top.item.parts[0].kind, "bodice", name);
    if (l.sleeves) assert.equal(l.sleeves.item.parts[0].kind, "sleeve", name);
    const needs = kinds.includes("skirt-length") && !kinds.includes("skirt-base") ? "skirt-base" : kinds.includes("trouser-leg") && !kinds.includes("shorts-base") ? "shorts-base" : null;
    assert.equal(l.base ? l.base.item.parts[0].kind : null, needs, `${name}: the base`);
    if (l.base) assert.equal(l.base.key, l.lower.key, `${name}: one skirt, one fabric`);
    for (const x of Object.values(l)) if (x) assert.ok(cloth(x.key) && cloth(x.key).stock > 0, `${name}: ${x.key}`);
    // (blue jeans go with any colour)
    assert.ok(harmonious(l.lower.key, l.top.key) || /denim/.test(l.lower.key), `${name}: ${l.lower.key} with ${l.top.key}`);
  }
});

test("every theme names looks of the table, every look is worn for some theme, and each has a second one", () => {
  const worn = new Set(TABLE.flatMap((row) => row.looks));
  for (const row of TABLE) { assert.ok(new Set(row.looks).size === row.looks.length && row.looks.length >= 2, row.words.join(" ")); for (const n of row.looks) assert.ok(LOOKS[n], n); }
  assert.deepEqual(Object.keys(LOOKS).filter((n) => !worn.has(n)), []);
});

test("what a visitor rules out is left out: trousers, skirts, sleeves, a length", () => {
  for (const l of looksFor("party", { never: ["skirt"] })) assert.ok(!skirt(l), ids(l));
  for (const l of looksFor("party", { never: ["legs"] })) assert.ok(skirt(l), ids(l));
  for (const l of looksFor("party", { never: ["sleeve"] })) assert.equal(l.sleeves, null);
  assert.ok(looksFor("party", { never: ["skirt"] }).length > 1 && looksFor("gala", { length: "short" }).length > 1);
  assert.equal(ids(looksFor("gala", { length: "long" })[0]), "opera+locket+sarabande");
  for (const l of looksFor("elegant", { whole: "dress" })) assert.ok(skirt(l), ids(l));
  for (const l of looksFor("party", { whole: "jumpsuit" })) assert.ok(!skirt(l), ids(l));
  assert.equal(ids(looksFor("gothic", { ruledOut: (k) => /black/.test(k) })[0]), "opera+locket+sarabande", "nothing black");
  assert.equal(ids(looksFor("office", { figure: ["full-hips"] })[0]), "tide+noir+quill", "full hips: a wide leg, not a pencil");
  assert.deepEqual(looksFor("spaceship"), looksFor("scifi"), "a word stands for its synonyms");
  assert.deepEqual(looksFor("party origamix"), [], "a word the table doesn't know is left to the tags");
});

test("the more a row says of what was asked, the sooner it is worn; a style comes before an occasion", () => {
  const first = (words) => ids(looksFor(themeWords(words).join(" "))[0]);
  assert.equal(first("summer weddingguest"), "wake+pas-de-deux+souffle"); assert.equal(first("weddingguest"), "opera+pas-de-deux+rose");
  assert.equal(first("gothic wedding"), first("gothic")); assert.equal(first("christmas party"), first("christmas"));
  // a guest never wears ivory or white all over; work shows no bare knee
  for (const w of ["weddingguest", "summer weddingguest", "winter weddingguest", "garden weddingguest"]) for (const l of looksFor(w)) assert.ok(!/ivory|white|pearl/.test(l.lower.key + l.top.key), `${w}: ${ids(l)}`);
  for (const l of looksFor("office")) assert.ok(!/plinth$|riot|match|checkmate/.test(l.lower.item.id), ids(l));
});

test("no key: a visitor asks for an occasion, and the whole look comes on as it was paired", async () => {
  for (const [words, name] of [["Something for a summer wedding", "roseTea"], ["something for a party", "emeraldMini"], ["something for the office", "waistcoat"], ["a gothic look", "gothicBells"], ["what should I wear to a wedding?", "roseGown"], ["something for a festival", "fringe"], ["an art deco look", "blackGoldGown"]]) {
    const chat = new NoKeyChat({ bare: true }), l = lookOf(name);
    await chat.say(words);
    for (const x of Object.values(l)) if (x) assert.ok(chat.wearing().includes(`=${x.key}`) && chat.page.modules.some((m) => String(m.uid).startsWith(`mk-${x.item.id}-`)), `${words}: ${x.item.name} in ${x.key}, worn: ${chat.wearing()}`);
  }
});
