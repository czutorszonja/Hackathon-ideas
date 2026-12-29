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
  "new york": "New York City", nyc: "New York City", brooklyn: "Brooklyn", bangalore: "Bengaluru", bombay: "Mumbai", madras: "Chennai", calcutta: "Kolkata", la: "Los Angeles", "san fran": "San Francisco", sf: "San Francisco", hollywood: "Los Angeles", jersey: "JE2", guernsey: "GY1", "isle of man": "IM1", derry: "BT48", londonderry: "BT48", harlem: "New York City", queens: "New York City", bronx: "New York City", "the bronx": "New York City",
};
/** More of London by postcode, one line for each code. */
for (const [code, names] of Object.entries({
  NW1: "camden,camden town,euston,regents park", NW5: "kentish town", NW6: "kilburn,west hampstead", NW2: "cricklewood", NW4: "hendon", NW8: "st johns wood", NW10: "willesden,harlesden", NW11: "golders green", N8: "crouch end,hornsey", N10: "muswell hill",
  N5: "highbury", N6: "highgate", N7: "holloway", N9: "edmonton green", N12: "north finchley", N15: "seven sisters", N22: "wood green", N3: "finchley", EN1: "enfield,enfield town", EN5: "barnet", E5: "clapton,lower clapton", E9: "homerton,hackney wick", E8: "hackney",
  E7: "forest gate", E12: "manor park", E13: "plaistow", E14: "canary wharf,poplar,isle of dogs", E15: "stratford london", E17: "walthamstow", E18: "south woodford", E6: "east ham", W2: "paddington,bayswater", W5: "ealing", W3: "acton", W6: "hammersmith", W8: "kensington",
  W9: "maida vale", W10: "ladbroke grove,north kensington", W12: "shepherds bush", W13: "west ealing", W14: "west kensington", WC1B: "bloomsbury", WC2E: "covent garden", SW1V: "pimlico,victoria london", SW1X: "belgravia", SW3: "chelsea", SW5: "earls court", SW7: "south kensington",
  SW8: "vauxhall", SW9: "stockwell", SW2: "brixton", SW11: "battersea", SW13: "barnes", SW14: "mortlake,east sheen", SW18: "wandsworth", SW20: "raynes park", SE1: "southwark,waterloo,borough", SE3: "blackheath", SE4: "brockley", SE5: "camberwell", SE6: "catford", SE7: "charlton",
  SE9: "eltham", SE11: "kennington", SE15: "peckham", SE18: "woolwich", SE19: "crystal palace,upper norwood", SE20: "penge", SE22: "east dulwich", SE23: "forest hill", SE24: "herne hill", SE25: "south norwood", SE26: "sydenham", SE27: "west norwood", EC1V: "clerkenwell,old street", EC2Y: "barbican", CR0: "croydon",
})) for (const n of names.split(",")) ALSO[n] ||= code;
const COUNTRY = { uk: "GB", gb: "GB", "great britain": "GB", britain: "GB", england: "GB", scotland: "GB", wales: "GB", "northern ireland": "GB", us: "US", usa: "US", america: "US", uae: "AE", "south korea": "KR", korea: "KR", holland: "NL", czechia: "CZ" };
/** Too big to measure from: the answer is "which town?" (with every country's name, countryIn). */
const COUNTIES = new Set("bedfordshire,berkshire,buckinghamshire,cambridgeshire,cheshire,cornwall,county durham,cumbria,derbyshire,devon,dorset,east sussex,west sussex,sussex,essex,gloucestershire,hampshire,herefordshire,hertfordshire,kent,lancashire,leicestershire,lincolnshire,merseyside,norfolk,northamptonshire,northumberland,nottinghamshire,oxfordshire,rutland,shropshire,somerset,staffordshire,suffolk,surrey,teesside,tyneside,tyne and wear,warwickshire,west midlands,midlands,wiltshire,worcestershire,yorkshire,north yorkshire,south yorkshire,west yorkshire,east yorkshire,east anglia,cotswolds,lake district,pembrokeshire,highlands,fife,europe".split(","));
/** The states and provinces people put after a town: their names, and the middle of each, to tell one Portland from the other. */
const STATES = {};
for (const x of ("al,alabama,33,-87;ak,alaska,63,-150;az,arizona,34,-112;ar,arkansas,35,-92;ca,california,36,-119;co,colorado,39,-105;ct,connecticut,41.6,-73;de,delaware,39,-75.5;dc,district of columbia,38.9,-77;fl,florida,28,-82;ga,georgia,33,-84;hi,hawaii,21,-157;id,idaho,44,-115;il,illinois,41,-89;in,indiana,40,-86;ia,iowa,42,-93;ks,kansas,38.5,-97;"
  + "ky,kentucky,37.7,-85;la,louisiana,30.5,-91.5;me,maine,44.5,-70;md,maryland,39,-76.7;ma,massachusetts,42.3,-71.8;mi,michigan,43,-84.5;mn,minnesota,45.5,-94;ms,mississippi,32.5,-90;mo,missouri,38.5,-92.5;mt,montana,46.5,-110;ne,nebraska,41,-98;nv,nevada,38,-117;nh,new hampshire,43.2,-71.5;nj,new jersey,40.3,-74.5;nm,new mexico,34.5,-106;"
  + "ny,new york,41.5,-75;nc,north carolina,35.5,-79.5;nd,north dakota,47,-100;oh,ohio,40.3,-82.8;ok,oklahoma,35.5,-97;or,oregon,44.5,-122;pa,pennsylvania,40.5,-77.5;ri,rhode island,41.7,-71.5;sc,south carolina,34,-81;sd,south dakota,44,-99;tn,tennessee,35.8,-86.5;tx,texas,31.5,-98;ut,utah,40.5,-111.8;vt,vermont,44,-72.7;va,virginia,37.5,-78;"
  + "wa,washington,47.5,-121;wv,west virginia,38.7,-80.8;wi,wisconsin,44,-89;wy,wyoming,43,-107.5;on,ontario,44.5,-79.5,CA;qc,quebec,46.5,-72,CA;bc,british columbia,50,-122,CA;ab,alberta,52.5,-114,CA;mb,manitoba,50.5,-98,CA;sk,saskatchewan,51.5,-106,CA;ns,nova scotia,45,-63.5,CA;nb,new brunswick,46.3,-66,CA;nl,newfoundland,48,-55,CA;nsw,new south wales,-33,150,AU;vic,victoria,-37.5,145,AU;qld,queensland,-24,150,AU;tas,tasmania,-42.5,147,AU;act,australian capital territory,-35.3,149,AU;sa,south australia,-34,138,AU;xx,western australia,-31,118,AU").split(";")) {
  const [code, name, lat, lon, country = "US"] = x.split(",");
  STATES[code] = STATES[name] = { country, lat: Number(lat), lon: Number(lon), said: name.replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace("District Of Columbia", "DC") };
}
/** UK towns of 100,000 people or more come before a bigger namesake abroad ("Cambridge"); smaller ones come after ("Perth"). */
const BIG_UK = 95;
/** The largest of them: nobody who types "Manchester" is asked which one. */
const SURE = 50;

const flat = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’'.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const at = (s) => [parseInt(s.slice(-6, -3), 36) / 100 - 90, parseInt(s.slice(-3), 36) / 100 - 180];

/** Towns people type that are too small for the list, or missing from it: name, country, place. */
const MORE = "Washington|US|38.9|-77.04;Cambridge|US|42.37|-71.11;Palo Alto|US|37.44|-122.14;Mountain View|US|37.39|-122.08;Berkeley|US|37.87|-122.27;Santa Monica|US|34.02|-118.49;Pasadena|US|34.15|-118.14;Salt Lake City|US|40.76|-111.89;Portland|US|43.66|-70.26;Manchester|US|42.99|-71.46;Providence|US|41.82|-71.41;New Haven|US|41.31|-72.92;Hartford|US|41.76|-72.67;Savannah|US|32.08|-81.09;Charleston|US|32.78|-79.93;Santa Fe|US|35.69|-105.94;Boulder|US|40.01|-105.27;Ann Arbor|US|42.28|-83.74;Princeton|US|40.35|-74.66;Hoboken|US|40.74|-74.03;Luxembourg|LU|49.61|6.13;Bern|CH|46.95|7.45;Reykjavik|IS|64.15|-21.94;Valletta|MT|35.9|14.51;Monaco|MC|43.73|7.42;Galway|IE|53.27|-9.05;Limerick|IE|52.66|-8.63;Québec City|CA|46.81|-71.21;Ghent|BE|51.05|3.72;Bruges|BE|51.21|3.22;Antwerp|BE|51.22|4.4;Szeged|HU|46.25|20.15;Pécs|HU|46.07|18.23;Győr|HU|47.69|17.63;Miskolc|HU|48.1|20.78;Kecskemét|HU|46.91|19.69;Eger|HU|47.9|20.38;Sopron|HU|47.68|16.59;Szentendre|HU|47.67|19.08";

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
  for (const x of MORE.split(";")) {
    const [name, country, lat, lon] = x.split("|"), key = flat(name);
    if (!towns.has(key)) towns.set(key, []);
    towns.get(key).push({ name, country, rank: 400, more: true, at: [Number(lat), Number(lon)] });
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

/** "France", "Essex": the name to say back when a place is too big to measure from, or null. */
export async function tooBig(text) {
  const { towns } = await load(), said = flat(text).replace(/^(?:i live |i am |im |were |we are |based )?(?:in|near|around|at|from)\s+/, "").replace(/^the /, "");
  const code = COUNTIES.has(said) ? "GB" : countryIn(said, towns) || (STATES[said] && said.length > 2 && !towns.has(said) ? STATES[said].country : null);
  return code && !(towns.get(said) || []).some((t) => t.country === code && !COUNTRY[said]) ? String(text).trim().replace(/\b[a-z]/g, (c) => c.toUpperCase()).slice(0, 40) : null;
}

const POSTCODE = /\b([a-z]{1,2}\d[a-z\d]?)\s*(\d[a-z]{2})?\b/i;
/**
 * The place in a town, a postcode (all of it or its first half) or "town, country", from the maps of read().
 * others: places of the same name elsewhere, to offer.
 */
export function placeIn(text, { codes, towns }) {
  const raw = String(text || "").slice(0, 80);
  const code = POSTCODE.exec(raw.trim());
  // "M5V 2T6" is Toronto's and "W91 X123" Ireland's: a British code leaves no other numbers behind
  if (code && !/\d/.test(raw.trim().replace(code[0], " "))) {
    // "SW1A1AA" reads as SW1A, "LS62AB" as LS6
    const whole = /^([a-z]{1,2}\d[a-z\d]?)(\d[a-z]{2})$/i.exec(raw.replace(/\s+/g, ""));
    let out = (whole ? whole[1] : code[1]).toUpperCase();
    if (!codes.has(out) && codes.has(out.slice(0, -1)) && /\d/.test(out.slice(0, -1))) out = out.slice(0, -1);
    if (codes.has(out)) { const [lat, lon] = codes.get(out); return { name: out, country: "GB", lat, lon, others: [] }; }
  }
  let said = flat(raw).replace(/^(?:i live |i am |im |were |we are |based )?(?:in|near|around|at|from|close to|by|to)\s+/, "").replace(/\b(?:please|thanks|area|city of)\b/g, " ").replace(/\s+/g, " ").trim();
  if (!said) return null;
  let country = null, state = null;
  // "Portland, Maine, United States" is Portland, Maine
  const typed = raw.trim().replace(/(\S+\s*,?\s*\S+),?\s+(?:united states|u\.?s\.?a\.?|canada|australia)$/i, (all, before) => (STATES[flat(before).split(" ").at(-1)] || STATES[flat(before).split(" ").slice(-2).join(" ")] ? before : all));
  if (typed !== raw.trim()) said = flat(typed);
  const words = said.split(" ");
  // "Cambridge, MA", "Portland Oregon": the state is the last words; two letters count after a comma or in capitals
  for (let n = Math.min(2, words.length - 1); n > 0 && !state; n--) {
    const last = words.slice(-n).join(" "), at_ = STATES[last], town = words.slice(0, -n).join(" ");
    if (!at_ || (last.length === 2 && !/,\s*[a-z]\.?[a-z]\.?\s*$/i.test(typed) && !/\s[A-Z]{2}\s*$/.test(typed))) continue;
    for (const where of last === "wa" ? [at_, STATES["western australia"]] : [at_]) { // "Perth, WA" is not in Washington
      const there = ((ALSO[town] && towns.get(flat(ALSO[town]))) || towns.get(town) || towns.get(`${town} city`) || []).filter((t) => t.country === where.country);
      const far = (t) => miles({ lat: t.at[0], lon: t.at[1] }, where), best = there.sort((a, b) => far(a) - far(b))[0];
      if (best && far(best) < 420) return { name: `${best.name}, ${where.said}`, state: true, country: best.country, lat: best.at[0], lon: best.at[1], others: [] };
    }
    if (!["georgia", "victoria"].includes(last)) return null; // a town we don't have there: better none than one with its name in Britain
    state = at_;
  }
  if (said === "dc" || said === "washington dc") country = "US";
  // "Paris, France", "boston usa": the country is the last words
  for (let n = Math.min(3, words.length - 1); n > 0 && !country; n--) {
    country = countryIn(words.slice(-n).join(" "), towns);
    if (country) said = words.slice(0, -n).join(" ");
  }
  // "Camden, London" is Camden
  if (!country && /.\slondon$/.test(said) && (ALSO[said.slice(0, -7)] || !towns.has(said))) said = ALSO[said.slice(0, -7)] ? said.slice(0, -7) : said;
  if (!country && (COUNTIES.has(said) || (countryIn(said, towns) && !(towns.get(said) || towns.get(`${said} city`) || []).some((t) => t.country === countryIn(said, towns) && !COUNTRY[said])))) return null;
  // a country that was named comes first: "Richmond, USA" is not Richmond by the Thames
  const also = country && country !== "GB" && (towns.get(said) || []).some((t) => t.country === country) ? null : ALSO[said];
  if (also && codes.has(also) && (!country || country === "GB")) { const [lat, lon] = codes.get(also); return { name: raw.trim().replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/\b(And)\b/g, "and"), country: "GB", lat, lon, others: [] }; }
  let list = towns.get(also && !codes.has(also) ? flat(also) : said);
  if (!list) for (const [key, l] of towns) if (key.startsWith(`${said} upon `) || key.startsWith(`${said} on `) || key === `${said} city`) { list = l; break; }
  // "Leeds West Yorkshire", "Hackney London": the place is the first words
  for (let n = said.split(" ").length - 1; n > 0 && !list; n--) list = towns.get(said.split(" ").slice(0, n).join(" "));
  let near = false;
  if (!list && said.length > 4) {
    // the UK's own towns first, the larger first
    let best = null;
    for (const [key, l] of towns) if (slip(said, key)) for (const t of l) { const score = (t.country === "GB" ? 0 : 1000) + t.rank; if (!best || score < best.score) best = { score, l }; }
    if (best) { list = best.l; near = true; }
    const area = !best && Object.keys(ALSO).find((key) => slip(said, key));
    if (area) return { ...placeIn(area, { codes, towns }), near: true };
  }
  if (!list) return null;
  const exact = (t) => Number(flat(t.name) === t.name.toLowerCase()) * Number(/^[\x20-\x7e]*$/.test(raw)); // "San Jose" without the accent is the American one
  const order = (t) => (t.country === country ? -1 : t.country === "GB" ? (t.rank < BIG_UK ? 0 : 2) : 1);
  const [first, ...rest] = [...list].sort((a, b) => order(a) - order(b) || exact(b) - exact(a) || a.rank - b.rank);
  if (country && first.country !== country) return null;
  return { name: first.name, country: first.country, lat: first.at[0], lon: first.at[1], ...(near ? { near } : {}), ...(first.country === "GB" && first.rank < SURE ? { sure: true } : {}), others: rest.filter((t) => !t.more).slice(0, 2).map((t) => ({ name: t.name, country: t.country })) };
}
/** The place as people would type it again: "Leeds", "Perth, Australia", "Portland, Maine". */
export const placeWords = (p) => (p.state || (p.country === "GB" && (p.sure || !(p.others || []).length)) ? p.name : `${p.name}, ${countryName(p.country)}`);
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
