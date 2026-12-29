// What a visitor without an AI key says about the seamstresses, and what the chat does with it: the real page and
// the real script (helpers/no-key-chat.mjs). Everyday wishes about the clothes must not end up here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { NoKeyChat } from "./helpers/no-key-chat.mjs";

const first = async (t) => new NoKeyChat().say(t);
/** The answer to `t` after "Who can sew this near Leeds?", and the booking it asked for. */
async function then(t) {
  const c = new NoKeyChat();
  await c.say("Who can sew this near Leeds?");
  const r = await c.say(t);
  return { reply: r.reply, booking: (r.inside.find(([name]) => name === "book_fitting") || [])[1] || null, page: r.calls.some(([, a]) => a.page === "seamstresses") };
}

test("asked in their own words, the fitting room looks", async () => {
  for (const [said, place, who] of [
    ["who can sew a wedding dress near Glasgow", "Glasgow, for bridal wear", "Isla Drummond"], ["Who can sew a corset near Brooklyn?", "Brooklyn, United States, for corsets", "Renée Baptiste"],
    ["find a seamstress who can do embroidery near Leeds", "Leeds, for embroidery", "Ruth Calder"], ["I need a seemstress in Manchester", "Manchester", "Dele Adeyemi"], ["Do you have tailors in Birmingham?", "Birmingham", "Sana Mirza"],
    ["Who can sew a latex corset near Leeds?", "Leeds, for corsets and latex", "Vex Marlowe"], ["I want it made in Leeds", "Leeds", "Ruth Calder"], ["who can sew this in red near Leeds", "Leeds", "Ruth Calder"],
  ]) {
    const { reply } = await first(said);
    assert.match(reply, new RegExp(`Near ${place}`), said);
    assert.ok(reply.includes(who), `${said}: ${reply}`);
    assert.match(reply, /The seamstresses are made up for this demo\./, "every answer says so");
  }
  for (const said of ["who sews corsets?", "find a seamstress", "book a fitting"]) assert.match((await first(said)).reply, /^Where are you\?/, said);
  assert.match((await first("find me a seamstress in France")).reply, /“France” is too big/);
  assert.match((await first("who can sew this near Perth")).reply, /^Near Perth, Australia: Another Perth\? Say “Perth, United Kingdom”/);
  assert.match((await first("who can sew this near Camdon")).reply, /I read “Camdon” as Camden/, "a guess is said aloud");
  assert.doesNotMatch((await first("who can sew this?")).reply, /stays in your browser/, "a town typed here goes with the message");
});

test("two wishes in one message are both done", async () => {
  const c = new NoKeyChat(), a = await c.say("find me a seamstress in Bristol and make the top red");
  assert.match(a.reply, /crew top is now in cherry[\s\S]*Nell Ashworth/);
  const b = await first("Design me a flared skirt in emerald velvet with gold embroidery and find me a seamstress near York");
  assert.match(b.reply, /flared skirt[\s\S]*Near York/i);
});

test("a wish about the clothes is never sent to the seamstresses", async () => {
  for (const [said, re] of [
    ["I have a meeting on Friday, what should I wear?", /look for that/], ["I want it made in red", /cherry/], ["can you make this for me in blue?", /sky/], ["I want this made in emerald velvet", /emerald cotton velvet/],
    ["I need it made longer", /Knee length/], ["a tailor-made suit", /look for that/], ["get it made in a size 14", /UK 14/], ["find me a real tailored jacket", /closest|try it on/], ["is it real silk?", /fibre/],
  ]) {
    const { reply } = await first(said);
    assert.match(reply, re, said);
    assert.doesNotMatch(reply, /Where are you|seamstress/i, said);
  }
});

test("are they real: the chat says no", async () => {
  for (const said of ["are the seamstresses real?", "are your seamstresses vetted?"]) assert.match((await first(said)).reply, /^No\. .*made up for this demo\. The towns and the distances are real/, said);
  for (const said of ["is Ruth real?", "are these people real?", "are the reviews real?", "did you make them up? are they fake?"]) assert.match((await then(said)).reply, /^No\. .*made up/, said);
});

test("no is no, and a question is not a booking", async () => {
  for (const said of ["I don't want to book Ruth", "no don't book her", "don't book anything", "I'm not ready to book yet", "not Ruth", "I don't like Ruth", "Ruth is too expensive"]) {
    const { reply, booking } = await then(said);
    assert.equal(booking, null, said);
    assert.match(reply, /won’t book anything/, said);
  }
  for (const said of ["how do I book?", "do I have to book?", "is it free to book?"]) {
    const { reply, booking } = await then(said);
    assert.equal(booking, null, said);
    assert.match(reply, /nothing is booked without your yes/, said);
  }
  assert.match((await then("book Sarah")).reply, /Nobody called Sarah/);
  assert.match((await then("book everyone")).reply, /One person at a time/);
  assert.equal((await then("no, book Imogen")).booking.seamstress, "Imogen Vale", "what comes after the no counts");
});

test("a booking carries the day that was said", async () => {
  for (const [said, time] of [["book Ruth", ""], ["book the closest one", ""], ["book Ruth on January 2nd", "January 2nd"], ["book Ruth next Friday", "next Friday"], ["book Ruth on the 6th at 2pm", "the 6th at 2pm"], ["book Ruth tomorrow", "tomorrow"], ["Can I book her for Monday?", "Monday"], ["Friday", "Friday"]]) assert.deepEqual((await then(said)).booking, { seamstress: "Ruth Calder", time }, said);
  assert.match((await then("book Ruth on the 25th of December")).reply, /^Nothing is booked\. Ruth Calder is not free then\. Free: /);
});

test("questions about the person named are answered about them", async () => {
  for (const [said, re] of [
    ["what is her home address?", /You see a town, never an address/], ["how do I contact her?", /never an address, a phone number or an email/], ["when is she free?", /^Ruth Calder is free on /], ["what does she charge?", /£16 an hour/],
    ["does she do latex?", /doesn’t list latex/], ["can Ruth sew velvet?", /^Yes, Ruth does velvet/], ["how far is she?", /works in Leeds/],
  ]) assert.match((await then(said)).reply, re, said);
  for (const said of ["show me her work", "who else?", "can you cancel my booking"]) assert.ok((await then(said)).page, said);
  for (const said of ["cancel my fitting", "open the seamstresses page", "show me Ruth Calder's profile"]) assert.ok((await first(said)).calls.some(([, a]) => a.page === "seamstresses"), said);
});

test("the chat knows what the site has now", async () => {
  assert.match((await first("how many agents are there?")).reply, /^Four agents.*fitting room finds a seamstress/);
  assert.match((await first("help")).reply, /find a seamstress/);
  for (const said of ["what is a tech pack?", "give me the tech pack", "how much does the tech pack cost?"]) assert.match((await first(said)).reply, /^The tech pack is one PDF/, said);
});

test("the outfit is named in full: the visitor's own design first, then the marketplace pieces, then the studio's own", async () => {
  const own = new NoKeyChat({ bare: true });
  await own.say("Design me a flared skirt in emerald velvet with gold embroidery");
  assert.equal(own.page.outfitName(), "Flared skirt");
  await own.say("Find me the best matching pieces");
  assert.match(own.page.outfitName(), /^Flared skirt \+ \S/, "the skirt they designed is not dropped from the name");
  const worn = new Set(own.page.modules.map((m) => own.page.nameOf(m).split(" · ")[0]));
  assert.deepEqual(new Set(own.page.outfitName().split(" + ")), worn, "everything on the mannequin, once");
  await own.say("Who can sew this near Manchester?");
  assert.equal((await import("../js/seamstresses.js")).outfitOf(own.page).name, own.page.outfitName(), "a booking says the same");

  const dress = new NoKeyChat({ bare: true });
  await dress.say("design me a sun goddess dress in gold"); await dress.say("wear the Rose puff sleeves");
  assert.equal(dress.page.outfitName(), "Sun goddess dress + Rose puff sleeves", "a whole look keeps its own name");

  const sample = new NoKeyChat();
  await sample.say("wear the Icebreak top");
  assert.equal(sample.page.outfitName(), "Icebreak top + Mini");
});
