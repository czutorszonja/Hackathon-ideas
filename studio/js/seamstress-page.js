// The Seamstresses page: a town or a postcode in, two people who can sew the outfit out: the closest, and the best
// match for its style and fabric, with their work, their ratings, what they would ask and when they can measure
// you. Everyone has a profile of their own, in their own colours and lettering (seamstress-profiles.js). The people and
// the rules for who comes first are in seamstresses.js, which the agents' tools read too, so the page and the chat agree.
import { pieces } from "./collective-data.js";
import { uploadImage } from "./small-photo.js";
import { place, distanceWords, countryName, placeWords, tooBig } from "./places.js";
import { drawMap } from "./seamstress-map.js";
import { STYLES, FABRICS, NEAR_MILES, accept, applied, book, booked, byMatch, fittings, join, lastPlace, leave, lookNear, noWants, outfitOf, seamstress, searched, sewing, suggest, unbook, wordFor } from "./seamstresses.js";
import { dress, label, lookOf } from "./seamstress-profiles.js";

const $ = (id) => document.getElementById(id);
const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const button = (text, go, cls) => { const b = node("button", cls, text); b.type = "button"; b.addEventListener("click", go); return b; };
const and = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
const one = (n) => n.toFixed(1);
const first = (p) => p.name.split(" ")[0];
const words = (ids) => and(ids.map(wordFor));

const state = { place: lastPlace(), page: null, all: false, open: null, sort: "near", asked: searched.wants };
const outfit = () => outfitOf(state.page);
/** What they should be good at: what was asked for (the list, or the agent), or what the outfit on the mannequin asks for. */
function wants() {
  const id = $("sm-for").value;
  if (id === "asked" && state.asked) return state.asked;
  if (id) return { styles: STYLES[id] ? [id] : [], fabrics: FABRICS[id] ? [id] : [], garments: [] };
  return outfit()?.wants || null;
}

/** What their earlier work is like: the outfit on the mannequin, or the style that was picked in the list. */
const alike = () => (!$("sm-for").value && outfit() ? "like yours" : "like that");

// ---- how a profile looks: the person's own colours, lettering and pictures (seamstress-profiles.js) ----
const quote = (p) => node("p", "sm-quote", `“${p.says}”`);
/** Their own room, with a piece on the stand. */
function cover(p) {
  const look = lookOf(p);
  if (!look.cover) return node("span", "sm-cover is-none");
  return Object.assign(node("img", "sm-cover"), { src: look.cover, alt: look.sewn.length ? `${first(p)}’s studio, with the ${look.sewn[0].title} on the dress stand` : `Work by ${p.name}`, loading: "lazy", decoding: "async" });
}
/** One of the six pictures on their sheet: 0 to 2 were sewn for SZUGAR, 3 to 5 are their other work. */
function shot(look, i, alt) {
  const box = node("span", "sm-shot");
  box.style.backgroundImage = `url("${look.sheet}")`;
  box.style.backgroundPosition = `${(i % 3) * 50}% ${i > 2 ? 100 : 0}%`;
  box.setAttribute("role", "img");
  box.setAttribute("aria-label", alt);
  return box;
}
/** Three small pictures: the one most like the visitor's first, then their other work. */
function strip3(p, similar) {
  const look = lookOf(p), row = node("div", "sm-strip");
  if (!look.sewn.length) return row;
  const like = look.sewn.findIndex((s) => s.ids.some((id) => similar.includes(id)));
  row.append(...[...new Set([Math.max(0, like), 4, 3, 5])].slice(0, 3).map((i) => shot(look, i, i < 3 ? look.sewn[i].title : look.other[i - 3])));
  return row;
}
/** Their stars, their years, and how far away they are. */
const stars = (x) => {
  const p = x.person, row = node("p", "sm-rate");
  if (p.rating) row.append(node("b", "", one(p.rating)), node("span", "", `${p.years} years sewing`));
  else row.append(node("span", "", "New here, no ratings yet"));
  if (far(x) && !p.own) row.append(node("span", "", awayOf(x)));
  return row;
};
const country = () => (state.place ? state.place.country : "GB");
const far = (x) => (x.miles == null ? "" : distanceWords(x.miles, country()));
const awayOf = (x) => `${far(x)}${x.inPerson ? " from you" : ", sews by post"}`;
const whereOf = (x) => [x.person.town, far(x) && awayOf(x)].filter(Boolean).join(" · ");
/** What sewing the outfit on the mannequin costs with them, or their hour with nothing on it. */
function price(p) {
  const o = outfit(), s = o && sewing(p, o.pieces);
  return s ? { big: `£${s.pounds}`, small: `to sew your outfit, about ${s.hours} hours` } : { big: `£${p.rate}`, small: "an hour" };
}
const priceLine = (p) => { const { big, small } = price(p), line = node("p", "sm-price"); line.append(node("b", "", big), ` ${small}`); return line; };
/** Why them: what they are good at, what they have sewn like it, or what they leave to others. */
function why(x) {
  const p = x.person, asked = x.knows.filter((k) => STYLES[k]), sews = x.knows.filter((k) => FABRICS[k]), good = asked.length ? asked : p.knows, name = x.similar.length ? pieces.find((q) => q.id === x.similar[0]).name : "";
  const said = [good.length && `experienced in ${words(good)}`, sews.length && `sews ${words(sews)}`].filter(Boolean).join(", and ");
  const like = name && ` ${x.similar.length > 1 ? `${x.similar.length} pieces` : "One piece"} ${alike()} in the portfolio, such as the ${name}.`;
  return `${said ? `${said[0].toUpperCase()}${said.slice(1)}.` : ""}${like}${x.missing.length ? ` Doesn’t sew ${words(x.missing)}.` : ""}`.trim();
}

/** One of the two suggestions, large. */
function lead(x, title) {
  const p = x.person, card = dress(node("article", "sm-lead"), lookOf(p)), [slot] = fittings(p), body = node("div", "sm-in");
  card.append(node("p", "sm-tag", title), cover(p), body);
  body.append(label(p, "h2"), quote(p), stars(x), node("p", "sm-suits", why(x)), strip3(p, x.similar), priceLine(p));
  if (slot) body.append(node("p", "sm-next", `${x.inPerson ? "First free fitting" : "First free video call"}: ${slot.said}`));
  body.append(button(`Open ${first(p)}’s profile`, () => open(p.id), "sm-go"));
  return card;
}
function card(x) {
  const p = x.person, el = dress(node("article", "sm-person"), lookOf(p)), go = button("", () => open(p.id), "sm-open"), body = node("div", "sm-in");
  go.append(cover(p), label(p, "strong"));
  go.setAttribute("aria-label", `${p.name}, ${whereOf(x)}: open the profile`);
  body.append(quote(p), stars(x), node("p", "sm-suits", why(x)), priceLine(p));
  el.append(go, body);
  if (p.own) body.append(button("Remove my profile", () => { leave(p.id); render(); }, "sm-remove"));
  return el;
}

const SOME = 6;
/** The whole page from what is known: the place, the outfit, the profiles. */
function render() {
  const o = outfit(), here = state.place, want = wants(), { closest, match, list } = suggest(here, want), near = list.filter((x) => x.inPerson && !x.person.own); // nobody visits themselves
  options(o);
  // two names: the closest and the best match, or the next closest when they are one person or any style will do
  const same = match && closest && match.person === closest.person, shown = here ? [closest, match && !same ? match : list[1]].filter(Boolean) : [];
  $("sm-found").hidden = !here;
  $("sm-found").dataset.cards = String(shown.length);
  $("sm-found").classList.toggle("is-far", !near.length);
  if (here) {
    const where = placeWords(here);
    const said = [near.length ? `${near.length === 1 ? "One person is" : `${near.length} people are`} close enough to ${where} for a fitting.` : `Nobody in the collective is within ${distanceWords(NEAR_MILES, here.country)} of ${where} yet, but these sew by post.`];
    if (here.near) said.unshift(`I read “${state.typed}” as ${here.name}. Not right? Try a postcode.`);
    if (!noWants(want)) said.push(`Looking for ${words([...want.styles, ...want.fabrics])}${o && !$("sm-for").value ? `, for your outfit: ${o.name}` : ""}.`);
    if (!noWants(want) && !match) said.push("Nobody in the collective does this yet.");
    $("sm-said").replaceChildren(said.join(" "));
    for (const other of here.others || []) $("sm-said").append(" ", button(`${other.name}, ${countryName(other.country)}?`, () => look(`${other.name}, ${countryName(other.country)}`), "sm-other"));
    drawMap($("sm-map"), { place: here, near, match: noWants(want) ? null : match, miles: ["GB", "US"].includes(here.country), far, lookOf, open });
    $("sm-first").replaceChildren(lead(closest, same ? "Closest, and the best match" : closest.inPerson ? "Closest to you" : "Closest, by post"));
    $("sm-match").hidden = shown.length < 2;
    $("sm-match").replaceChildren(...(shown[1] ? [lead(shown[1], match && !same ? "Best match for the style" : "Next closest")] : []));
  } else $("sm-said").replaceChildren();
  // a visitor's own profile stands first, wherever they live, so that they can see it and take it away
  const rest = (state.sort === "match" ? byMatch(list) : list).filter((x) => !shown.includes(x)).sort((a, b) => Number(Boolean(b.person.own)) - Number(Boolean(a.person.own)));
  $("sm-sort").hidden = !here || noWants(want);
  for (const b of $("sm-sort").children) b.setAttribute("aria-pressed", String(b.dataset.sort === state.sort));
  $("sm-more-h").textContent = here ? "More seamstresses" : "Seamstresses in the collective";
  $("sm-grid").replaceChildren(...(state.all ? rest : rest.slice(0, SOME)).map(card));
  $("sm-all").hidden = state.all || rest.length <= SOME;
  strip();
  waiting();
  if ($("sm-profile").open && state.open) profile(state.open);
}
/** The list of what they should be good at: the outfit first, by what it asks for. */
function options(o) {
  const list = $("sm-for"), had = list.value, asked = state.asked, own = o && !noWants(o.wants) ? `For my outfit: ${words([...o.wants.styles, ...o.wants.fabrics])}` : "Any style";
  const group = (label, of) => { const g = node("optgroup"); g.label = label; g.append(...Object.entries(of).map(([id, word]) => new Option(word[0].toUpperCase() + word.slice(1), id))); return g; };
  if (!list.options.length) list.append(new Option(own, ""), group("Experienced in", STYLES), group("Sews", FABRICS));
  list.options[0].textContent = own;
  list.querySelector("[value=asked]")?.remove();
  if (asked) list.options[0].after(new Option(words([...asked.styles, ...asked.fabrics]).replace(/^./, (c) => c.toUpperCase()), "asked"));
  list.value = had === "asked" && !asked ? "" : had;
}

/** The fittings already arranged on this browser. */
function strip() {
  const list = booked().map((b) => ({ ...b, person: seamstress(b.who) })).filter((b) => b.person);
  $("sm-booked").hidden = !list.length;
  $("sm-booked").replaceChildren(...list.map((b) => {
    const row = node("p");
    row.append(node("b", "", `${b.byPost ? "Your video call" : "Your fitting"}: ${b.said}`), ` with ${b.person.name}, ${b.person.town}. A demo, so nobody was contacted. `, button("Cancel it", () => { unbook(b.who); render(); }));
    return row;
  }));
}

async function look(text) {
  const near = String(text || "").trim();
  $("sm-near").value = near;
  if (!near) { $("sm-said").textContent = "Type your town, or the first half of your postcode."; $("sm-near").focus(); return; }
  const got = await lookNear(near);
  if (got) {
    // on a phone the map is under the screen's edge: put the keyboard away and go there
    $("sm-near").blur();
    if ($("sm-map").getBoundingClientRect().top > innerHeight * 0.6) $("sm-said").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    return;
  }
  // nobody is measured from the last town any more
  const big = await tooBig(near);
  state.place = null;
  render();
  $("sm-said").textContent = big ? `“${big}” is too big to measure from. Which town? Or type the first half of a UK postcode, such as LS6.` : `I don’t know “${near}”. Try a bigger town close by, or the first half of a UK postcode, such as LS6.`;
}
// the page's own search and the agents' both end here
window.addEventListener("szugar:seamstresses", (e) => {
  state.place = e.detail.place;
  state.typed = e.detail.typed || state.place.name;
  state.all = false;
  // the agent asked for a style of its own ("bridal"): the list shows it
  if (e.detail.agent && !e.detail.asked) { state.asked = null; $("sm-for").value = ""; } // the agent looks for the outfit now, so the page does too
  if (e.detail.asked) { state.asked = e.detail.asked; options(outfit()); $("sm-for").value = "asked"; }
  $("sm-near").value = placeWords(state.place);
  render();
  const strip = $("sm-map").querySelector(".tape-strip");
  if (strip && !matchMedia("(prefers-reduced-motion: reduce)").matches) strip.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 700, easing: "cubic-bezier(.2,.7,.2,1)" });
});

// the agent booked one, or took one back (fitting-room.js)
window.addEventListener("szugar:fitting", () => render());

// ---- a profile ----
const seenAs = (id) => suggest(state.place, wants()).list.find((x) => x.person.id === id) || { person: seamstress(id), miles: null, inPerson: false, missing: [], similar: [], knows: [] };
/** A row of three pictures, each with a line under it: "Locket bodice and opera maxi", in bold, "in garnet cotton velvet". */
function album(look, titles, from, similar = []) {
  return titles.map((t, i) => {
    const fig = node("figure"), title = typeof t === "string" ? t : t.title, line = node("figcaption");
    line.append(node("b", "", title), ...(t.inFabric ? [` ${t.inFabric}`] : []));
    fig.append(shot(look, from + i, title), line);
    if (typeof t !== "string" && t.ids.some((id) => similar.includes(id))) fig.append(node("span", "sm-like", alike()));
    return fig;
  });
}
function profile(id) {
  const x = seenAs(id), p = x.person, o = outfit();
  if (!p) return;
  const look = lookOf(p), visit = x.inPerson || !state.place, kind = visit ? "fitting" : "video call", box = $("sm-profile");
  dress(box, look);
  $("sm-cover").replaceChildren(p.own ? node("span", "sm-cover is-none") : cover(p), ...(look.note ? [node("p", "sm-note", look.note)] : []));
  $("sm-name").textContent = p.name;
  $("sm-town").textContent = p.town;
  $("sm-where").textContent = [p.years && `${p.years} years sewing`, p.sewn && `${p.sewn} pieces sewn here`, !p.own && far(x) && `${far(x)} from you`, p.byPost ? (x.inPerson ? "Sews by post too" : "Sews by post") : "Visits only"].filter(Boolean).join(" · ");
  $("sm-story").textContent = [look.story, look.now].filter(Boolean).join(" ");
  $("sm-review").hidden = !look.review;
  $("sm-review").querySelector("p").textContent = `“${look.review}”`;
  $("sm-review").querySelector("footer").textContent = look.from;
  $("sm-says").textContent = `“${p.says}”`;
  $("sm-good").textContent = [p.knows.length && `Experienced in ${words(p.knows)}.`, p.sews.length && `Sews ${words(p.sews)}.`, x.missing.length && `Doesn’t sew ${words(x.missing)}, which this needs.`].filter(Boolean).join(" ");
  $("sm-work").replaceChildren(...album(look, look.sewn, 0, x.similar));
  $("sm-other").replaceChildren(...album(look, look.other, 3));
  for (const part of box.querySelectorAll(".sm-album")) part.hidden = !look.sewn.length;
  // somebody who applied has the pictures they sent, and nobody else's, under a band of plain paper
  const own = p.own ? p.photos : [], theirs = $("sm-other").parentElement;
  theirs.querySelector("h3").textContent = p.own ? "My work" : "My other work";
  if (own.length) { theirs.hidden = false; $("sm-other").replaceChildren(...own.map((src, i) => { const fig = node("figure"); fig.append(Object.assign(node("img", "sm-shot"), { src, alt: `Work by ${p.name}, picture ${i + 1}` })); return fig; })); }
  const shown = look.sewn.flatMap((s) => s.ids), also = p.work.filter((w) => !shown.includes(w)).map((w) => pieces.find((q) => q.id === w).name);
  $("sm-also").textContent = also.length ? `Also sewn here: ${and(also)}.` : "";
  $("sm-ratings").replaceChildren(...(p.ratings ? [["Fit", p.ratings.fit], ["Finish", p.ratings.finish], ["On time", p.ratings.onTime]].map(([word, n]) => {
    const row = node("div"), bar = node("i");
    bar.style.setProperty("--full", `${(n / 5) * 100}%`);
    row.append(node("span", "", word), bar, node("b", "", one(n)));
    return row;
  }) : [node("p", "", "New here, no ratings yet.")]));
  if (p.ratings) $("sm-ratings").append(node("p", "sm-count", `Out of 5, from ${p.sewn} pieces (demo ratings).`));
  paid(p, o);
  // a visitor's own profile: they can take it away, not book themselves
  $("sm-own").hidden = !p.own;
  $("sm-book").hidden = $("sm-jump").hidden = Boolean(p.own);
  const already = booked().find((b) => b.who === p.id), times = $("sm-times"), free = fittings(p);
  if (already && !free.some((f) => f.id === already.at)) free.unshift({ id: already.at, said: already.said });
  times.querySelector("legend").textContent = visit ? `A fitting at ${first(p)}’s, to measure you` : "A video call first: it’s too far to visit";
  times.querySelector("div").replaceChildren(...free.map((f, i) => {
    const l = node("label"), radio = Object.assign(node("input"), { type: "radio", name: "time", value: f.id, checked: already ? already.at === f.id : !i });
    const [day, hour] = f.said.split(", "), said = node("span", "", `${day}, `);
    said.append(node("i", "", hour));
    l.append(radio, said);
    return l;
  }));
  $("sm-gets").textContent = o ? `${first(p)} gets the sewing pattern and the tech pack for ${o.name}, with your measurements, the fabric list and the time. Not your chat, and not your address.` : `${first(p)} gets the time, and nothing else about you. Dress the mannequin first and the pattern goes with it.`;
  $("sm-tech").hidden = !o;
  $("sm-book").querySelector("button").textContent = already ? `Change the ${kind}` : `Book the ${kind}`;
  $("sm-jump").textContent = already ? `Booked: ${already.said}` : `Book a ${kind}`;
  $("sm-book").dataset.kind = kind;
}
/** What the outfit on the mannequin costs, part by part. (Not who is paid what: a designer's share is not decided.) */
function paid(p, o) {
  const s = o && sewing(p, o.pieces), box = $("sm-paid");
  box.replaceChildren();
  if (!s) { box.append(priceLine(p)); return; }
  const rows = [[`The sewing, by ${p.name}, about ${s.hours} hours`, s.pounds]];
  if (o.made) rows.unshift(["The sewing pattern", o.made.patternsGBP], ["The fabric, from The Remnant Room", Math.round(o.made.clothGBP)]);
  const list = node("dl");
  for (const [who, n] of rows) list.append(node("dt", "", who), node("dd", "", `£${n}`));
  if (rows.length > 1) list.append(node("dt", "sm-sum", "Your outfit, made for you"), node("dd", "sm-sum", `£${rows.reduce((t, [, n]) => t + n, 0)}`));
  box.append(node("h3", "", "What it costs"), list);
}
function open(id) {
  state.open = id;
  $("sm-msg").textContent = "";
  profile(id);
  $("sm-profile").showModal();
  $("sm-profile").scrollTop = 0;
}
$("sm-jump").addEventListener("click", () => { $("sm-times").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" }); $("sm-times").querySelector("input:checked")?.focus({ preventScroll: true }); });
$("sm-book").addEventListener("submit", (e) => {
  e.preventDefault();
  const p = seamstress(state.open), at = $("sm-book").elements.time.value, slot = [...fittings(p), ...booked().filter((b) => b.who === p.id).map((b) => ({ id: b.at, said: b.said }))].find((f) => f.id === at), kind = $("sm-book").dataset.kind;
  if (!slot) { $("sm-msg").textContent = "Choose a time first."; return; }
  const ok = book({ who: p.id, at: slot.id, said: slot.said, byPost: kind !== "fitting", outfit: outfit()?.name || null });
  render();
  $("sm-msg").textContent = ok ? `Booked: ${slot.said} with ${p.name}. This is a demo, so nobody was contacted.` : "This browser can’t keep it: its storage is full or turned off.";
  $("sm-msg").scrollIntoView({ block: "nearest" });
});

$("sm-own").querySelector("button").addEventListener("click", () => { leave(state.open); state.open = null; $("sm-profile").close(); render(); });

/** The tech pack of the outfit on the mannequin, with their name on it. */
$("sm-tech").querySelector("button").addEventListener("click", async (e) => {
  const button = e.target, p = seamstress(state.open), say = (text) => { $("sm-msg").textContent = text; };
  button.disabled = true;
  say("Drawing the tech pack…");
  try {
    const { techPack, techPackName } = await import("./tech-pack.js");
    await new Promise((go) => setTimeout(go, 40)); // the message is seen first
    const url = URL.createObjectURL(new Blob([techPack(state.page, { seamstress: { name: p.name, town: p.town } })], { type: "application/pdf" }));
    Object.assign(node("a"), { href: url, download: techPackName(state.page) }).click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    say(`The tech pack for ${first(p)} is downloaded.`);
  } catch (err) { console.error(err); say("The tech pack could not be made. Try again."); }
  button.disabled = false;
});

// ---- join ----
for (const [key, of] of [["knows", STYLES], ["sews", FABRICS]]) $("sm-form").querySelector(`[data-of=${key}]`).append(...Object.entries(of).map(([id, word]) => {
  const label = node("label"), box = Object.assign(node("input"), { type: "checkbox", name: key, value: id });
  label.append(box, node("span", "", word[0].toUpperCase() + word.slice(1)));
  return label;
}));
let shots = [], choosing = 0; // the pictures they chose, already small
const MOST = 6, form = $("sm-form");
form.elements.photos.addEventListener("change", async () => {
  const files = [...form.elements.photos.files], turn = ++choosing, box = $("sm-shots"), small = [];
  shots = [];
  box.textContent = "";
  $("sm-form-msg").textContent = files.length > MOST ? `Only the first ${MOST} pictures are sent.` : "";
  try { for (const file of files.slice(0, MOST)) small.push(await uploadImage(file, 640)); } catch (err) {
    if (turn !== choosing) return;
    form.elements.photos.value = "";
    $("sm-form-msg").textContent = err.name === "Error" ? err.message : "A picture couldn’t be read. Try another file.";
    return;
  }
  if (turn !== choosing) return; // they chose others in the meantime
  shots = small;
  box.replaceChildren(...small.map((src, i) => Object.assign(node("img"), { src, alt: `Picture ${i + 1} of ${small.length}` })));
});
/** Their application as a card: the first picture, the name and town, and how many pictures went with it. */
function applicant(p) {
  const face = node("div", "mk-wait"), body = node("div"), n = p.photos.length;
  if (n) face.append(Object.assign(node("img"), { src: p.photos[0], alt: "" }));
  body.append(node("strong", "", p.name), node("span", "", `${p.town} · ${n} ${n === 1 ? "picture" : "pictures"} of your work${p.refs ? " · with references" : ""}`));
  face.append(body);
  return face;
}
/** What waits for its quality check stands above the list, for the person who sent it. Nobody else has it. */
function waiting() {
  const rows = applied(), box = $("sm-waiting");
  box.hidden = !rows.length;
  box.replaceChildren(...rows.map((p) => {
    const row = applicant(p), yes = button("Approve it (demo)", () => approve(p)), back = button("Take it back", () => {
      if (back.textContent !== "Yes, take it back") { back.textContent = "Yes, take it back"; back.removeAttribute("aria-label"); return; }
      leave(p.id);
      render();
      $("sm-join").focus();
    });
    row.querySelector("div").append(node("em", "", "Waiting for a quality check"), node("b", "mk-demo-tag", "Demo"));
    yes.setAttribute("aria-label", `Approve ${p.name} (demo)`);
    back.setAttribute("aria-label", `Take back the application of ${p.name}`);
    row.append(yes, back);
    return row;
  }));
  if (rows.length) box.append(node("p", "", "Nobody reviews it in this demo. Only you see this, in this browser."));
}
/** The yes a visitor gives in the demo: the profile is on the page from now on, and opens. */
async function approve(p) {
  accept(p.id);
  $("sm-new").close();
  await look(p.town);
  render();
  $("sm-said").append(" Approved (demo). Your profile is on this page, in this browser only.");
  open(p.id);
}
/** The dialog's two faces: the form, and (with the application just sent) what happens to it now. */
let sent = null;
function sentIs(p) {
  sent = p;
  form.hidden = Boolean(p);
  $("sm-sent").hidden = !p;
  $("sm-new").classList.toggle("is-sent", Boolean(p));
  $("sm-new").setAttribute("aria-labelledby", p ? "sm-sent-title" : "sm-new-h");
  if (!p) return;
  $("sm-sent-piece").replaceChildren(applicant(p));
  $("sm-new").scrollTop = 0;
  $("sm-sent-title").focus();
}
$("sm-approve").addEventListener("click", () => { if (sent) approve(sent); });
$("sm-leave").addEventListener("click", () => { $("sm-new").close(); $("sm-waiting").querySelector("button")?.focus(); });
$("sm-join").addEventListener("click", () => { form.reset(); shots = []; choosing++; $("sm-shots").textContent = ""; $("sm-form-msg").textContent = ""; sentIs(null); $("sm-new").showModal(); });
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = form.elements, msg = $("sm-form-msg");
  try {
    const at = await place(f.town.value);
    if (!at) throw Error("I don’t know that town. Try a bigger one close by, or the first half of a UK postcode.");
    const person = {
      id: `own-${crypto.randomUUID().slice(0, 12)}`, name: f.name.value.trim(), town: placeWords(at), country: at.country, lat: at.lat, lon: at.lon, says: f.says.value.trim(), refs: f.refs.value.trim(), rate: Math.min(90, Math.max(5, Math.round(f.rate.valueAsNumber || 16))),
      ...Object.fromEntries(["knows", "sews"].map((key) => [key, [...form.querySelectorAll(`[name=${key}]:checked`)].map((b) => b.value)])), byPost: f.post.checked, photo: shots[0], photos: shots, review: "waiting",
    };
    if (!person.name || !person.says) throw Error("Fill in your name and a line about you.");
    if (!shots.length) throw Error("Your pictures are still being read. Try again in a moment.");
    if (!join(person)) throw Error("This browser can’t keep it: its storage is full or turned off. Try fewer pictures.");
    waiting();
    sentIs(person);
  } catch (err) { msg.textContent = err.name === "Error" ? err.message : "The application couldn’t be sent. Try again."; }
});

for (const d of [$("sm-profile"), $("sm-new")]) d.querySelector(".mk-close").addEventListener("click", () => d.close());
$("sm-find").addEventListener("submit", (e) => { e.preventDefault(); look($("sm-near").value); });
for (const b of $("sm-find").querySelectorAll(".sm-examples button")) b.addEventListener("click", () => look(b.textContent));
$("sm-for").addEventListener("change", () => { state.all = false; render(); });
$("sm-sort").addEventListener("click", (e) => { if (e.target.dataset.sort) { state.sort = e.target.dataset.sort; render(); } });
$("sm-all").addEventListener("click", () => { state.all = true; render(); });
$("sm-ask").addEventListener("click", async () => {
  window.UX.ask.go();
  await window.SZUGAR_ASK.ready();
  const input = $("ns-input"), near = $("sm-near").value.trim();
  if (input && !input.value) { input.value = near ? `Who can sew this near ${near}?` : "Who can sew this near me?"; input.dispatchEvent(new Event("input", { bubbles: true })); }
  input?.focus({ preventScroll: true });
});

if (state.place) $("sm-near").value = placeWords(state.place);
render();
if (state.asked) { $("sm-for").value = "asked"; render(); }
// what is on the mannequin decides who suits it and what it costs
window.SZUGAR_VIEWS.boot().then(async (m) => {
  if (!m) return;
  // (a first visit starts here like anywhere else: with nothing on the mannequin, or what the paper doll on Home wears)
  (await m.App.viewReady).openFirst();
  state.page = m.App.page;
  let was = "";
  const follow = () => { const now = JSON.stringify(state.page.modules.map((x) => [x.uid, x.faces])); if (now !== was) { was = now; render(); } };
  state.page.onChange(follow);
  follow();
});
