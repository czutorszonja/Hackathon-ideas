// The map on the Seamstresses page: you in the middle, the circle a fitting can be travelled in, real towns
// for bearings, the people who sew there as small photographs, a tape measure to the closest, and an arrow to
// the best match when they live further away. Drawn here from the distances; no map service is asked.
import { bearing, townsNear } from "./places.js";

const W = 500, H = 540, CX = W / 2, CY = 262, INNER = 104, OUTER = 204, SVG = "http://www.w3.org/2000/svg";
const draw = (tag, attrs, text) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
const spot = (from, to, r) => { const a = ((bearing(from, to) - 90) * Math.PI) / 180; return { a, r, x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) }; };

/** The label over a photograph: what it says, how wide, and its middle, kept on the paper. */
function tagOf(s) {
  if (!s.kind) return null;
  const words = s.kind === "both" ? "Closest, best match" : s.kind === "first" ? "Closest" : "Best match", wide = words.length * 8.1 + 18;
  return { words, wide, x: Math.min(W - wide / 2 - 4, Math.max(wide / 2 + 4, s.x)), y: s.y - s.size - 8 };
}
/** What someone takes up, as [left, top, right, bottom]: the photograph, the name with the distance under it, and the label. */
function boxes(s) {
  const R = s.size, half = (Math.max(s.name.length * (s.size > 30 ? 9.6 : 8.4), s.way.length * 6.6) / 2) * s.big + 2, tag = tagOf(s);
  return [[s.x - R - 3, s.y - R - 3, s.x + R + 3, s.y + R + 3], [s.x - half, s.y + R + 4, s.x + half, s.y + R + 4 + 34 * s.big], ...(tag ? [[tag.x - tag.wide / 2 - 2, tag.y - 21, tag.x + tag.wide / 2 + 2, tag.y + 11]] : [])];
}
const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const overlap = (p, q) => p.reduce((t, a) => t + q.reduce((n, b) => n + over(a, b), 0), 0);
const turned = (s, a) => ({ ...s, a, x: CX + s.r * Math.cos(a), y: CY + s.r * Math.sin(a) });
/** Nobody covers another's picture, name or label: people move round their own ring, so their distance stays true. */
function apart(spots, still = []) {
  const paper = (b) => b.reduce((t, [l, , r, bottom]) => t + Math.max(0, 2 - l) + Math.max(0, r - W + 2) + Math.max(0, bottom - H + 2), 0) * 60;
  let list = spots.map((s) => ({ ...s, a0: s.a }));
  for (let turn = 0; turn < 24; turn++) {
    let moved = false;
    list.forEach((s, i) => {
      const rest = [...still, ...list.filter((_, j) => j !== i).flatMap(boxes)];
      const cost = (a) => { const b = boxes(turned(s, a)); return overlap(b, rest) + paper(b) + 14 * Math.abs(a - s.a0); };
      let best = s.a, least = cost(s.a) - 0.5;
      for (let k = -24; k <= 24; k++) { const a = s.a0 + (k * Math.PI) / 36, c = cost(a); if (c < least) { least = c; best = a; } }
      if (best !== s.a) { list[i] = turned(s, best); moved = true; }
    });
    if (!moved) break;
  }
  return list;
}
/** Where everyone goes on the paper: {spots: the closest first, the outside best match last, ringAt, last, rings, line: its arrow or null, arrow: what the arrow takes up}. */
export function layout({ place, near, match, miles, far, big = 1 }) {
  const unit = miles ? 1 : 1 / 1.609, rings = (miles ? [5, 10, 20, 40] : [10, 15, 30, 65]).map((n) => [n, n * unit]), reach = near.at(-1).miles;
  const last = (rings.find(([, m]) => m >= reach) || rings.at(-1))[1];
  // close by has more room than far away, and nobody lies on top of the visitor
  const ringAt = (m) => INNER + (OUTER - INNER) * Math.sqrt(Math.min(1, m / last));
  const said = (who) => ({ who, big, name: who.person.name.split(" ")[0], way: far(who) });
  let corner = null, line = null;
  // the best match lives outside the circle: at the edge of the paper, in their real direction
  if (match && !match.inPerson) {
    const s = { ...said(match), size: 25, kind: "match", ...spot(place, match.person, OUTER + 40) }, x = Math.min(W - 44, Math.max(44, s.x)), y = Math.min(H - 76, Math.max(52, s.y));
    const side = Math.abs(s.x - CX) > 60 ? Math.sign(s.x - CX) : 1;
    corner = { ...s, x: side * (x - CX) > 170 ? x : CX + side * 196, y: Math.abs(y - CY) > 176 ? y : CY + (y >= CY ? 1 : -1) * 196 };
    const a = Math.atan2(corner.y - CY, corner.x - CX);
    line = { a, from: OUTER * 0.62, to: Math.hypot(corner.x - CX, corner.y - CY) - corner.size - (Math.sin(a) > 0.2 ? 10 + 34 * big : 10) };
  }
  const arrow = line ? Array.from({ length: 9 }, (_, i) => { const r = line.from + ((line.to - line.from) * i) / 8; return [CX + r * Math.cos(line.a) - 5, CY + r * Math.sin(line.a) - 5, CX + r * Math.cos(line.a) + 5, CY + r * Math.sin(line.a) + 5]; }) : [];
  const people = near.slice(0, big > 1.2 ? 7 : 9).map((who, i) => ({ ...said(who), size: i ? 23 : 31, kind: who.person === match?.person ? (i ? "match" : "both") : i ? "" : "first", ...spot(place, who.person, ringAt(who.miles)) }));
  return { arrow, spots: [...apart(people, [...(corner ? boxes(corner) : []), ...arrow, [CX - 30, CY - 30, CX + 30, CY + 30]]), ...(corner ? [corner] : [])], ringAt, last, rings, line };
}
/** How much of the people's pictures, names and labels lie on each other, in square units of the paper. */
export const covered = ({ spots }) => spots.reduce((t, s, i) => t + spots.slice(0, i).reduce((n, o) => n + overlap(boxes(s), boxes(o)), 0), 0);

/** One person: a round photograph of their work (the first picture on their sheet), their name and how far they are. */
function person(s, { lookOf, open }, n) {
  const p = s.who.person, look = lookOf(p), R = s.size, id = `sm-pin-${n}`, g = draw("g", { class: `pin${s.kind ? ` is-${s.kind === "both" ? "first" : s.kind}` : ""}` });
  const clip = draw("clipPath", { id });
  clip.append(draw("circle", { cx: s.x, cy: s.y, r: R }));
  g.append(draw("title", {}, `Open ${p.name}’s profile`), clip, draw("circle", { cx: s.x, cy: s.y, r: R + 3.5, class: "pin-edge", style: `--pin:${look.accent}` }), draw("circle", { cx: s.x, cy: s.y, r: R, class: "pin-back" }));
  if (look.sheet) g.append(draw("image", { href: look.sheet, x: s.x - R, y: s.y - R * 1.04, width: R * 6, height: R * 5, preserveAspectRatio: "none", "clip-path": `url(#${id})` }));
  else if (look.cover) g.append(draw("image", { href: look.cover, x: s.x - R, y: s.y - R, width: R * 2, height: R * 2, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#${id})` }));
  const under = s.y + R + 4 + 15 * s.big;
  g.append(draw("text", { x: s.x, y: under, class: "pin-name" }, s.name), draw("text", { x: s.x, y: under + 15 * s.big, class: "pin-far" }, s.way));
  g.addEventListener("click", () => open(p.id));
  return g;
}

/**
 * drawMap(box, {place, near, match, miles, far, lookOf, open}): `near` are those close enough to visit, the closest
 * first; `match` is the best one for the style, wherever they live; `miles` is false where people count in kilometres.
 */
export function drawMap(box, { place, near, match, miles, far, lookOf, open }) {
  box.hidden = !near.length;
  if (!near.length) { box.replaceChildren(); return; }
  // drawn small, on a phone, the lettering is larger than the drawing
  const scale = Math.min((box.clientWidth || innerWidth - 40) / W, Math.max(innerHeight * 0.62, 380) / H), big = Math.min(1.4, Math.max(1, 0.95 / scale));
  const { spots, ringAt, last, rings, line, arrow } = layout({ place, near, match, miles, far, big });
  const away = match && !match.inPerson, said = `You, and ${near.length === 1 ? "one seamstress" : `${near.length} seamstresses`} close enough to visit. The closest is ${near[0].person.name}, ${far(near[0])} away.${away ? ` The best match, ${match.person.name}, is ${far(match)} away and sews by post.` : ""}`;
  const svg = draw("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": said, style: `--big:${big.toFixed(2)}` }), shown = rings.filter(([, m]) => m <= last).slice(-3).reverse();
  shown.forEach(([, m], i) => svg.append(draw("circle", { cx: CX, cy: CY, r: ringAt(m), class: `band band-${i}` })));
  const towns = draw("g", { class: "towns" });
  svg.append(towns);

  if (line) {
    const at = (r) => `${CX + r * Math.cos(line.a)} ${CY + r * Math.sin(line.a)}`;
    svg.append(draw("path", { d: `M${at(line.from)}L${at(line.to)}`, class: "post" }), draw("path", { d: "M-9 -5.5L0 0L-9 5.5", class: "post-tip", transform: `translate(${at(line.to)}) rotate(${(line.a * 180) / Math.PI})` }));
  }

  const [to] = spots, len = Math.hypot(to.x - CX, to.y - CY) - to.size, turn = (Math.atan2(to.y - CY, to.x - CX) * 180) / Math.PI;
  const tape = draw("g", { class: "tape", transform: `translate(${CX} ${CY}) rotate(${turn})` }), strip = draw("g", { class: "tape-strip" });
  strip.append(draw("rect", { x: 0, y: -9, width: len, height: 18 }));
  for (let i = 1; i * 6 < len - 3; i++) strip.append(draw("path", { d: `M${i * 6} -9v${i % 5 ? 5.5 : 10}` }));
  tape.append(strip);
  svg.append(tape);
  spots.slice().reverse().forEach((s, i) => svg.append(person(s, { lookOf, open }, i)));
  for (const tag of spots.map(tagOf)) if (tag) {
    const g = draw("g", { class: "pin-tag", transform: `translate(${tag.x} ${tag.y}) rotate(-3)` });
    g.append(draw("rect", { x: -tag.wide / 2, y: -17, width: tag.wide, height: 24 }), draw("text", { x: 0, y: 1.5 }, tag.words));
    svg.append(g);
  }
  const ringWords = [];
  for (const [n, m] of shown) { // how far each circle is, where nobody stands on it
    const r = ringAt(m), free = [-90, 90, -60, -120, 60, 120, 0, 180].map((d) => { const a = (d * Math.PI) / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; }).find(([x, y]) => spots.every((s) => Math.abs(s.x - x) > s.size + 36 * big || y < s.y - s.size - 36 || y > s.y + s.size + 46 * big) && ringWords.every(([wx, wy]) => Math.abs(wx - x) > 62 * big || Math.abs(wy - y) > 23 * big));
    if (!free) continue;
    ringWords.push(free);
    const words = `${n} ${miles ? "miles" : "km"}`, g = draw("g", { class: "ring-word", transform: `translate(${free[0]} ${free[1]}) scale(${big.toFixed(2)})` });
    g.append(draw("rect", { x: -29, y: -10, width: 58, height: 20, rx: 10 }), draw("text", { x: 0, y: 4.2 }, words));
    svg.append(g);
  }
  svg.append(draw("circle", { cx: CX, cy: CY, r: 28, class: "you" }), draw("text", { x: CX, y: CY + 5.5, class: "you-word" }, "You"));
  const key = document.createElement("p");
  key.className = "sm-key";
  key.textContent = away ? "Inside the circle you can visit for a fitting. Outside it, they sew by post." : "Everyone inside the circle is close enough for a fitting.";
  box.replaceChildren(svg, key);
  // the names of real towns, where there is room between the photographs
  townsNear(place, last, 40).then((list) => {
    const taken = spots.map((s) => [s.x - s.size - 26, s.y - s.size - 34, s.x + s.size + 26, s.y + s.size + 8 + 34 * big]).concat([[CX - 40, CY - 40, CX + 40, CY + 40]], arrow, [...svg.querySelectorAll(".ring-word")].map((g) => { const [x, y] = g.getAttribute("transform").match(/-?[\d.]+/g).map(Number); return [x - 32 * big, y - 13 * big, x + 32 * big, y + 13 * big]; }));
    let n = 0;
    for (const t of list) {
      const s = spot(place, t, ringAt(t.miles)), wide = t.name.length * 6.3 * big + 12, left = s.x > CX, b = [left ? s.x - wide : s.x - 5, s.y - 9 * big, left ? s.x + 5 : s.x + wide, s.y + 9 * big];
      const cross = [[b[0], b[1]], [b[0], b[3]], [b[2], b[1]], [b[2], b[3]]].some(([x, y]) => Math.hypot(x - CX, y - CY) > OUTER - 3);
      if (n >= (big > 1.2 ? 5 : 9) || t.name.length > 16 || cross || taken.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
      towns.append(draw("circle", { cx: s.x, cy: s.y, r: 2.6 }), draw("text", { x: s.x + (left ? -7 : 7), y: s.y + 4, "text-anchor": left ? "end" : "start" }, t.name));
      taken.push(b);
      n++;
    }
  });
}
