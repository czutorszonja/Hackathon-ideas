// What a design costs: the pattern licence, and the garment made to order. The licence is the maker's fee
// for the pattern. Made to order adds the cloth, for both sides (every piece is cut twice, because the
// clothes turn inside out: the cloth it is shown in outside, the studio's black wool crepe inside, as "Try on"
// wears it), and a maker's hours. Demo prices: nothing is bought and no payment is taken.
import { METRES } from "./cloth-needs.js";
import { cloth as swatch } from "./swatches.js";

/** The cloth on the inside of a marketplace design. */
export const INSIDE = "wool-crepe/ink";

/** A maker's rate, in pounds an hour. */
export const HOURLY = 15;
/** The hours each kind of piece takes to cut and sew, both sides (a sleeve and a leg are a pair). */
export const HOURS = { bodice: 6, sleeve: 2, "skirt-base": 3, "skirt-length": 2, "shorts-base": 4, "trouser-leg": 3 };
/** The pattern licence of one of the studio's own twelve pieces. */
export const HOUSE_LICENCE = 20;

const pounds = (n) => Math.round(n * 100) / 100;
/** To the nearest £5: the total is an estimate, and reads as one. */
const about = (n) => Math.round(n / 5) * 5;
const hoursOf = (kinds) => kinds.reduce((t, k) => t + (HOURS[k] || 0), 0);

/**
 * A marketplace design made to order in a cloth.
 *
 * :param item: a listing (collective-data.js), or one piece of it (item.set is the whole design)
 * :param f: the cloth (swatches.js), or undefined for a colour the shop does not sell
 * :param own: the maker's own cloth, which METRES was measured on
 * :return: {licence, metres, inside, cloth, hours, making, total}: metres of f outside and of black wool crepe
 *   inside, the rest in pounds, or null when the cloth it needs is not known
 */
export function madeToOrder(item, f, own = f) {
  const known = METRES[item.id];
  if (!known || !f) return null;
  // a narrower cloth takes more of it
  const [outside, inside] = known, lining = swatch(INSIDE);
  const metres = Math.ceil(outside * ((own && own.width) || f.width) / f.width * 10 - 1e-6) / 10;
  const hours = hoursOf(item.parts.map((p) => p.kind));
  const cloth = pounds(metres * f.price + inside * lining.price);
  const making = hours * HOURLY;
  return { licence: item.price, metres, inside, cloth, hours, making, total: about(item.price + cloth + making) };
}

/**
 * The outfit on the figure made to order.
 *
 * :param pieces: [{kind, design, licence}]; design and licence are null for the studio's own pieces
 * :param clothGBP: its cloth at the shop's prices, both sides, or null when a colour is not sold there
 * :return: {patternsGBP, clothGBP, makingHours, makingGBP, totalGBP}, or null
 */
export function outfitMade(pieces, clothGBP) {
  if (!pieces.length || clothGBP == null) return null;
  const licences = new Map(pieces.map((p, i) => [p.design || `own ${i}`, p.licence ?? HOUSE_LICENCE])); // a skirt in two parts has one licence
  const patternsGBP = [...licences.values()].reduce((t, n) => t + n, 0);
  const makingHours = hoursOf(pieces.map((p) => p.kind));
  const makingGBP = makingHours * HOURLY;
  return { patternsGBP, clothGBP: pounds(clothGBP), makingHours, makingGBP, totalGBP: about(patternsGBP + clothGBP + makingGBP) };
}
