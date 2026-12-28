// The map on the Seamstresses page: you in the middle, the circle a fitting can be travelled in, real towns
// for bearings, the people who sew there as small photographs, a tape measure to the closest, and an arrow to
// the best match when they live further away. Drawn here from the distances; no map service is asked.
import { bearing, townsNear } from "./places.js";

const W = 500, H = 540, CX = W / 2, CY = 262, INNER = 104, OUTER = 204, SVG = "http://www.w3.org/2000/svg";
const draw = (tag, attrs, text) => { const e = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
const spot = (from, to, r) => { const a = ((bearing(from, to) - 90) * Math.PI) / 180; return { a, r, x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) }; };

/** Photographs that would lie on each other move round their ring, so their distance stays true. */
function apart(spots) {
  for (let turn = 0; turn < 160; turn++) {
    let moved = false;
    for (let i = 0; i < spots.length; i++) for (let j = 0; j < i; j++) {
      const [p, q] = [spots[i], spots[j]], wide = p.size + q.size + 16, high = p.size + q.size + 40;
      if (((p.x - q.x) / wide) ** 2 + ((p.y - q.y) / high) ** 2 >= 1) continue;
      const way = Math.sin(p.a - q.a) >= 0 ? 1 : -1;
      for (const [s, d] of [[p, way], [q, -way]]) { s.a += d * 0.035; s.x = CX + s.r * Math.cos(s.a); s.y = CY + s.r * Math.sin(s.a); }
      moved = true;
    }
    if (!moved) break;
  }
  return spots;
}

/** One person: a round photograph of their work (the first picture on their sheet), their name and how far they are. */
function person(s, { lookOf, far, open }, n) {
  const p = s.who.person, look = lookOf(p), R = s.size, id = `sm-pin-${n}`, g = draw("g", { class: `pin${s.kind ? ` is-${s.kind}` : ""}` });
  const clip = draw("clipPath", { id });
  clip.append(draw("circle", { cx: s.x, cy: s.y, r: R }));
  g.append(draw("title", {}, `Open ${p.name}’s profile`), clip, draw("circle", { cx: s.x, cy: s.y, r: R + 3.5, class: "pin-edge", style: `--pin:${look.accent}` }), draw("circle", { cx: s.x, cy: s.y, r: R, class: "pin-back" }));
  if (look.sheet) g.append(draw("image", { href: look.sheet, x: s.x - R, y: s.y - R * 1.04, width: R * 6, height: R * 5, preserveAspectRatio: "none", "clip-path": `url(#${id})` }));
  else if (look.cover) g.append(draw("image", { href: look.cover, x: s.x - R, y: s.y - R, width: R * 2, height: R * 2, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#${id})` }));
  const under = s.y + R + 19;
  g.append(draw("text", { x: s.x, y: under, class: "pin-name" }, p.name.split(" ")[0]), draw("text", { x: s.x, y: under + 15, class: "pin-far" }, far(s.who)));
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
  const unit = miles ? 1 : 1 / 1.609, rings = (miles ? [5, 10, 20, 40] : [10, 15, 30, 65]).map((n) => [n, n * unit]), reach = near.at(-1).miles;
  const last = (rings.find(([, m]) => m >= reach) || rings.at(-1))[1];
  // close by has more room than far away, and nobody lies on top of the visitor
  const ringAt = (m) => INNER + (OUTER - INNER) * Math.sqrt(Math.min(1, m / last));
  const away = match && !match.inPerson, said = `You, and ${near.length === 1 ? "one seamstress" : `${near.length} seamstresses`} close enough to visit. The closest is ${near[0].person.name}, ${far(near[0])} away.${away ? ` The best match, ${match.person.name}, is ${far(match)} away and sews by post.` : ""}`;
  const svg = draw("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": said }), shown = rings.filter(([, m]) => m <= last).slice(-3).reverse();
  shown.forEach(([, m], i) => svg.append(draw("circle", { cx: CX, cy: CY, r: ringAt(m), class: `band band-${i}` })));
  const towns = draw("g", { class: "towns" });
  svg.append(towns);

  const spots = apart(near.slice(0, 9).map((who, i) => ({ who, size: i ? 23 : 31, kind: i ? (who.person === match?.person ? "match" : "") : "first", ...spot(place, who.person, ringAt(who.miles)) })));
  // the best match lives outside the circle: at the edge of the paper, in their real direction
  if (away) {
    const s = { who: match, size: 25, kind: "match", ...spot(place, match.person, OUTER + 40) }, x = Math.min(W - 44, Math.max(44, s.x)), y = Math.min(H - 76, Math.max(52, s.y));
    const side = Math.abs(s.x - CX) > 60 ? Math.sign(s.x - CX) : 1, corner = { ...s, x: side * (x - CX) > 170 ? x : CX + side * 196, y: Math.abs(y - CY) > 176 ? y : CY + (y >= CY ? 1 : -1) * 196 };
    const a = Math.atan2(corner.y - CY, corner.x - CX), from = OUTER * 0.62, to = Math.hypot(corner.x - CX, corner.y - CY) - corner.size - (Math.sin(a) > 0.2 ? 44 : 10), at = (r) => `${CX + r * Math.cos(a)} ${CY + r * Math.sin(a)}`;
    svg.append(draw("path", { d: `M${at(from)}L${at(to)}`, class: "post" }), draw("path", { d: "M-9 -5.5L0 0L-9 5.5", class: "post-tip", transform: `translate(${at(to)}) rotate(${(a * 180) / Math.PI})` }));
    spots.push(corner);
  }

  const [to] = spots, len = Math.hypot(to.x - CX, to.y - CY) - to.size, turn = (Math.atan2(to.y - CY, to.x - CX) * 180) / Math.PI;
  const tape = draw("g", { class: "tape", transform: `translate(${CX} ${CY}) rotate(${turn})` }), strip = draw("g", { class: "tape-strip" });
  strip.append(draw("rect", { x: 0, y: -9, width: len, height: 18 }));
  for (let i = 1; i * 6 < len - 3; i++) strip.append(draw("path", { d: `M${i * 6} -9v${i % 5 ? 5.5 : 10}` }));
  tape.append(strip);
  svg.append(tape);
  spots.slice().reverse().forEach((s, i) => svg.append(person(s, { lookOf, far, open }, i)));
  for (const s of spots) if (s.kind) {
    const words = s.kind === "first" ? (match?.person === s.who.person ? "Closest, best match" : "Closest") : "Best match", wide = words.length * 8.1 + 18, x = Math.min(W - wide / 2 - 4, Math.max(wide / 2 + 4, s.x)), y = s.y - s.size - 8;
    const tag = draw("g", { class: "pin-tag", transform: `translate(${x} ${y}) rotate(-3)` });
    tag.append(draw("rect", { x: -wide / 2, y: -17, width: wide, height: 24 }), draw("text", { x: 0, y: 1.5 }, words));
    svg.append(tag);
  }
  for (const [n, m] of shown) { // how far each circle is, where nobody stands on it
    const r = ringAt(m), free = [-90, 90, -60, -120, 60, 120, 0, 180].map((d) => { const a = (d * Math.PI) / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; }).find(([x, y]) => spots.every((s) => Math.abs(s.x - x) > s.size + 36 || y < s.y - s.size - 36 || y > s.y + s.size + 46));
    if (!free) continue;
    const words = `${n} ${miles ? "miles" : "km"}`, g = draw("g", { class: "ring-word", transform: `translate(${free[0]} ${free[1]})` });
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
    const taken = spots.map((s) => [s.x - s.size - 26, s.y - s.size - 34, s.x + s.size + 26, s.y + s.size + 42]).concat([[CX - 40, CY - 40, CX + 40, CY + 40]], [...svg.querySelectorAll(".ring-word")].map((g) => { const [x, y] = g.getAttribute("transform").match(/-?[\d.]+/g).map(Number); return [x - 32, y - 13, x + 32, y + 13]; }));
    let n = 0;
    for (const t of list) {
      const s = spot(place, t, ringAt(t.miles)), wide = t.name.length * 6.3 + 12, left = s.x > CX, b = [left ? s.x - wide : s.x - 5, s.y - 9, left ? s.x + 5 : s.x + wide, s.y + 9];
      const cross = [[b[0], b[1]], [b[0], b[3]], [b[2], b[1]], [b[2], b[3]]].some(([x, y]) => Math.hypot(x - CX, y - CY) > OUTER - 3);
      if (n >= 9 || t.name.length > 16 || cross || taken.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
      towns.append(draw("circle", { cx: s.x, cy: s.y, r: 2.6 }), draw("text", { x: s.x + (left ? -7 : 7), y: s.y + 4, "text-anchor": left ? "end" : "start" }, t.name));
      taken.push(b);
      n++;
    }
  });
}
