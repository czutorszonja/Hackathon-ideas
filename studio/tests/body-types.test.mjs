// The mannequin sized from the visitor's own words: "UK 14, pear, small bust but a big bottom".
// The words (js/body-types.js), the page (describeBody), the agent's tool and the chat without a key.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bodyIn, figureFor, sayBody, tipsFor, SHAPE_IDS, SHAPES, TRAIT_IDS } from "../js/body-types.js";
import { StudioPage } from "../js/app.js";
import { SiteActions } from "../site-actions.js";
import { mannequinProfile } from "../js/mannequin.js";
import { NoKeyChat } from "./helpers/no-key-chat.mjs";

const said = (text, chat = true) => { const b = bodyIn(text, { chat }); return b && [b.uk, b.shape, ...b.traits.map((t) => t.id)]; };
const page = () => { const p = new StudioPage({ savedStores: [] }); p.loadSample("capsule"); return p; };
const profileOf = (p) => mannequinProfile({ ...p.measurements, heightCm: p.measurements.height, ...p.figure, heelCm: 0 });

test("a size, a shape and parts of the body are read from ordinary sentences", () => {
  const cases = [
    ["my size is UK 14 and I'm looking for a top, I've got an apple shape", [14, "apple"]],
    ["I'm a UK 14, hourglass shape", [14, "hourglass"]],
    ["rectangular shape body type", [null, "rectangle"]],
    ["I have a small breast but big bottom", [null, null, "small-bust", "full-bottom"]],
    ["I'm an upside down triangle, size 12", [12, "inverted-triangle"]],
    ["pear shaped, EU 42", [14, "pear"]],
    ["US 10 with broad shoulders and slim legs", [14, null, "broad-shoulders", "slim-legs"]],
    ["petite, size 8", [8, null, "petite"]],
  ];
  for (const [text, want] of cases) assert.deepEqual(said(text), want, text);
});

test("words about a garment or a colour are not read as the visitor's body", () => {
  for (const text of ["show me wide legs", "a small waist skirt", "I want a pear green skirt", "an apple print top", "long sleeves please", "make the legs slimmer", "trousers with a high waist"]) assert.equal(bodyIn(text, { chat: true }), null, text);
});

test("each shape differs from the size chart where that shape does, and the mannequin shows it", () => {
  const at = (say) => { const p = page(); assert.ok(p.describeBody(say).ok, say); return p; };
  const plain = at("UK 14").measurements, m = Object.fromEntries(SHAPE_IDS.map((id) => [id, at(`UK 14, ${SHAPES[id].label}`)]));
  assert.ok(m.pear.measurements.hip > plain.hip && m.pear.measurements.bust < plain.bust, "pear: hips over the chart, bust under it");
  assert.ok(m.apple.measurements.waist > plain.waist + 5, "apple: a fuller waist");
  assert.ok(m.hourglass.measurements.waist < plain.waist - 3 && m.hourglass.measurements.bust >= plain.bust, "hourglass: a small waist");
  assert.ok(m.rectangle.measurements.hip - m.rectangle.measurements.waist < plain.hip - plain.waist, "rectangle: less between waist and hips");
  assert.ok(m["inverted-triangle"].measurements.hip < plain.hip && m["inverted-triangle"].figure.shoulders > 0, "inverted triangle: broad shoulders, narrow hips");
  // the figure itself, not only its girths: a fuller seat reaches farther back, a round tummy farther forward
  const reach = (p, mark, deg) => { const q = profileOf(p); return q.radiusAt(q[mark], (deg * Math.PI) / 180); };
  assert.ok(reach(at("UK 14, big bottom"), "hipY", -90) > reach(at("UK 14, small bottom"), "hipY", -90) + 1);
  assert.ok(reach(at("UK 14, round tummy"), "waistY", 90) > reach(at("UK 14, flat tummy"), "waistY", 90) + 0.5);
  assert.ok(reach(at("UK 14, big bust"), "bustY", 90) > reach(at("UK 14, small bust"), "bustY", 90) + 0.8);
});

test("a full bust is round, not a cone, and the chest above it has no ledge", () => {
  // (its base used to keep one height, so a fuller bust could only stand further out: a point, from UK 10 up)
  for (const say of ["UK 10, full bust", "UK 14, hourglass, full bust", "UK 18, hourglass, full bust", "UK 22", "UK 26, apple, full bust"]) {
    const p = page(); assert.ok(p.describeBody(say).ok, say); const q = profileOf(p), front = (y) => Math.max(...q.torsoSectionAt(y).map(([, z]) => z));
    let apex = q.bustY, most = front(apex); for (let y = q.bustY - 3; y < q.armpitY; y += 0.25) if (front(y) > most) { most = front(y); apex = y; }
    const out = most - front(q.underbustY - 5), fall = most - front(apex - 4);
    if (out > 3) assert.ok(fall < 0.45 * out, `${say}: 4 cm below its fullest point it has fallen in ${fall.toFixed(1)} of ${out.toFixed(1)} cm`);
    for (let d = 0; d < 13; d++) { const step = front(apex + d) - front(apex + d + 2); assert.ok(step < 2.1, `${say}: the chest falls back ${step.toFixed(1)} cm in 2 cm, ${d} cm above the bust`); }
  }
});

test("the figure is an estimate and says so; a figure the visitor measured always wins", () => {
  const p = page(), r = p.describeBody("UK 14, pear, small bust but a big bottom");
  assert.ok(r.ok);
  assert.match(r.said, /UK 14, pear shape, small bust, full bottom/);
  assert.match(r.note, /^Estimated from .*A tape measure is closer/);
  assert.equal(p.measurementSource, "described");
  assert.equal(p.getState().figure.estimated, true);
  assert.equal(p.hasMeasured(), false, "nobody has measured anything yet: no order on an estimate");
  assert.ok(p.setMeasurements({ waist: 80 }).ok);
  assert.equal(p.measurements.waist, 80);
  assert.ok(p.describeBody("and broad shoulders").ok);
  assert.equal(p.measurements.waist, 80, "words that say nothing of the waist leave a measured one alone");
  assert.ok(p.body.traits.some((t) => t.id === "small-bust") && p.body.traits.some((t) => t.id === "broad-shoulders"), "words add to what was said before");
  const all = page(); assert.ok(all.describeBody("pear shape, bust 92, waist 74, hips 104").ok);
  assert.deepEqual([all.measurements.bust, all.measurements.waist, all.measurements.hip], [92, 74, 104]);
  assert.equal(all.hasMeasured(), true);
});

test("the outfit stays on the new figure, undo and a reload keep it, and the sample figure is one step back", () => {
  const p = page(), wearing = p.modules.map((m) => m.uid).join(","), start = { ...p.measurements };
  assert.ok(p.describeBody("UK 18, hourglass").ok);
  assert.equal(p.modules.map((m) => m.uid).join(","), wearing);
  const again = new StudioPage({ savedStores: [] }); assert.ok(again.restore(JSON.parse(JSON.stringify(p.snapshot()))).ok);
  assert.deepEqual(again.measurements, p.measurements);
  assert.deepEqual(again.figure, p.figure);
  assert.equal(again.getState().figure.said, p.getState().figure.said);
  assert.ok(p.describeBody("back to the sample figure").ok);
  assert.deepEqual({ ...p.measurements }, start, "with the sample figure's own arm");
  assert.equal(p.body, null);
  // what a reload is given is checked like anything else
  const bad = p.snapshot(); bad.body = { uk: 999, shape: "<b>", traits: [{ id: "nope" }] };
  const q = new StudioPage({ savedStores: [] }); assert.ok(q.restore(JSON.parse(JSON.stringify(bad))).ok); assert.equal(q.body, null);
});

test("a size outside the chart, or words with no figure in them, are answered, not guessed", () => {
  assert.match(page().describeBody("UK 34").reason, /outside the size chart .*centimetres/);
  const r = page().describeBody("lovely weather"); assert.equal(r.ok, false);
  for (const id of [...SHAPE_IDS, ...TRAIT_IDS]) assert.ok(r.reason.includes(id), id);
  assert.match(page().describeBody("UK 12 with long legs").note, /no setting for long legs/);
});

test("every size and shape together gives a figure the cutting room can draft for", () => {
  for (let uk = 4; uk <= 26; uk += 2) for (const id of SHAPE_IDS) {
    const p = page(), r = p.describeBody({ uk, shape: id, traits: [] });
    assert.ok(r.ok, `UK ${uk} ${id}: ${r.reason}`); assert.equal(p.modules.length, 2, `UK ${uk} ${id}: ${r.note}`);
    assert.ok(tipsFor(p.body).length > 0 && !/hide|flatter|problem|disguise|slimming/i.test(tipsFor(p.body).join(" ")), "tips are options, never a judgement");
  }
  assert.ok(figureFor({ uk: 14, shape: null, traits: [], measured: {} }).measurements.bust > 0);
  assert.equal(sayBody({ uk: 14, said: "UK 14", shape: "pear", traits: [] }), "UK 14, pear shape");
});

test("the agent sizes the mannequin through set_measurements, in the visitor's words or in centimetres", async () => {
  const p = page(), api = SiteActions.tools(p), t = api.set_measurements;
  assert.equal(t.inputSchema.properties.body.type, "string");
  assert.match(t.description, /size, body shape or figures/);
  const r = await t.execute({ body: "UK 14, apple, big bust" });
  assert.equal(r.ok, true); assert.match(r.said, /UK 14, apple shape, full bust/); assert.ok(r.tips.length);
  const both = await t.execute({ body: "pear", height: 160 });
  assert.equal(both.ok, true); assert.equal(p.measurements.height, 160);
  assert.equal((await t.execute({ bust: 95 })).ok, true); assert.equal(p.measurements.bust, 95);
  assert.equal((await t.execute({ body: "nothing like that" })).ok, false);
});

test("without a key the chat does the same: the figure first, then the clothes asked for in the same breath", async () => {
  const chat = new NoKeyChat(), r = await chat.say("My size is UK 14 and I have an apple shape, I'm looking for an evening dress");
  assert.equal(r.calls[0][0], "set_measurements"); assert.match(r.calls[0][1].body, /UK 14, apple/);
  assert.match(r.reply, /UK 14, apple shape/); assert.equal(chat.page.body.shape, "apple");
  assert.ok(r.calls.length > 1, "and the dress"); assert.notEqual(chat.wearing(), "Crew top=wool-crepe/pearl + Mini=wool-crepe/ink");
  const then = await chat.say("actually I have a small breast but a big bottom");
  assert.match(then.reply, /small bust/); assert.equal(chat.page.body.uk, 14, "the size said before still holds");
  const back = await chat.say("back to the sample figure"); assert.match(back.reply, /sample figure/i); assert.equal(chat.page.measurementSource, "starter");
});

test("the design guide carries the body notes when a figure was described, or the wish names one", async () => {
  const ids = async (p, request) => (await p.startDesign({ mode: "create", request })).guide.notes.map((n) => n.id);
  const p = page(); assert.ok(!(await ids(p, "a plain top")).includes("body"));
  assert.ok((await ids(p, "a top for a pear shape")).includes("body"));
  assert.ok(p.describeBody("UK 14, apple").ok); assert.ok((await ids(p, "a plain top")).includes("body"));
});
