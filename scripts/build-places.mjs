// Writes studio/js/places-data.js: where the first half of every UK postcode and the towns of the world
// are, to about a kilometre, so "the closest seamstress" is worked out in the visitor's own browser and no
// place is sent anywhere.
//
//   node scripts/build-places.mjs <postcodes.csv> <all-the-cities folder>
//
//   postcodes.csv      github.com/Gibbs/uk-postcodes (CC0 1.0): outward codes with latitude and longitude
//   all-the-cities     npm package 3.1.0 (MIT) with its dependency pbf; the places are GeoNames' (CC BY 4.0)
//
// A place is packed as two base-36 numbers, hundredths of a degree from 90° S and 180° W.
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [csv, folder] = process.argv.slice(2);
if (!csv || !folder) throw new Error("node scripts/build-places.mjs <postcodes.csv> <all-the-cities folder>");
const pack = (lat, lon) => Math.round((lat + 90) * 100).toString(36).padStart(3, "0") + Math.round((lon + 180) * 100).toString(36).padStart(3, "0");

const areas = new Map();
for (const line of (await readFile(csv, "utf8")).split("\n").slice(1)) {
  const [code, , , lat, lon] = line.split(",");
  const m = /^([A-Z]{1,2})(\d[A-Z\d]?)$/.exec(code || "");
  // (a few codes in the list have no place of their own)
  if (!m || !Number(lat) || Number(lat) < 49 || Number(lat) > 61) continue;
  if (!areas.has(m[1])) areas.set(m[1], new Map());
  areas.get(m[1]).set(m[2], pack(Number(lat), Number(lon)));
}
const outcodes = [...areas].sort(([a], [b]) => (a < b ? -1 : 1)).map(([area, of]) => `${area}:${[...of].map(([d, at]) => d + at).join(",")}`).join(";");

const cities = createRequire(import.meta.url)(resolve(folder, "index.js"));
const wanted = (c) => (c.country === "GB" ? c.population >= 3000 || (!c.population && /^PPL/.test(c.featureCode)) : c.country === "IE" ? c.population >= 5000 : c.population >= 200000);
const kept = new Map();
for (const c of cities.filter(wanted).sort((a, b) => b.population - a.population)) {
  const key = `${c.name.toLowerCase()}|${c.country}`;
  if (!kept.has(key) && !/[|;,]/.test(c.name)) kept.set(key, c);
}
const byCountry = new Map();
for (const c of kept.values()) {
  if (!byCountry.has(c.country)) byCountry.set(c.country, []);
  byCountry.get(c.country).push(`${c.name}|${pack(c.loc.coordinates[1], c.loc.coordinates[0])}`);
}
const towns = [...byCountry].sort(([a], [b]) => (a < b ? -1 : 1)).map(([cc, list]) => `${cc}:${list.join(";")}`).join("\n");

await writeFile(new URL("../studio/js/places-data.js", import.meta.url), `// Written by scripts/build-places.mjs; do not edit by hand. Read by places.js.
// OUTCODES: the first half of each UK postcode (github.com/Gibbs/uk-postcodes, CC0 1.0).
// TOWNS: the towns of the UK and Ireland and the larger cities of the world, per country, the largest first
// (GeoNames, geonames.org, CC BY 4.0, by way of the npm package all-the-cities, MIT; cut to names and places).
export const OUTCODES = ${JSON.stringify(outcodes)};
export const TOWNS = ${JSON.stringify(towns)};
`);
console.log(`${[...areas.values()].reduce((n, a) => n + a.size, 0)} outward codes, ${kept.size} towns in ${byCountry.size} countries`);
