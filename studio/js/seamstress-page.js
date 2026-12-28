// The Seamstresses page: a town or a postcode in, two people who can sew the outfit out: the closest, and the best
// match for its style and fabric, with their work, their ratings, what they would ask and when they can measure
// you. Everyone has a profile of their own, in their own colours and lettering (seamstress-profiles.js). The people and
// the rules for who comes first are in seamstresses.js, which the agents' tools read too, so the page and the chat agree.
import { pieces } from "./collective-data.js";
import { uploadImage } from "./small-photo.js";
import { place, distanceWords, bearing, countryName } from "./places.js";
import { STYLES, FABRICS, NEAR_MILES, book, booked, byMatch, fittings, join, lastPlace, leave, lookNear, noWants, outfitOf, seamstress, searched, sewing, suggest, unbook, wordFor } from "./seamstresses.js";
import { FACES, profileOf } from "./seamstress-profiles.js";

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

// ---- how a profile looks: the person's own colours, lettering and pictures ----
/** A profile made on this browser has no colours of its own yet: the collective's. */
const PLAIN = { face: "abril", paper: "#fbf3e6", ink: "#2d2018", accent: "#7a2a1c", frame: "print", dark: false, sewn: [], other: [] };
const lookOf = (p) => profileOf(p.id) || { ...PLAIN, cover: p.photo };
function dress(el, look) {
  for (const key of ["paper", "ink", "accent"]) el.style.setProperty(`--sm-${key}`, look[key]);
  el.style.setProperty("--sm-face", `"label ${look.face}"`);
  el.style.setProperty("--sm-size", FACES[look.face]);
  el.dataset.frame = look.frame;
  el.dataset.face = look.face;
  el.classList.toggle("is-dark", look.dark);
  return el;
}
/** The woven label with their name on it. */
const label = (p, tag = "h3") => { const l = node(tag === "strong" ? "span" : "div", "sm-label"); l.append(node(tag, "sm-name", p.name), node("small", "", p.town)); return l; };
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
  if (far(x)) row.append(node("span", "", awayOf(x)));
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
  const like = name && ` ${x.similar.length > 1 ? `${x.similar.length} pieces` : "One piece"} like yours in the portfolio, such as the ${name}.`;
  return `${said ? `${said[0].toUpperCase()}${said.slice(1)}.` : ""}${like}${x.missing.length ? ` Doesn’t sew ${words(x.missing)}.` : ""}`.trim();
}

// ---- the map: rings of distance round the visitor, and a tape measure drawn to the closest ----
const W = 480, H = 500, SVG = "http://www.w3.org/2000/svg";
const draw = (tag, attrs, text) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
function map(list) {
  const near = list.filter((x) => x.inPerson), box = $("sm-map"), miles = ["GB", "US"].includes(country()), unit = miles ? 1 : 1 / 1.609;
  box.hidden = !near.length;
  if (!near.length) { box.replaceChildren(); return; }
  const reach = Math.max(...near.map((x) => x.miles)), cx = W / 2, cy = H / 2, outer = W / 2 - 24;
  const rings = (miles ? [2, 5, 10, 20, 40] : [3, 8, 15, 30, 60]).map((r) => [r, r * unit]);
  const last = rings.find(([, m]) => m >= reach) || rings.at(-1);
  // close by has more room than far away, and the closest is never on top of the visitor
  const r = (m) => 96 + (outer - 96) * Math.sqrt(Math.min(1, m / last[1]));
  const svg = draw("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `You, and ${near.length === 1 ? "one seamstress" : `${near.length} seamstresses`} close enough to visit. The closest is ${near[0].person.name}, ${far(near[0])} away.` });
  for (const [n, m] of rings.filter(([, m]) => m <= last[1]).slice(-3)) {
    svg.append(draw("circle", { cx, cy, r: r(m), class: "ring" }), draw("text", { x: cx, y: cy - r(m) + 15, class: "ring-word" }, `${n} ${miles ? "miles" : "km"}`));
  }
  const spots = near.map((x) => { const a = ((bearing(state.place, x.person) - 90) * Math.PI) / 180, d = r(x.miles); return { x: cx + d * Math.cos(a), y: cy + d * Math.sin(a), who: x }; });
  // names beside the pins, apart from each other
  for (const side of [-1, 1]) {
    const mine = spots.filter((s) => (s.x < cx ? -1 : 1) === side).sort((a, b) => a.y - b.y);
    mine.forEach((s, i) => { s.side = side; s.ty = i ? Math.max(s.y, mine[i - 1].ty + 34) : s.y; });
  }
  const [to] = spots, len = Math.hypot(to.x - cx, to.y - cy), turn = (Math.atan2(to.y - cy, to.x - cx) * 180) / Math.PI;
  const tape = draw("g", { class: "tape", transform: `translate(${cx} ${cy}) rotate(${turn})` }), strip = draw("g", { class: "tape-strip" });
  strip.append(draw("rect", { x: 0, y: -8, width: len, height: 16 }));
  for (let i = 1; i * 6 < len - 4; i++) strip.append(draw("path", { d: `M${i * 6} -8v${i % 5 ? 5 : 9}` }));
  tape.append(strip);
  svg.append(tape);
  for (const s of spots.slice().reverse()) {
    const lead = s === to, g = draw("g", { class: lead ? "pin is-first" : "pin" }), end = s.side < 0 ? "end" : "start", tx = s.x + s.side * (lead ? 20 : 15);
    g.append(draw("circle", { cx: s.x, cy: s.y, r: lead ? 11 : 7 }), draw("text", { x: tx, y: s.ty + 1, "text-anchor": end }, first(s.who.person)), draw("text", { x: tx, y: s.ty + 16, "text-anchor": end, class: "pin-far" }, far(s.who)));
    g.addEventListener("click", () => open(s.who.person.id));
    svg.append(g);
  }
  svg.append(draw("circle", { cx, cy, r: 27, class: "you" }), draw("text", { x: cx, y: cy + 5, class: "you-word" }, "You"));
  box.replaceChildren(svg);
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
  const p = x.person, el = dress(node("article", "sm-card"), lookOf(p)), go = button("", () => open(p.id), "sm-open"), body = node("div", "sm-in");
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
  const o = outfit(), here = state.place, want = wants(), { closest, match, list } = suggest(here, want), near = list.filter((x) => x.inPerson);
  options(o);
  // two names: the closest and the best match, or the next closest when they are one person or any style will do
  const same = match && closest && match.person === closest.person, shown = here ? [closest, match && !same ? match : list[1]].filter(Boolean) : [];
  $("sm-found").hidden = !here;
  $("sm-found").dataset.cards = String(shown.length);
  $("sm-found").classList.toggle("is-far", !near.length);
  if (here) {
    const where = here.country === "GB" ? here.name : `${here.name}, ${countryName(here.country)}`;
    const said = [near.length ? `${near.length === 1 ? "One person is" : `${near.length} people are`} close enough to ${where} for a fitting.` : `Nobody in the collective is within ${distanceWords(NEAR_MILES, here.country)} of ${where} yet, but these sew by post.`];
    if (!noWants(want)) said.push(`Looking for ${words([...want.styles, ...want.fabrics])}${o && !$("sm-for").value ? `, for your outfit: ${o.name}` : ""}.`);
    $("sm-said").replaceChildren(said.join(" "));
    for (const other of here.others || []) $("sm-said").append(" ", button(`${other.name}, ${countryName(other.country)}?`, () => look(`${other.name}, ${countryName(other.country)}`), "sm-other"));
    map(list);
    $("sm-first").replaceChildren(lead(closest, same ? "Closest, and the best match" : closest.inPerson ? "Closest to you" : "Closest, by post"));
    $("sm-match").hidden = shown.length < 2;
    $("sm-match").replaceChildren(...(shown[1] ? [lead(shown[1], match && !same ? "Best match for the style" : "Next closest")] : []));
  } else $("sm-said").replaceChildren();
  const rest = (state.sort === "match" ? byMatch(list) : list).filter((x) => !shown.includes(x));
  $("sm-sort").hidden = !here || noWants(want);
  for (const b of $("sm-sort").children) b.setAttribute("aria-pressed", String(b.dataset.sort === state.sort));
  $("sm-more-h").textContent = here ? "More seamstresses" : "Seamstresses in the collective";
  $("sm-grid").replaceChildren(...(state.all ? rest : rest.slice(0, SOME)).map(card));
  $("sm-all").hidden = state.all || rest.length <= SOME;
  strip();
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
  if (!got) { $("sm-found").hidden = true; $("sm-said").textContent = `I don’t know “${near}”. Try a bigger town close by, or the first half of a UK postcode, such as LS6.`; }
}
// the page's own search and the agents' both end here
window.addEventListener("szugar:seamstresses", (e) => {
  state.place = e.detail.place;
  state.all = false;
  // the agent asked for a style of its own ("bridal"): the list shows it
  if (e.detail.asked) { state.asked = e.detail.asked; options(outfit()); $("sm-for").value = "asked"; }
  $("sm-near").value = state.place.name;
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
    if (typeof t !== "string" && t.ids.some((id) => similar.includes(id))) fig.append(node("span", "sm-like", "like yours"));
    return fig;
  });
}
function profile(id) {
  const x = seenAs(id), p = x.person, o = outfit();
  if (!p) return;
  const look = lookOf(p), visit = x.inPerson || !state.place, kind = visit ? "fitting" : "video call", box = $("sm-profile");
  dress(box, look);
  $("sm-cover").replaceChildren(cover(p), ...(look.note ? [node("p", "sm-note", look.note)] : []));
  $("sm-name").textContent = p.name;
  $("sm-town").textContent = p.town;
  $("sm-where").textContent = [p.years && `${p.years} years sewing`, p.sewn && `${p.sewn} pieces sewn here`, far(x) && `${far(x)} from you`, p.byPost ? (x.inPerson ? "Sews by post too" : "Sews by post") : "Visits only"].filter(Boolean).join(" · ");
  $("sm-story").textContent = [look.story, look.now].filter(Boolean).join(" ");
  $("sm-review").hidden = !look.review;
  $("sm-review").querySelector("p").textContent = `“${look.review}”`;
  $("sm-review").querySelector("footer").textContent = look.from;
  $("sm-says").textContent = `“${p.says}”`;
  $("sm-good").textContent = [p.knows.length && `Experienced in ${words(p.knows)}.`, p.sews.length && `Sews ${words(p.sews)}.`, x.missing.length && `Doesn’t sew ${words(x.missing)}, which this needs.`].filter(Boolean).join(" ");
  $("sm-work").replaceChildren(...album(look, look.sewn, 0, x.similar));
  $("sm-other").replaceChildren(...album(look, look.other, 3));
  for (const part of box.querySelectorAll(".sm-album")) part.hidden = !look.sewn.length;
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
  const already = booked().find((b) => b.who === p.id), times = $("sm-times");
  times.querySelector("legend").textContent = visit ? `A fitting at ${first(p)}’s, to measure you` : "A video call first: it’s too far to visit";
  times.querySelector("div").replaceChildren(...fittings(p).map((f, i) => {
    const l = node("label"), radio = Object.assign(node("input"), { type: "radio", name: "time", value: f.id, checked: already ? already.at === f.id : !i });
    const [day, hour] = f.said.split(", "), said = node("span", "", `${day}, `);
    said.append(node("i", "", hour));
    l.append(radio, said);
    return l;
  }));
  $("sm-gets").textContent = o ? `${first(p)} gets the sewing pattern, the tech pack and the fabric list for ${o.name}, and the time. Not your chat, and not your address.` : `${first(p)} gets the time, and nothing else about you. Dress the mannequin first and the pattern goes with it.`;
  $("sm-tech").hidden = !o;
  $("sm-book").querySelector("button").textContent = already ? `Change the ${kind}` : `Book the ${kind}`;
  $("sm-jump").textContent = already ? `Booked: ${already.said}` : `Book a ${kind}`;
  $("sm-book").dataset.kind = kind;
}
/** Who gets paid for the outfit on the mannequin. */
function paid(p, o) {
  const s = o && sewing(p, o.pieces), box = $("sm-paid");
  box.replaceChildren();
  if (!s) { box.append(priceLine(p)); return; }
  const rows = [[`${p.name}, about ${s.hours} hours of sewing`, s.pounds]];
  if (o.made) rows.unshift(["The designer, for the pattern", o.made.patternsGBP], ["The Remnant Room, for the fabric", Math.round(o.made.clothGBP)]);
  const list = node("dl");
  for (const [who, n] of rows) list.append(node("dt", "", who), node("dd", "", `£${n}`));
  if (rows.length > 1) list.append(node("dt", "sm-sum", "Your outfit, made for you"), node("dd", "sm-sum", `£${rows.reduce((t, [, n]) => t + n, 0)}`));
  box.append(node("h3", "", "Who gets paid"), list);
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
  const p = seamstress(state.open), at = $("sm-book").elements.time.value, slot = fittings(p).find((f) => f.id === at), kind = $("sm-book").dataset.kind;
  if (!slot) return;
  const ok = book({ who: p.id, at: slot.id, said: slot.said, byPost: kind !== "fitting", outfit: outfit()?.name || null });
  render();
  $("sm-msg").textContent = ok ? `Booked: ${slot.said} with ${p.name}. This is a demo, so nobody was contacted.` : "This browser can’t keep it: its storage is full or turned off.";
});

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
$("sm-join").addEventListener("click", () => { $("sm-form").reset(); $("sm-form-msg").textContent = ""; $("sm-new").showModal(); });
$("sm-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = $("sm-form").elements, msg = $("sm-form-msg");
  try {
    const at = await place(f.town.value);
    if (!at) throw Error("I don’t know that town. Try a bigger one close by, or the first half of a UK postcode.");
    const file = f.photo.files[0];
    const person = {
      id: `own-${crypto.randomUUID().slice(0, 12)}`, name: f.name.value.trim(), town: at.name, country: at.country, lat: at.lat, lon: at.lon, says: f.says.value.trim(), rate: Math.min(90, Math.max(5, Math.round(f.rate.valueAsNumber || 16))),
      ...Object.fromEntries(["knows", "sews"].map((key) => [key, [...$("sm-form").querySelectorAll(`[name=${key}]:checked`)].map((b) => b.value)])), byPost: f.post.checked, ...(file ? { photo: await uploadImage(file, 480) } : {}),
    };
    if (!person.name || !person.says) throw Error("Fill in your name and a line about you.");
    if (!join(person)) throw Error("This browser can’t keep it: its storage is full or turned off.");
    $("sm-new").close();
    await look(at.name);
    $("sm-said").append(" Your profile is on this page, in this browser only.");
  } catch (err) { msg.textContent = err.name === "Error" ? err.message : "The picture couldn’t be read. Try another file."; }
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

if (state.place) $("sm-near").value = state.place.name;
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
