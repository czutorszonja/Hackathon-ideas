// The seamstress network (28 Dec 2026, founder's request): real distances, two names for every search (the closest, and the
// best match for the style and fabric in the same country), a personal profile for everyone, and a fitting the visitor books.
// Run from the repository root: node --test studio/tests/seamstresses.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { placeIn, placeWords, read, miles, distanceWords, tooBig } from "../js/places.js";
import { covered, layout } from "../js/seamstress-map.js";
import * as DATA from "../js/places-data.js";
import { pieces } from "../js/collective-data.js";
import { SEAMSTRESSES, STYLES, FABRICS, NEAR_MILES, fittings, outfitOf, sewing, suggest, wantsIn } from "../js/seamstresses.js";
import { FACES, FRAMES, PROFILES } from "../js/seamstress-profiles.js";
import { bookFitting, checkFitting, findSeamstress, slotFor } from "../js/fitting-room.js";
import { StudioPage } from "../js/app.js";
import { tryPiece } from "../js/collective.js";
import { PEOPLE } from "../../scripts/seamstress-photos/plan.mjs";

const MAPS = read(DATA), at = (text) => placeIn(text, MAPS);
const STUDIO = new URL("../", import.meta.url);

test("a town or a postcode is found, and the distances are the real ones", () => {
  for (const [said, name, country] of [["Leeds", "Leeds", "GB"], ["LS6", "LS6", "GB"], ["ls6 2ab", "LS6", "GB"], ["SW1A 1AA", "SW1A", "GB"], ["near Manchester", "Manchester", "GB"], ["Paris, France", "Paris", "FR"], ["Budapest", "Budapest", "HU"]]) {
    const got = at(said);
    assert.ok(got, `${said} is known`);
    assert.deepEqual([got.name, got.country], [name, country], said);
  }
  assert.equal(at("Zzqqxx"), null);
  assert.equal(at(""), null);
  // Leeds to London is about 170 miles as the crow flies, Budapest to Vienna about 214 km
  assert.ok(Math.abs(miles(at("Leeds"), at("London")) - 170) < 6);
  assert.ok(Math.abs(miles(at("Budapest"), at("Vienna")) * 1.609 - 214) < 8);
  assert.equal(distanceWords(0.2), "under a mile");
  assert.equal(distanceWords(1), "1 mile");
  assert.equal(distanceWords(10, "HU"), "16 km");
  assert.ok(at("London").others.some((o) => o.country === "CA"), "the other London is offered");
});

test("a place is the one that was meant: areas, states and countries; never a county, never a silent guess", async () => {
  for (const [said, words, country] of [
    ["Camden", "Camden", "GB"], ["Hackney", "Hackney", "GB"], ["Camden, London", "Camden, London", "GB"], ["Richmond", "Richmond", "GB"], ["Derry", "Derry", "GB"], ["Londonderry", "Londonderry", "GB"], ["Leeds West Yorkshire", "Leeds", "GB"], ["Manchester", "Manchester", "GB"],
    ["Cambridge, MA", "Cambridge, Massachusetts", "US"], ["Portland, Maine", "Portland, Maine", "US"], ["Birmingham AL", "Birmingham, Alabama", "US"], ["San Jose, California", "San Jose, California", "US"], ["London, Ontario", "London, Ontario", "CA"], ["Atlanta, Georgia", "Atlanta, Georgia", "US"],
    ["Perth", "Perth, Australia", "AU"], ["Perth, Scotland", "Perth, United Kingdom", "GB"], ["Perth, WA", "Perth, Western Australia", "AU"], ["Kingston, Jamaica", "Kingston, Jamaica", "JM"], ["Newcastle, Australia", "Newcastle, Australia", "AU"], ["Hollywood", "Los Angeles, United States", "US"],
  ]) {
    const got = at(said);
    assert.ok(got, `${said} is known`);
    assert.deepEqual([placeWords(got), got.country], [words, country], said);
    // what the box shows is found again: the same place, not its namesake
    const again = at(placeWords(got));
    assert.ok(again && miles(got, again) < 3, `${said}: "${placeWords(got)}" is the same place again (${again && placeWords(again)})`);
  }
  assert.notEqual(at("Richmond, USA").country, "GB");
  for (const said of ["M5V 2T6", "W91 X123", "Paris, Texas", "Grassington"]) assert.equal(at(said), null, `${said}: better none than a wrong one`);
  for (const said of ["France", "Essex", "Kent", "Wales", "UK", "Scotland"]) { assert.equal(at(said), null, said); assert.ok(await tooBig(said), `${said} is too big, and that is said`); }
  assert.equal(await tooBig("Leeds"), null);
  for (const [said, name] of [["Machester", "Manchester"], ["Lecds", "Leeds"], ["Camdon", "Camden"]]) { assert.equal(at(said).name, name); assert.equal(at(said).near, true, `${said}: a guess is marked, so that the page and the chat say it`); }
  assert.ok(!at("Leeds").near);
});

test("on the map nobody covers anybody: pictures, names and labels, on a desktop and on a phone", () => {
  for (const town of ["Leeds", "Manchester", "London", "E8", "Birmingham", "Bristol", "Glasgow", "Brooklyn", "Budapest", "York", "Nottingham", "Luton"]) for (const style of ["", "latex", "bridal", "denim", "tailoring"]) {
    const here = at(town), { match, list } = suggest(here, style ? wantsIn(style) : null), near = list.filter((x) => x.inPerson);
    for (const big of near.length ? [1, 1.4] : []) {
      const drawn = layout({ place: here, near, match, miles: ["GB", "US"].includes(here.country), far: (x) => distanceWords(x.miles, here.country), big });
      assert.ok(covered(drawn) < 1, `${town}, ${style || "any style"}, lettering × ${big}: ${Math.round(covered(drawn))} covered`);
      assert.equal(drawn.spots[0].who, near[0], "the tape measure runs to the closest");
    }
  }
});

test("the closest comes first, and the best match can live far away but in the same country", () => {
  const leeds = at("Leeds"), closest = suggest(leeds).closest;
  assert.equal(closest.person.name, "Ruth Calder");
  assert.ok(closest.inPerson && closest.miles < 5);
  assert.equal(suggest(leeds).match, null, "with nothing special wanted there is no best match, only the closest");
  // latex: Ruth sews no latex, Vex in London does, and says so
  const latex = suggest(leeds, wantsIn("a latex corset"));
  assert.equal(latex.closest.person.name, "Ruth Calder", "the closest is still named");
  assert.equal(latex.match.person.name, "Vex Marlowe");
  assert.ok(latex.match.miles > NEAR_MILES && !latex.match.inPerson, "further than a fitting, so a video call");
  assert.deepEqual(latex.closest.missing, ["latex"]);
  for (const place of ["Leeds", "Exeter", "Glasgow", "London"]) for (const style of ["a wedding dress in silk", "cargo trousers", "a velvet evening gown", "a tailored suit"]) {
    const here = at(place), { match, list } = suggest(here, wantsIn(style));
    assert.equal(match.person.country, "GB", `${style} near ${place}: the best match is in the same country`);
    assert.ok(match.knows.length, `${style}: the match knows it`);
    for (let i = 1; i < list.length; i++) assert.ok(list[i - 1].miles <= list[i].miles, "the list runs from close to far");
    for (const x of list) assert.ok(x.inPerson || x.person.byPost, "whoever is too far to visit sews by post");
  }
  // nobody at home does it: somebody abroad who does, by post, not somebody at home who doesn't
  for (const [town, style, who] of [["Paris", "latex", "Vex Marlowe"]]) { const { match } = suggest(at(town), wantsIn(style)); assert.equal(match.person.name, who); assert.ok(match.person.byPost); }
  // nobody within a fitting: the closest who sews by post
  const far = suggest(at("Lisbon"));
  assert.ok(far.closest && !far.closest.inPerson && far.closest.person.byPost);
});

test("everyone has a whole profile, with lettering and colours that can be read", () => {
  const light = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  assert.equal(SEAMSTRESSES.length, 35);
  assert.deepEqual(Object.keys(PROFILES).sort(), SEAMSTRESSES.map((p) => p.id).sort());
  const looks = new Set();
  for (const p of SEAMSTRESSES) {
    const v = PROFILES[p.id], at = p.name;
    assert.ok(FACES[v.face] && FRAMES.includes(v.frame), at);
    assert.ok(existsSync(new URL(`fonts/label-${v.face}.woff2`, STUDIO)), `${at}: the lettering's font`);
    assert.ok(contrast(v.paper, v.ink) >= 7 && contrast(v.paper, v.accent) >= 4.5, `${at}: words can be read on the paper`);
    looks.add([v.face, v.paper, v.accent].join());
    // a person speaking: what they do full time and on SZUGAR
    for (const [, n] of v.story.matchAll(/\b(\d+) years\b/g)) assert.equal(+n, p.years, `${at}: the story gives the same years as the line above it`);
    assert.match(`${v.story} ${v.now}`, /\bI\b|\bI’m\b|\bI’ve\b/, `${at}: in the first person`);
    assert.match(v.now, /SZUGAR/, `${at}: and how SZUGAR fits in`);
    assert.doesNotMatch(`${v.story} ${v.now} ${v.other.join(" ")}`, /\{|cloth\b|out of laziness/, at);
    assert.equal(v.sewn.length, 3);
    assert.equal(v.other.length, 3);
    // the captions name what the photographs were taken of, and the designs exist
    PEOPLE[p.id].shots.slice(1, 4).forEach((s, i) => assert.ok(v.sewn[i].ids.every((id) => s.look.some((x) => x.split("=")[0] === id)), `${at}: picture ${i + 1} shows ${v.sewn[i].title}`));
    for (const id of [...p.work, ...v.sewn.flatMap((s) => s.ids)]) assert.ok(pieces.some((q) => q.id === id), `${at}: ${id} is a design here`);
    for (const id of [...p.knows]) assert.ok(STYLES[id], id);
    for (const id of [...p.sews]) assert.ok(FABRICS[id], id);
  }
  assert.equal(looks.size, 35, "no two profiles look the same");
  const all = Object.values(PROFILES);
  for (const key of ["note", "review", "from"]) assert.equal(new Set(all.map((v) => v[key])).size, 35, `everyone has a ${key} of their own`);
  // the fabric in a caption is the one in the photograph: "vow absinthe=emerald" in the plan, "in emerald cotton velvet" in the profile
  assert.equal(PROFILES.hana.sewn[2].inFabric, "in emerald cotton velvet");
  for (const v of all) for (const s of v.sewn) assert.ok(s.inFabric === "" || (/^in [a-z]/.test(s.inFabric) && !/cloth\b/.test(s.inFabric)), s.inFabric); // two pieces in two fabrics: the caption names neither
});

test("the profiles' photographs are there, and small", () => {
  let total = 0;
  for (const p of SEAMSTRESSES) for (const url of [PROFILES[p.id].cover, PROFILES[p.id].sheet]) {
    const file = new URL(url, STUDIO);
    assert.ok(existsSync(file), `${url} is missing`);
    const size = statSync(file).size;
    total += size;
    assert.ok(size > 4000 && size < 170000, `${url}: ${size} bytes`);
    assert.equal(readFileSync(file).subarray(8, 12).toString(), "WEBP");
  }
  assert.ok(total < 4.5e6, `all of them together: ${total} bytes`);
});

test("free times are in the future, never a Sunday or a holiday, and understood in words", () => {
  const now = new Date(2026, 11, 28, 12, 0);
  for (const p of SEAMSTRESSES) {
    const free = fittings(p, now);
    assert.equal(free.length, 3, p.name);
    for (const f of free) { const d = new Date(f.id); assert.ok(d > now && d.getDay() !== 0 && !["2027-01-01"].includes(f.id.slice(0, 10)), `${p.name}: ${f.said}`); }
    assert.equal(slotFor(p, "", now).id, free[0].id);
    assert.equal(slotFor(p, "the first one", now).id, free[0].id);
    for (const f of free) { assert.equal(slotFor(p, f.said, now).id, f.id); assert.equal(slotFor(p, f.id, now).id, f.id); }
    assert.equal(slotFor(p, "at 3:07", now), null, "a time that isn't free is not booked");
  }
});

test("a day and a time in words: the free one that was meant, or none", () => {
  const now = new Date(2026, 11, 29, 9, 0), months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const nth = (d) => `${d}${d % 100 > 10 && d % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][d % 10] || "th"}`;
  for (const p of SEAMSTRESSES) {
    const free = fittings(p, now);
    for (const f of free) {
      const d = new Date(f.id), only = free.filter((x) => x.id.slice(0, 10) === f.id.slice(0, 10)).length === 1, weekday = free.filter((x) => new Date(x.id).getDay() === d.getDay()).length === 1;
      if (only) for (const said of [`${months[d.getMonth()]} ${nth(d.getDate())}`, `the ${nth(d.getDate())} of ${months[d.getMonth()]}`, `${d.getDate()} ${months[d.getMonth()]}`]) assert.equal(slotFor(p, said, now)?.id, f.id, `${p.name}, "${said}"`);
      if (weekday) assert.equal(slotFor(p, `next ${days[d.getDay()]}`, now)?.id, f.id, `${p.name}, next ${days[d.getDay()]}`);
    }
    assert.equal(slotFor(p, "the second one", now).id, free[1].id);
    for (const said of ["Sunday", "the 25th of December", "at 3 in the morning"]) assert.equal(slotFor(p, said, now), null, `${p.name}: "${said}" is not a free time, and is not booked`);
    // a time offered yesterday is still there today
    const tomorrow = new Date(2026, 11, 30, 0, 1), left = free.filter((f) => new Date(f.id) > new Date(2026, 11, 31));
    for (const f of left) assert.ok(fittings(p, tomorrow).some((x) => x.id === f.id), `${p.name}: ${f.said} is still free the day after`);
  }
});

test("an outfit asks for its own style and fabric, and the seamstress for her own hours", () => {
  const page = new StudioPage();
  page.startBare();
  assert.equal(outfitOf(page), null, "a bare mannequin asks for nothing");
  tryPiece(page, "axis");
  const o = outfitOf(page);
  assert.ok(o.wants.fabrics.includes("latex") || o.wants.styles.length, JSON.stringify(o.wants));
  const vex = SEAMSTRESSES.find((p) => p.id === "vex"), ruth = SEAMSTRESSES.find((p) => p.id === "ruth");
  const a = sewing(vex, o.pieces), b = sewing(ruth, o.pieces);
  assert.equal(a.hours, b.hours, "the same outfit takes the same hours");
  assert.equal(a.pounds, Math.round(a.hours * vex.rate));
  assert.equal(sewing(vex, []), null);
});

test("the agents' tools say the same as the page, and book only what exists", async () => {
  const page = new StudioPage();
  page.startBare();
  const got = await findSeamstress(page, { near: "Leeds", style: "latex" });
  assert.equal(got.ok, true);
  assert.equal(got.closest.name, "Ruth Calder");
  assert.equal(got.bestMatch.name, "Vex Marlowe");
  assert.deepEqual(got.closest.doesNotSew, [FABRICS.latex]);
  assert.equal((await findSeamstress(page, { near: "Zzqqxx" })).ok, false, "an unknown place is said, not guessed");
  assert.equal(checkFitting(page, { seamstress: "Nobody Atall" }).ok, false);
  const plan = checkFitting(page, { seamstress: "Ruth Calder", time: "first" });
  assert.equal(plan.ok, true);
  assert.match(plan.price, /Nothing is paid here/);
  assert.equal(checkFitting(page, { seamstress: "Ruth Calder", time: "03:07" }).ok, false);
  // with no storage (as here, outside a browser) it says so instead of saying "booked"
  assert.equal(bookFitting(page, { seamstress: "Ruth Calder" }).ok, typeof localStorage !== "undefined");
});
