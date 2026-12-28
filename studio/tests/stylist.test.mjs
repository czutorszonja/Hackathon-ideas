// The stylist (js/stylist.js) and the Marketplace's discovery (js/collective.js): docs/brand.md §15.
// Original presentation, automatic coordination and explicit choice are three different things, and the
// figure always knows which one put a cloth on a piece (module.chosen).
import test from "node:test";
import assert from "node:assert/strict";
import { StudioPage } from "../js/app.js";
import { browse, tryPiece, suggestion, lookup, boundColours, moodOf } from "../js/collective.js";
import { pieces } from "../js/collective-data.js";
import { cloth, fabrics, wornCloth, recolour } from "../js/swatches.js";
import { PALETTES, paletteFor, requestedPalette, coloursOf, clothIn, recommend, fabricWhy, styleOutfit, restoreOriginal, harmonious, clothFor, SAME, unstocked } from "../js/stylist.js";
import { understand } from "../js/understand.js";
import { NoKeyChat } from "./helpers/no-key-chat.mjs";

const sample = () => { const page = new StudioPage(); assert.ok(page.loadSample("capsule", { fitting: true }).ok); return page; };
const worn = (page) => page.modules.map((m) => `${page.nameOf(m)}=${wornCloth(page, m)?.key}[${m.chosen || "-"}]`);
const keyOf = (page, uid) => wornCloth(page, page.modules.find((m) => m.uid === uid))?.key;
const names = (b) => b.matches.map((m) => m.name);

test("1. browsing preserves the maker's presentation; 2–3. a try-on coordinates: a part becomes one garment with its base", () => {
  // with nothing worn, every design is shown and suggested in the maker's own cloth
  const bare = new StudioPage();
  bare.modules.length = 0;
  for (const item of pieces) assert.equal(suggestion(item, "", bare).key, item.fabric, item.name);
  for (const m of browse(bare, "something for a wedding").matches) assert.equal(m.swatch, lookup(m.id).fabric, m.name);
  // the listing itself never changes, whatever is tried on or recoloured
  const dressed = sample();
  assert.ok(tryPiece(dressed, "curtain", "ponte-roma/hot-pink").ok);
  assert.equal(lookup("curtain").fabric, "viscose-challis/blush");
  assert.ok(browse(dressed, "a skirt").matches.every((m) => m.originalKey === lookup(m.id).fabric));
  // fitted onto the ink mini / the pearl bodice, a zip-on part takes the very cloth of what it joins
  for (const [id, base, key] of [["opera-zip", "n-mini", "wool-crepe/ink"], ["ledger-zip", "n-mini", "wool-crepe/ink"], ["rose", "n-tee", "wool-crepe/pearl"], ["souffle", "n-tee", "wool-crepe/pearl"]]) {
    const page = sample();
    const r = tryPiece(page, id);
    assert.equal(r.ok, true, `${id}: ${r.reason}`);
    assert.equal(r.by, "stylist");
    const part = page.modules.at(-1);
    assert.equal(wornCloth(page, part).key, key, id);
    assert.equal(part.chosen, "stylist");
    assert.equal(keyOf(page, base), key, "the base is never changed under the part");
    assert.match(r.message, /one garment with the/);
  }
  // the atelier: every leg reads as one trouser with the Atlas shorts; the shorts stay as they are
  for (const id of ["meridian", "tide", "orb"]) {
    const page = sample();
    assert.ok(tryPiece(page, id).ok, id);
    assert.equal(keyOf(page, "mk-atlas-0"), "wool-crepe/ink");
    assert.equal(wornCloth(page, page.modules.find((m) => m.kind === "trouser-leg")).key, "wool-crepe/ink", id);
  }
  // another garment goes with the look rather than arriving in its own colour by accident: a quiet pair, or one accent
  const page = sample();
  const r = tryPiece(page, "sirocco");
  assert.ok(r.ok);
  assert.match(r.why, /accent|with the/);
  assert.ok(harmonious(wornCloth(page, page.modules[0]).key, wornCloth(page, page.modules.at(-1)).key));
});

test("4–5, 8–9. the visitor's own choice stays through swaps and edits, and the figure knows whose choice each cloth was", () => {
  const page = sample();
  assert.ok(tryPiece(page, "atlas").ok);
  assert.ok(recolour(page, "mk-atlas-0", "ponte-roma/hot-pink").ok, "pink shorts, the visitor's");
  assert.equal(page.modules.find((m) => m.uid === "mk-atlas-0").chosen, "visitor");
  // orange legs asked for by name: kept, pink shorts kept (a deliberate colour block is the visitor's)
  assert.ok(tryPiece(page, "meridian", "ponte-roma/tangerine").ok);
  assert.equal(keyOf(page, "mk-atlas-0"), "ponte-roma/hot-pink");
  assert.equal(keyOf(page, "mk-meridian-0"), "ponte-roma/tangerine");
  assert.equal(page.modules.find((m) => m.uid === "mk-meridian-0").chosen, "visitor");
  // swapping the legs without a word about colour: the new leg goes with the visitor's pink shorts; the shorts stay pink
  assert.ok(tryPiece(page, "tide").ok);
  assert.equal(keyOf(page, "mk-atlas-0"), "ponte-roma/hot-pink");
  assert.equal(keyOf(page, "mk-tide-0"), "ponte-roma/hot-pink");
  assert.equal(page.modules.find((m) => m.uid === "mk-tide-0").chosen, "stylist");
  // editing one piece leaves the others' choices untouched; a hand-picked cloth survives a swap elsewhere
  assert.ok(recolour(page, "mk-tide-0", "cotton-velvet/emerald").ok);
  assert.ok(tryPiece(page, "noir").ok, "a new top");
  assert.equal(keyOf(page, "mk-tide-0"), "cotton-velvet/emerald");
  assert.equal(keyOf(page, "mk-atlas-0"), "ponte-roma/hot-pink");
  assert.deepEqual([...new Set(page.modules.map((m) => m.chosen))].sort(), ["stylist", "visitor"], worn(page).join(" "));
});

test("6. the original designer version comes back on request; 7. a palette asked for is kept through a swap", () => {
  const page = sample();
  assert.ok(tryPiece(page, "orb").ok);
  assert.equal(keyOf(page, "mk-orb-0"), "wool-crepe/ink", "one garment with the ink shorts");
  const back = restoreOriginal(page, "mk-orb-0");
  assert.ok(back.ok, back.reason);
  assert.equal(keyOf(page, "mk-orb-0"), "cotton-velvet/garnet");
  assert.equal(page.modules.find((m) => m.uid === "mk-orb-0").chosen, "maker");
  assert.match(back.message, /back in SZUGAR’s own garnet cotton velvet/);
  assert.equal(restoreOriginal(page, "n-tee").ok, false, "the studio's own sample has no maker's version");
  // a curated palette on the whole figure, then a swap: the new piece takes the palette's shade for its role
  const r = styleOutfit(page, "caramel");
  assert.ok(r.ok, r.reason);
  assert.ok(page.modules.every((m) => m.chosen === "palette:caramel"), worn(page).join(" "));
  assert.ok(tryPiece(page, "tide").ok);
  const tide = page.modules.find((m) => m.uid === "mk-tide-0");
  assert.equal(tide.chosen, "palette:caramel");
  assert.equal(cloth(wornCloth(page, tide).key).colour, cloth(PALETTES.find((p) => p.id === "caramel").bottom).colour);
  // mono and tonal: one colour, or shades of the anchor
  assert.ok(styleOutfit(page, "mono").ok);
  assert.equal(new Set(page.modules.map((m) => cloth(wornCloth(page, m).key).label)).size, 1);
  assert.ok(styleOutfit(page, "tonal").ok);
  const keys = page.modules.map((m) => wornCloth(page, m).key);
  assert.ok(keys.every((k) => harmonious(k, keys[0])), keys.join(" "));
});

test("10, 15, 17. a multi-colour request: curated palette, exact shop names, honest about what the shop has not got", () => {
  const page = sample();
  const b = browse(page, "something romantic and feminine for a summer wedding, in peach, light pink and light blue");
  assert.ok(names(b).includes("Pas de deux bodice"), names(b).join(", "));
  assert.ok(b.matches.every((m) => ["viscose-challis/blush", "cotton-chambray/sky", "viscose-challis/dusty-rose"].includes(m.swatch)), b.matches.map((m) => m.swatch).join(" "));
  assert.match(b.note, /No exact peach at The Remnant Room; the Sorbet palette uses blush, sky and dusty rose\./);
  assert.ok(b.matches.every((m) => fabrics.some((f) => f.key === m.swatch)), "every recommendation is a listed cloth");
  // the colour words are told apart, and the shop's own names for them are exact, not "the closest"
  assert.deepEqual(coloursOf("light pink, hot pink, light blue, navy, peach and orange").map((c) => c.name), ["light pink", "hot pink", "light blue", "navy", "peach", "orange"]);
  const item = lookup("pas-de-deux") || lookup("pasdedeux") || pieces.find((p) => p.name === "Pas de deux bodice");
  for (const [name, colour, exact] of [["light pink", "blush", true], ["hot pink", "hot-pink", true], ["light blue", "sky", true], ["navy", "navy", true], ["peach", null, false], ["cherry red", "cherry", true]]) {
    const got = clothIn(coloursOf(name)[0], item);
    if (colour) assert.equal(cloth(got.key).colour, colour, name);
    assert.equal(got.exact, exact, name);
    if (exact) assert.ok(!got.note, `${name} is the shop's own colour, not "the closest": ${got.note}`);
    else assert.match(got.note, new RegExp(`No exact ${name} at The Remnant Room; .* is the closest\\.`));
  }
  assert.deepEqual(unstocked(coloursOf("peach, light pink")).map((c) => c.name), ["peach"]);
  assert.ok(SAME > 0.06 && SAME < 0.08);
  // alternative colourways versus several colours in one outfit: "in blue" is one colour on everything found
  const blue = browse(page, "anything by Remi Song in blue");
  assert.ok(blue.matches.length && blue.matches.every((m) => m.maker === "Remi Song" && m.swatch === "cotton-chambray/sky"), JSON.stringify(blue.matches.map((m) => [m.maker, m.swatch])));
});

test("11–13. design and appearance are separate: the right cut is found whatever colour the maker made it in", () => {
  const page = sample();
  const PINKS = ["blush", "hot-pink", "dusty-rose"];
  const pink = browse(page, "a light pink romantic blouse");
  assert.ok(pink.matches.length >= 2 && pink.matches.some((m) => !PINKS.includes(cloth(lookup(m.id).fabric).colour)), "a blouse the maker made in another colour is still a match: " + names(pink).join(", "));
  assert.ok(pink.matches.every((m) => cloth(m.swatch).colour === "blush"), pink.matches.map((m) => m.swatch).join(" "));
  const beige = browse(page, "beige wide-leg trousers");
  const BEIGES = ["stone", "camel", "sand"];
  assert.ok(beige.matches.length >= 2 && beige.matches.some((m) => !BEIGES.includes(cloth(lookup(m.id).fabric).colour)), "wide legs made in another colour are still a match: " + names(beige).join(", "));
  assert.ok(beige.matches.every((m) => BEIGES.includes(cloth(m.swatch).colour)), beige.matches.map((m) => m.swatch).join(" "));
  // "originally made in": the maker's own colour is what is asked about
  const own = browse(page, "designs originally made in pink");
  assert.ok(own.matches.length && own.matches.every((m) => PINKS.includes(cloth(lookup(m.id).fabric).colour) && m.swatch === lookup(m.id).fabric), JSON.stringify(own.matches.map((m) => [m.name, m.swatch])));
  // a colour named with a garment goes on that garment; the rest of the request is free
  const bound = boundColours("chocolate trousers with an ivory blouse", coloursOf("chocolate trousers with an ivory blouse"));
  assert.equal(bound.get("trousers").name, "chocolate");
  assert.equal(bound.get("bodice").name, "ivory");
  const choc = browse(page, "chocolate trousers with an ivory blouse");
  for (const m of choc.matches) assert.equal(cloth(m.swatch).colour, lookup(m.id).parts[0].kind === "bodice" ? "ivory" : "espresso", m.name);
  // moods stand for colours too
  assert.equal(moodOf("soft pastels").palette, "sorbet");
  assert.equal(moodOf("warm earthy neutrals").palette, "espresso");
  assert.equal(moodOf("colourful but elegant").palette, "sunset");
  assert.equal(moodOf("something in shades of one colour").tone, "tonal");
  assert.ok(browse(page, "soft pastels").matches.every((m) => ["blush", "sky", "dusty-rose"].includes(cloth(m.swatch).colour)));
});

test("14, 16. fabric recommendations respect the design's character and say what a change does to the hang", () => {
  const curtain = lookup("curtain"), ledger = lookup("ledger"), orb = lookup("orb");
  // the visitor's fabric and colour: that fabric in the nearest colour it comes in, named honestly
  const silk = recommend(curtain, coloursOf("peach"), { fabric: "silk-crepe-de-chine" });
  assert.equal(cloth(silk.key).fabric, "silk-crepe-de-chine");
  assert.match(silk.note, /No exact peach/);
  // what a cloth does: the maker's own is their choice for the cut; a change says how the hang changes
  assert.match(fabricWhy(curtain, curtain.fabric), /fluid viscose .*, the designer’s own choice for this cut\./);
  assert.match(fabricWhy(curtain, "cotton-chambray/sky"), /^Light soft but stable cotton matte, suits this cut\. Made in sky cotton chambray rather than the designer’s blush viscose challis, it would hang differently: holds a clean line with soft folds, fine ripples, swings as you move\.$/);
  assert.match(fabricWhy(ledger, "silk-crepe-de-chine/ivory"), /hang|drape|structure|soft/i);
  assert.match(fabricWhy(orb, "wool-crepe/ink"), /hang|drape|matte|sheen|pile/i);
  // a lighter shade is still a garment cloth (never the technical ripstop for a skirt)
  const page = sample();
  assert.ok(tryPiece(page, "curtain", "cotton-chambray/sky").ok);
  const before = page.modules.find((m) => m.kind === "skirt-base").cut;
  assert.ok(recolour(page, page.modules.find((m) => m.kind === "skirt-base").uid, "viscose-challis/blush").ok);
  assert.deepEqual(page.modules.find((m) => m.kind === "skirt-base").cut, before, "styling never changes the pattern");
  // the palettes the brief liked all resolve
  for (const [words, id] of [["cream, caramel and chocolate", "caramel"], ["white, sand and espresso", "espresso"], ["peach, light pink and light blue", "sorbet"], ["butter yellow, soft pink and cream", "butter"], ["hot pink, orange and yellow", "sunset"], ["cherry red and soft pink", "rosewood"]]) {
    assert.equal(paletteFor(coloursOf(words).map((c) => c.name))?.id, id, words);
  }
  assert.ok(harmonious("wool-crepe/ink", "cotton-velvet/garnet") && harmonious("ponte-roma/hot-pink", "ponte-roma/tangerine") && !harmonious("cotton-velvet/emerald", "ponte-roma/tangerine"));
});

test("the no-key chat: the summer wedding end to end, the original version, a palette kept, one piece edited", async () => {
  const chat = new NoKeyChat();
  let r = await chat.say("I'm looking for something romantic and feminine for a summer wedding. I would love something in peach, light pink and light blue.");
  assert.match(r.reply, /create your own, or see what is available in the marketplace\?$/);
  r = await chat.say("see the marketplace");
  assert.match(r.reply, /No exact peach at The Remnant Room; the Sorbet palette uses blush, sky and dusty rose\./);
  r = await chat.say("try the first one");
  assert.match(r.reply, /Sorbet palette/);
  assert.match(chat.wearing(), /cotton-chambray\/sky|viscose-challis\/blush/);
  r = await chat.say("show me the original designer version");
  assert.match(r.reply, /is back in .*’s own/);
  assert.equal((r.reply.match(/is back in/g) || []).length, 1, "a base and its extension are one design: " + r.reply);
  r = await chat.say("style me in peach, light pink and light blue");
  assert.match(r.reply, /You’re wearing Sorbet in blush and sky\./);
  r = await chat.say("the same outfit in a softer palette");
  assert.doesNotMatch(chat.wearing(), /nylon-ripstop/, "a skirt is never lightened into ripstop");
  // "keep the skirt pink but change the top to light blue": only the top changes
  const two = new NoKeyChat();
  await two.say("try the curtain call skirt in hot pink");
  await two.say("try the chapel top");
  r = await two.say("keep the skirt pink but change the top to light blue");
  assert.match(two.wearing(), /Curtain call skirt · base=ponte-roma\/hot-pink/);
  assert.match(two.wearing(), /Chapel top=cotton-chambray\/sky/);
  assert.doesNotMatch(r.reply, /There is no light blue/, "sky is the shop's light blue");
  r = await two.say("put the top back to the original colours");
  assert.match(two.wearing(), /Chapel top=silk-crepe-de-chine\/ivory/);
  // the parser: palettes from colours, moods and the original version
  assert.equal(understand("make it cream, caramel and chocolate")[0].do, "palette");
  assert.equal(understand("make it cream, caramel and chocolate")[0].id, "caramel");
  assert.equal(understand("I want it in hot pink, orange and yellow")[0].id, "sunset");
  assert.equal(understand("show me the original designer version")[0].do, "original");
  assert.equal(understand("the same outfit in a softer palette")[0].do, "shade");
});
