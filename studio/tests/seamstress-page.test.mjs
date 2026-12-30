// The Seamstresses page in a browser (28 Dec 2026, founder's request): a town in, two people out; every profile opens as the
// person's own page, not as a marketplace listing; a fitting is booked and cancelled; it fits every screen.
// Run from the repository root: node --test studio/tests/seamstress-page.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { PROFILES } from "../js/seamstress-profiles.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "http://127.0.0.1:8299/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2" };
let browser = null;
try { browser = await createRequire(import.meta.url)("playwright").chromium.launch(); } catch { /* not installed */ }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

async function open(width, height, hash = "#seamstresses") {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 900, hasTouch: width < 900, reducedMotion: "reduce" }), asked = [], errors = [];
  await context.route(/.*/, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin + "/" !== BASE) { asked.push(url.href); return route.abort(); }
    const file = path.join(ROOT, decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html");
    try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" }); } catch { errors.push(url.pathname); await route.fulfill({ status: 404, body: "" }); }
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE + hash);
  if (hash === "#seamstresses") await page.waitForSelector("#sm-grid article", { timeout: 20000 });
  return { context, page, asked, errors };
}
const look = async (page, near, want = "") => { if (want) await page.selectOption("#sm-for", want); await page.fill("#sm-near", near); await page.locator("#sm-find [type=submit]").click(); await page.waitForSelector("#sm-found:not([hidden]) article"); };
const leads = (page) => page.evaluate(() => [...document.querySelectorAll("#sm-found article")].map((a) => [a.querySelector(".sm-tag").textContent, a.querySelector(".sm-who").textContent]));

test("a town in, the closest and the best match out, and nothing leaves the browser", { skip, timeout: 60000 }, async () => {
  const { context, page, asked, errors } = await open(1440, 900);
  await look(page, "LS6");
  assert.deepEqual((await leads(page))[0], ["Closest to you", "Ruth Calder"]);
  await look(page, "Leeds", "latex");
  assert.deepEqual(await leads(page), [["Closest to you", "Ruth Calder"], ["Best match for the style", "Vex Marlowe"]]);
  assert.match(await page.textContent("#sm-first"), /Doesn’t sew latex/);
  assert.ok(await page.locator("#sm-map .tape").count(), "a tape measure runs to the closest");
  // the map says what is going on: who is near and how far, where the circle ends, and that the best match sews by post
  await page.waitForSelector("#sm-map .towns text");
  const map = await page.evaluate(() => { const m = document.getElementById("sm-map"), all = (s) => [...m.querySelectorAll(s)].map((e) => e.textContent); return { names: all(".pin-name"), far: all(".pin-far"), photos: m.querySelectorAll(".pin image").length, tags: all(".pin-tag text"), rings: all(".ring-word"), arrow: m.querySelectorAll(".post-tip").length, key: m.querySelector(".sm-key").textContent, towns: all(".towns text"), said: m.querySelector("svg").getAttribute("aria-label") }; });
  assert.ok(map.names.includes("Ruth") && map.names.includes("Vex") && map.names.length >= 3, map.names.join());
  assert.equal(map.photos, map.names.length, "each person has a photograph of their work");
  assert.ok(map.far.every((f) => /mile/.test(f)) && map.rings.includes("40 miles"), map.far.concat(map.rings).join());
  assert.deepEqual([map.tags, map.arrow], [["Closest", "Best match"], 1]);
  assert.match(map.key, /Inside the circle you can visit.*Outside it, they sew by post/);
  assert.match(map.said, /The closest is Ruth Calder.*Vex Marlowe.*by post/);
  assert.ok(map.towns.length >= 3, "real towns for bearings");
  await page.locator("#sm-map .pin", { hasText: "Ruth" }).locator(".pin-name").click();
  assert.equal(await page.textContent("#sm-name"), "Ruth Calder", "a photograph on the map opens the profile");
  await page.locator("#sm-profile .mk-close").click();
  await page.fill("#sm-near", "Zzqqxx");
  await page.locator("#sm-find [type=submit]").click();
  await page.waitForFunction(() => /don’t know/.test(document.getElementById("sm-said").textContent));
  assert.ok(await page.locator("#sm-found").isHidden(), "and nobody is measured from the last town");
  // the box keeps enough to find the same place again
  await look(page, "Perth, Scotland");
  const perth = await leads(page);
  assert.equal(await page.inputValue("#sm-near"), "Perth, United Kingdom");
  await page.locator("#sm-find [type=submit]").click();
  assert.deepEqual(await leads(page), perth);
  await look(page, "Machester");
  assert.match(await page.textContent("#sm-said"), /I read “Machester” as Manchester/);
  assert.deepEqual(asked, [], "the place is not sent anywhere");
  assert.deepEqual(errors, []);
  await context.close();
});

test("a profile is the person's own page: their colours, lettering, room, story, SZUGAR work and other work", { skip, timeout: 60000 }, async () => {
  const { context, page, errors } = await open(1440, 900);
  await page.locator("#sm-all").click();
  assert.equal(await page.locator("#sm-grid article").count(), 35);
  const seen = new Set();
  for (const [id, name] of [["ada", "Ada Moreau"], ["vex", "Vex Marlowe"], ["clem", "Clémence Aubry"], ["dele", "Dele Adeyemi"], ["dora", "Dóra"]]) {
    await page.locator("#sm-grid article", { hasText: name }).locator(".sm-open").click();
    const p = await page.evaluate(() => {
      const d = document.getElementById("sm-profile"), css = getComputedStyle(d);
      return { open: d.open, paper: css.backgroundColor, face: getComputedStyle(d.querySelector("#sm-name")).fontFamily, town: d.querySelector("#sm-town").textContent, note: d.querySelector(".sm-note").textContent, review: d.querySelector("#sm-review").textContent, captions: [...d.querySelectorAll("#sm-work figcaption")].map((c) => c.textContent), cover: d.querySelector("#sm-cover img").getAttribute("src"), story: d.querySelector("#sm-story").textContent, heads: [...d.querySelectorAll("h3")].map((h) => h.textContent), sewn: d.querySelectorAll("#sm-work figure").length, other: d.querySelectorAll("#sm-other figure").length, sheets: d.querySelectorAll(".mk-image").length, facts: d.querySelector("#sm-where").textContent };
    });
    assert.ok(p.open);
    assert.equal(p.cover, PROFILES[id].cover);
    assert.equal(p.story, `${PROFILES[id].story} ${PROFILES[id].now}`);
    assert.ok(p.town.length > 2 && p.note === PROFILES[id].note, `${name}: where they are, and a line on the photograph of their room`);
    assert.equal(p.review, `“${PROFILES[id].review}”${PROFILES[id].from}`, "what somebody they sewed for says");
    assert.deepEqual(p.captions, PROFILES[id].sewn.map((s) => `${s.title} ${s.inFabric}`.trim()), "each picture says what it is and its fabric");
    assert.ok(p.heads.includes("Sewn for SZUGAR") && p.heads.includes("My other work"), p.heads.join());
    assert.deepEqual([p.sewn, p.other, p.sheets], [3, 3, 0], `${name}: three and three, and no marketplace picture`);
    assert.match(p.facts, /^\d+ years sewing · \d+ pieces sewn here/);
    seen.add(p.paper + p.face);
    await page.locator("#sm-profile .mk-close").click();
  }
  assert.equal(seen.size, 5, "five people, five different pages");
  assert.deepEqual(errors, []);
  await context.close();
});

test("a fitting is booked, changed and cancelled, and stays on this browser", { skip, timeout: 60000 }, async () => {
  const { context, page, asked } = await open(1440, 900);
  await look(page, "Leeds");
  await page.locator("#sm-first .sm-go").click();
  assert.match(await page.textContent("#sm-times legend"), /A fitting at Ruth’s, to measure you/);
  await page.locator("#sm-times label").nth(1).click();
  const when = await page.locator("#sm-times label").nth(1).textContent();
  await page.locator("#sm-book button").click();
  assert.equal(await page.textContent("#sm-msg"), `Booked: ${when} with Ruth Calder. This is a demo, so nobody was contacted.`);
  assert.equal(await page.textContent("#sm-book button"), "Change the fitting");
  await page.locator("#sm-profile .mk-close").click();
  assert.match(await page.textContent("#sm-booked"), new RegExp(`Your fitting: ${when} with Ruth Calder`));
  await page.reload();
  await page.waitForSelector("#sm-booked:not([hidden])");
  await page.locator("#sm-booked button").click();
  assert.equal(await page.locator("#sm-booked").isHidden(), true);
  assert.deepEqual(asked, []);
  await context.close();
});

test("the page and a profile fit every screen", { skip, timeout: 90000 }, async () => {
  for (const [w, h] of [[1440, 900], [1024, 768], [844, 390], [390, 844], [360, 640]]) {
    const { context, page } = await open(w, h), at = `${w}x${h}`;
    await look(page, "London", "bridal");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, `${at}: nothing off the side`);
    await page.locator("#sm-first .sm-go").click();
    const d = await page.evaluate(() => { const box = document.getElementById("sm-profile"), r = box.getBoundingClientRect(), x = box.querySelector(".mk-close").getBoundingClientRect(), n = box.querySelector("#sm-name").getBoundingClientRect(); return { over: box.scrollWidth - box.clientWidth, left: r.left, right: r.right, close: [x.top, x.right, x.width], name: [n.left, n.right] }; });
    assert.ok(d.over <= 0 && d.left >= -1 && d.right <= w + 1, `${at}: the profile fits (${JSON.stringify(d)})`);
    assert.ok(d.close[0] >= 0 && d.close[1] <= w && d.close[2] >= 40, `${at}: it can be closed (${d.close})`);
    assert.ok(d.name[0] >= 0 && d.name[1] <= w, `${at}: the name label is inside (${d.name})`);
    await page.evaluate(() => { document.getElementById("sm-profile").scrollTop = 600; });
    assert.ok(await page.evaluate(() => { const x = document.querySelector("#sm-profile .mk-close").getBoundingClientRect(); return x.top >= -1 && x.bottom <= innerHeight; }), `${at}: and still after scrolling`);
    await context.close();
  }
});

/** Three pictures somebody could send, from the site's own media. */
const WORK = ["ruth", "vex", "joan"].map((id) => path.join(ROOT, `media/seamstresses/${id}.webp`));
async function apply(page, name, files = WORK, refs = "") {
  await page.locator("#sm-join").click();
  assert.ok(await page.locator("#sm-sent").isHidden(), "it opens on the form");
  for (const [key, value] of [["name", name], ["town", "York"], ["says", "Linen, and nothing else."]]) await page.fill(`#sm-form [name=${key}]`, value);
  await page.locator("#sm-form [data-of=sews] label").first().click();
  if (refs) await page.fill("#sm-form [name=refs]", refs);
  if (files.length) {
    await page.setInputFiles("#sm-form [name=photos]", files);
    await page.waitForFunction((n) => document.querySelectorAll("#sm-shots img").length === n, Math.min(6, files.length));
  }
  await page.locator("#sm-form [type=submit]").click();
}

test("somebody applies with pictures, waits for a quality check, and has a profile after the yes; every step says it is a demo", { skip, timeout: 90000 }, async () => {
  for (const [width, height] of [[1280, 800], [390, 780], [844, 390]]) {
    const at = `${width} × ${height}`, { context, page, asked, errors } = await open(width, height);
    const mine = page.locator("#seamstresses article", { hasText: "Test Person" }), row = page.locator("#sm-waiting .mk-wait");
    assert.ok(await page.locator("#sm-waiting").isHidden(), "nothing waits, nothing is shown");
    // without a picture there is nothing to check
    await apply(page, "Test Person", []);
    assert.ok(await page.locator("#sm-sent").isHidden(), `${at}: pictures are needed`);
    await page.locator("#sm-new .mk-close").click();
    await apply(page, "Test Person", WORK, "The bridal shop on the corner");
    await page.waitForSelector("#sm-sent:not([hidden])");
    const d = await page.evaluate(() => {
      const box = document.getElementById("sm-new");
      return { title: document.activeElement.textContent, step: box.querySelector("[aria-current=step]").textContent, tag: box.querySelector("#sm-sent .mk-demo-tag").getBoundingClientRect().bottom <= innerHeight, says: box.querySelector(".mk-demo").textContent, yes: document.getElementById("sm-approve").textContent, form: getComputedStyle(document.getElementById("sm-form")).display, wide: box.scrollWidth - box.clientWidth, over: box.scrollHeight - box.clientHeight };
    });
    assert.equal(d.title, "Waiting for a quality check Demo"); assert.equal(d.step, "Quality check"); assert.equal(d.form, "none");
    assert.ok(d.tag, `${at}: the word Demo is in sight`);
    assert.match(d.says, /This is a demo: nobody reviews it here/); assert.match(d.yes, /\(demo\)/);
    assert.ok(d.wide <= 1 && d.over <= 1, `${at}: it fits (${d.wide}, ${d.over})`);
    // left waiting, it is there after a reload, on nobody's list, and the agents' tools do not find it
    await page.click("#sm-leave");
    await page.reload();
    await row.waitFor();
    assert.match(await row.textContent(), /Test Person.*3 pictures of your work · with references.*Waiting for a quality check.*Demo/);
    assert.equal(await mine.count(), 0, `${at}: no profile yet`);
    assert.equal(await page.evaluate(async () => (await import("/js/seamstresses.js")).named("Test Person")), null);
    // the yes opens the profile, with their own pictures and nobody else's
    await page.getByRole("button", { name: "Approve Test Person (demo)" }).click();
    await page.waitForFunction(() => document.getElementById("sm-profile").open);
    assert.equal(await page.textContent("#sm-name"), "Test Person");
    assert.doesNotMatch(await page.textContent("#sm-profile"), /bridal shop/, "references are for the check, never on the profile");
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify(localStorage)), /bridal shop/, "and are not kept after it");
    assert.equal(await page.locator("#sm-profile .sm-album:not([hidden])").count(), 1);
    assert.deepEqual(await page.locator("#sm-other img").evaluateAll((l) => l.map((i) => i.src.slice(0, 11))), ["data:image/", "data:image/", "data:image/"]);
    assert.ok(await page.locator("#sm-book").isHidden(), "nobody books themselves");
    await page.locator("#sm-profile .mk-close").click();
    assert.match(await page.textContent("#sm-said"), /Approved \(demo\)\. Your profile is on this page, in this browser only\./);
    assert.ok(await page.locator("#sm-waiting").isHidden());
    // from their own town they are first in the list, and never one of the two suggestions
    assert.ok(!(await leads(page)).some(([, name]) => name === "Test Person"));
    assert.match(await page.locator("#sm-grid article").first().textContent(), /Test Person/);
    await page.locator("#sm-grid article").first().locator(".sm-open").click();
    await page.locator("#sm-own button").click();
    assert.equal(await page.locator("#sm-profile").evaluate((x) => x.open), false);
    assert.equal(await mine.count(), 0, "gone, from the page");
    await page.reload();
    await page.waitForSelector("#sm-grid article");
    assert.equal(await mine.count(), 0, "and from this browser");
    if (width > 900) { // an application is taken back, after it asks once more; six pictures at most
      await apply(page, "Second Person", [...WORK, ...WORK, ...WORK]);
      await page.waitForSelector("#sm-sent:not([hidden])");
      assert.match(await page.textContent("#sm-sent-piece"), /6 pictures/);
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Take back the application of Second Person" }).click();
      assert.equal(await row.count(), 1);
      await page.getByRole("button", { name: "Yes, take it back" }).click();
      assert.equal(await row.count(), 0);
    }
    assert.deepEqual(asked, [], "the pictures go nowhere"); assert.deepEqual(errors, [], at);
    await context.close();
  }
});

test("a profile saved before there was a quality check keeps its place", { skip, timeout: 30000 }, async () => {
  const { context, page, errors } = await open(1280, 800);
  await page.evaluate(() => localStorage.setItem("szugar.seamstress.v1", JSON.stringify([{ id: "own-old", name: "Early Person", town: "York", country: "GB", lat: 53.96, lon: -1.08, says: "Hems.", rate: 15, knows: [], sews: ["silk"], byPost: false }])));
  await page.reload();
  await page.waitForSelector("#sm-grid article");
  assert.match(await page.locator("#sm-grid article").first().textContent(), /Early Person/);
  assert.ok(await page.locator("#sm-waiting").isHidden());
  await page.locator("#sm-grid article").first().locator(".sm-open").click();
  assert.equal(await page.locator("#sm-profile .sm-album:not([hidden])").count(), 0, "no pictures of somebody else's work");
  assert.deepEqual(errors, []);
  await context.close();
});

test("the yes before a booking: whose it is at the top, the details on a card that stands out, both answers in sight", { skip, timeout: 60000 }, async () => {
  for (const [width, height] of [[1280, 800], [390, 780], [844, 390]]) {
    const at = `${width} × ${height}`, { context, page, errors } = await open(width, height);
    const d = await page.evaluate(async () => {
      const [{ AssistantMount }, { checkFitting }, { App }, profiles] = await Promise.all([import("/site.js"), import("/js/fitting-room.js"), import("/js/app.js"), import("/js/seamstress-profiles.js")]);
      AssistantMount.desk = (args) => checkFitting(App.page, args); AssistantMount.profiles = profiles; // what start() sets
      window.answer = null;
      AssistantMount.openDialog(AssistantMount.dialogContent({ action: "book_fitting", origin: location.origin, effect: "irreversible", arguments: { seamstress: "Kit Farquhar", time: "first" } }), (yes) => { window.answer = yes; });
      const box = document.querySelector("dialog.assistant-review"), card = box.querySelector("dl"), rgb = (e) => getComputedStyle(e).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
      const light = (c) => { const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const [a, b] = [light(rgb(card)), light(rgb(box))];
      return {
        name: box.querySelector(".sm-who").textContent, room: box.querySelector("img").getAttribute("src"), rows: [...box.querySelectorAll("dt")].map((e) => e.textContent), bold: [...box.querySelectorAll("dd strong")].map((e) => e.textContent),
        step: (a + 0.05) / (b + 0.05), named: document.activeElement.id, over: box.scrollHeight - box.clientHeight, buttons: [...box.querySelectorAll("button")].map((e) => [e.textContent, Math.round(e.getBoundingClientRect().bottom) <= innerHeight]),
      };
    });
    assert.equal(d.name, "Kit Farquhar"); assert.equal(d.room, PROFILES.kit.cover);
    assert.deepEqual(d.rows.filter((r) => r !== "Outfit"), ["When", "They get", "Price"], "the label says who, once");
    assert.match(d.bold.join(" | "), /^\w{3} \d+ \w+, \d+:\d\d \| £\d+/, "the time and the price are what the eye finds");
    assert.ok(d.step >= 1.3, `${at}: the card stands out from the panel (${d.step.toFixed(2)}; it was 1, no card at all, when the founder said it blends in)`);
    assert.equal(d.named, "assistant-review-title", "a stray Enter answers nothing");
    assert.deepEqual(d.buttons, [["Yes, book it", true], ["Not now", true]], at);
    assert.ok(d.over <= 1, `${at}: nothing to scroll (${d.over})`);
    await page.getByRole("button", { name: "Not now" }).click();
    await page.waitForFunction(() => window.answer === false);
    assert.equal(await page.locator("dialog.assistant-review").count(), 0);
    assert.deepEqual(errors, []);
    await context.close();
  }
});
