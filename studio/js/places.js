// Where a town or a postcode is, worked out in the visitor's own browser (places-data.js): nothing about
// the place is sent anywhere, and no map service is asked. No DOM here.
//
//   place(text)            async: {name, country, lat, lon, near, others} or null
//   miles(a, b)            the distance between two places as the crow flies
//   distanceWords(m, cc)   "3 miles", "under a mile", "12 km" where people count in kilometres

/** Parts of London and other names people type that the list knows by a postcode or another name. */
const ALSO = {
  shoreditch: "E2", dalston: "E8", tooting: "SW17", clapham: "SW4", soho: "W1D", "notting hill": "W11", greenwich: "SE10", lewisham: "SE13", wimbledon: "SW19", tottenham: "N17",
  deptford: "SE8", "stoke newington": "N16", chiswick: "W4", fulham: "SW6", streatham: "SW16", balham: "SW12", putney: "SW15", "finsbury park": "N4", dulwich: "SE21", "new cross": "SE14",
  bermondsey: "SE16", whitechapel: "E1", hampstead: "NW3", leyton: "E10", leytonstone: "E11", "elephant and castle": "SE17", hoxton: "N1", angel: "N1", "kings cross": "N1C", mayfair: "W1K", bow: "E3",
  newcastle: "Newcastle upon Tyne", kingston: "Kingston upon Thames", hull: "Kingston upon Hull", richmond: "TW10", "central london": "London", "north london": "N19", "south london": "SW2", "east london": "E8", "west london": "W12",
  "new york": "New York City", nyc: "New York City", brooklyn: "Brooklyn", bangalore: "Bengaluru", bombay: "Mumbai", madras: "Chennai", calcutta: "Kolkata", la: "Los Angeles", "san fran": "San Francisco", sf: "San Francisco", dc: "Washington", "washington dc": "Washington",
};
const COUNTRY = { uk: "GB", gb: "GB", "great britain": "GB", britain: "GB", england: "GB", scotland: "GB", wales: "GB", "northern ireland": "GB", us: "US", usa: "US", america: "US", uae: "AE", "south korea": "KR", korea: "KR", holland: "NL", czechia: "CZ" };
/** UK towns of 100,000 people or more come before a bigger namesake abroad ("Cambridge"); smaller ones come after ("Perth"). */
const BIG_UK = 95;

const flat = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const at = (s) => [parseInt(s.slice(-6, -3), 36) / 100 - 90, parseInt(s.slice(-3), 36) / 100 - 180];

let index = null;
/** The two lists as maps, made once: outward code -> [lat, lon], and town -> [{name, country, rank, at}]. */
export function read({ OUTCODES, TOWNS }) {
  const codes = new Map(), towns = new Map();
  for (const area of OUTCODES.split(";")) {
    const [letters, list] = area.split(":");
    for (const x of list.split(",")) codes.set(letters + x.slice(0, -6), at(x));
  }
  for (const line of TOWNS.split("\n")) {
    const country = line.slice(0, 2);
    line.slice(3).split(";").forEach((t, rank) => {
      const [name, packed] = t.split("|"), key = flat(name);
      if (!towns.has(key)) towns.set(key, []);
      towns.get(key).push({ name, country, rank, at: at(packed) });
    });
  }
  return { codes, towns };
}
const load = async () => (index ||= read(await import("./places-data.js")));

/** The biggest towns within `reach` miles of a place, for the names on a map: [{name, lat, lon, miles}]. */
export async function townsNear(from, reach, most = 12) {
  const { towns } = await load(), found = [];
  for (const list of towns.values()) for (const t of list) {
    if (Math.abs(t.at[0] - from.lat) > reach / 60) continue;
    const to = { name: t.name, lat: t.at[0], lon: t.at[1] }, away = miles(from, to);
    if (away > 2 && away <= reach && t.name !== from.name) found.push({ ...to, miles: away, rank: t.rank });
  }
  return found.sort((a, b) => a.rank - b.rank).slice(0, most);
}

/** One slip of the finger apart: a letter wrong, missing, added or swapped with its neighbour. */
function slip(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
let named = null;
function countryIn(words, towns) {
  if (COUNTRY[words]) return COUNTRY[words];
  if (!named) {
    named = new Map();
    const say = typeof Intl !== "undefined" && Intl.DisplayNames ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
    for (const list of towns.values()) for (const t of list) if (say && !named.has(t.country)) named.set(t.country, flat(say.of(t.country)));
  }
  for (const [code, name] of named) if (name === words) return code;
  return null;
}
export const countryName = (code) => { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code); } catch { return code; } };

const POSTCODE = /\b([a-z]{1,2}\d[a-z\d]?)\s*(\d[a-z]{2})?\b/i;
/**
 * The place in a town, a postcode (all of it or its first half) or "town, country", from the maps of read().
 * others: places of the same name elsewhere, to offer.
 */
export function placeIn(text, { codes, towns }) {
  const raw = String(text || "").slice(0, 80);
  const code = POSTCODE.exec(raw.trim());
  if (code) {
    // "SW1A1AA" reads as SW1A, "LS62AB" as LS6
    const whole = /^([a-z]{1,2}\d[a-z\d]?)(\d[a-z]{2})$/i.exec(raw.replace(/\s+/g, ""));
    let out = (whole ? whole[1] : code[1]).toUpperCase();
    if (!codes.has(out) && codes.has(out.slice(0, -1)) && /\d/.test(out.slice(0, -1))) out = out.slice(0, -1);
    if (codes.has(out)) { const [lat, lon] = codes.get(out); return { name: out, country: "GB", lat, lon, others: [] }; }
  }
  let said = flat(raw).replace(/^(?:i live |i am |im |were |we are |based )?(?:in|near|around|at|from|close to|by|to)\s+/, "").replace(/\b(?:please|thanks|area|city of)\b/g, " ").replace(/\s+/g, " ").trim();
  if (!said) return null;
  let country = null;
  // "Paris, France", "boston usa": the country is the last words
  const words = said.split(" ");
  for (let n = Math.min(3, words.length - 1); n > 0 && !country; n--) {
    country = countryIn(words.slice(-n).join(" "), towns);
    if (country) said = words.slice(0, -n).join(" ");
  }
  const also = ALSO[said];
  if (also && codes.has(also)) { const [lat, lon] = codes.get(also); return { name: raw.trim().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\b(And)\b/g, "and"), country: "GB", lat, lon, others: [] }; }
  let list = towns.get(also ? flat(also) : said);
  if (!list) for (const [key, l] of towns) if (key.startsWith(`${said} upon `) || key.startsWith(`${said} on `) || key === `${said} city`) { list = l; break; }
  // "Leeds West Yorkshire", "Hackney London": the place is the first words
  for (let n = said.split(" ").length - 1; n > 0 && !list; n--) list = towns.get(said.split(" ").slice(0, n).join(" "));
  let near = false;
  if (!list && said.length > 4) {
    // the UK's own towns first, the larger first
    let best = null;
    for (const [key, l] of towns) if (slip(said, key)) for (const t of l) { const score = (t.country === "GB" ? 0 : 1000) + t.rank; if (!best || score < best.score) best = { score, l }; }
    if (best) { list = best.l; near = true; }
  }
  if (!list) return null;
  const order = (t) => (t.country === country ? -1 : t.country === "GB" ? (t.rank < BIG_UK ? 0 : 2) : 1);
  const [first, ...rest] = [...list].sort((a, b) => order(a) - order(b) || a.rank - b.rank);
  if (country && first.country !== country) return null;
  return { name: first.name, country: first.country, lat: first.at[0], lon: first.at[1], ...(near ? { near } : {}), others: rest.slice(0, 2).map((t) => ({ name: t.name, country: t.country })) };
}
export const place = async (text) => placeIn(text, await load());

const rad = (d) => (d * Math.PI) / 180;
/** Miles between two places as the crow flies. */
export function miles(a, b) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** Which way b lies from a, in degrees clockwise from north. */
export function bearing(a, b) {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat)), x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}
const MILES = ["GB", "US"];
/** The distance as people there say it. The places are known to about a kilometre, so it is a whole number. */
export function distanceWords(m, country = "GB") {
  const inMiles = MILES.includes(country), n = Math.round(inMiles ? m : m * 1.609);
  const unit = inMiles ? (n === 1 ? "mile" : "miles") : "km";
  return n < 1 ? (inMiles ? "under a mile" : "under 1 km") : `${n.toLocaleString("en-GB")} ${unit}`;
}
