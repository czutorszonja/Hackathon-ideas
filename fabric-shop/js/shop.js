// The Remnant Room — page logic.
// One page object (App.page) owns all state. The page's own buttons and forms call the
// same methods an assistant will call later, so both follow one set of rules.
// Every operation that can't be done returns {ok:false, reason, field} and changes
// nothing. Methods only throw on genuine bugs.
// Nothing here touches the DOM at import time, so tests can run in plain Node.
import { FABRICS, SHOP, GOOD_FOR_LABELS, REVERSIBLE_PAIRS, CAPSULE_CUTS } from "./catalog.js";
import { ShelfStore, drawShelf, makeById, parseShelfHash } from "./shelf.js";

const MIN_CUT = SHOP.cutting.minCutMetres; // 0.5
const STEP = SHOP.cutting.stepMetres; // 0.1
const MAX_STRING = 200;
const DRAPES = ["crisp", "medium", "fluid"];
const SEARCH_KEYS = ["query", "fibre", "colour", "minWidthCm", "goodFor", "maxPricePerMetre", "stretch", "directional", "minMetres"];
const FILTER_KEYS = ["query", "fibre", "colourFamily", "minWidthCm", "goodFor"];
const ORDER_KEYS = ["name", "email", "fulfilment", "address", "expectedVersion"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// The page's quick cloth chips: each sets the search to its cloth (index.html has the buttons).
const CLOTH_CHIPS = [["chip-crepe", "Crepe"], ["chip-cotton", "Cotton"], ["chip-denim", "Denim"], ["chip-silk", "Silk"], ["chip-velvet", "Velvet"]];
// Case- and accent-insensitive text for search, so "challis" finds "challís" and "creme" finds "crème".
const foldText = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// A UK postcode anywhere in the address, in the official format (outward code, spaces or
// none, inward code), such as "LS1 4AP", "sw1a1aa" or "HM1 1AA". A no-break space (which
// some phones and pasted addresses use) counts as a space.
export const UK_POSTCODE_RE = /(?:^|[^A-Za-z0-9])[A-Za-z]{1,2}[0-9][A-Za-z0-9]?[ \t\u00a0\u202f]*[0-9][ABD-HJLNP-UW-Zabd-hjlnp-uw-z]{2}(?![A-Za-z0-9])/;

// ---------- helpers (exported for tests and the view) ----------

export function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

/** 1250 -> "£12.50", 123456 -> "£1,234.56". */
export function formatPence(pence) {
  if (!Number.isInteger(pence)) throw new TypeError(`formatPence needs whole pence, got ${pence}`);
  const sign = pence < 0 ? "-" : "";
  const abs = Math.abs(pence);
  const pounds = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}£${pounds}.${String(abs % 100).padStart(2, "0")}`;
}

/** Metres held as whole tenths, so 0.1 + 0.2 never drifts. */
const toTenths = (m) => Math.round(m * 10);
const fromTenths = (t) => t / 10;
const fmtMetres = (m) => `${Number(m.toFixed(1))} m`;
// A colour with less than the smallest cut left is on request: the shop can be asked to find more,
// but it never goes in a bag (nothing is promised that the shop does not have).
const isOnRequest = (colour) => colour.stockMetres < MIN_CUT;
const onRequestReason = (fabric, colour) => `${fabric.name} in ${colour.name} is out of stock: on request, so ask the shop for it (${SHOP.email}). It cannot go in a bag.`;
const pencePerMetre = (fabric) => Math.round(fabric.pricePerMetre * 100);
/** Price of a cut: pence per metre x tenths / 10, rounded to the nearest penny (half up). */
const cutPence = (fabric, metres) => Math.round((pencePerMetre(fabric) * toTenths(metres)) / 10);

function refuse(reason, field, extra = {}) {
  return { ok: false, reason, field, ...extra };
}

function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function unknownKey(input, allowed, where) {
  const bad = Object.keys(input).find((k) => !allowed.includes(k));
  return bad ? refuse(`"${bad}" isn't something ${where} understands. Use: ${allowed.join(", ")}.`, bad) : null;
}

function toNumber(raw) {
  if (typeof raw === "number") return raw;
  if (typeof raw === "string" && raw.trim() !== "" && !Number.isNaN(Number(raw))) return Number(raw);
  return NaN;
}

/**
 * Validate a cut length. allowZero lets setBasketMetres use 0 to remove a line.
 * Returns {ok:true, metres} or a refusal on `field`.
 */
export function validateMetres(raw, { allowZero = false, field = "metres" } = {}) {
  const n = toNumber(raw);
  if (!Number.isFinite(n)) return refuse("Metres must be a number, for example 1.5.", field);
  if (n < 0) return refuse("Metres can't be negative.", field);
  if (allowZero && n === 0) return { ok: true, metres: 0 };
  if (Math.abs(n * 10 - Math.round(n * 10)) > 1e-6) {
    const down = Math.floor(n * 10) / 10;
    const up = Math.ceil(n * 10) / 10;
    const options = down >= MIN_CUT ? `${fmtMetres(down)} or ${fmtMetres(up)}` : fmtMetres(Math.max(up, MIN_CUT));
    return refuse(`Fabric is cut in ${STEP} m steps, so ${n} m can't be cut. Try ${options}.`, field);
  }
  if (n < MIN_CUT) {
    return refuse(`The smallest cut is ${MIN_CUT} m${allowZero ? " (use 0 to remove the line)" : ""}; ${fmtMetres(n)} is too short.`, field);
  }
  if (n > 1000) return refuse("That's more fabric than any roll holds.", field);
  return { ok: true, metres: fromTenths(toTenths(n)) };
}

// ---------- basket links (#basket=<fabricId>:<colourId>:<metres>[,...]) ----------

const BASKET_HASH = "#basket=";
const MAX_LINK_LINES = 20;
// Different cuts (fabric and colour) one demo basket holds: addToBasket refuses more, and
// the saved basket is read back up to the same number, so nothing saved is ever dropped.
const MAX_BASKET_LINES = 60;
const LINK_ID_RE = /^[a-z0-9-]{1,60}$/;
const LINK_METRES_RE = /^\d{1,4}(\.\d{1,3})?$/;

/**
 * Build the URL fragment that carries basket lines to the shop page, such as
 * "#basket=cotton-poplin:navy:2.2". Another window on this site (bridge/basket-window.js)
 * links to the page with it.
 */
export function basketHash(lines) {
  const parts = lines.map((l) => [l.fabricId, l.colourId, String(l.metres)].map(encodeURIComponent).join(":"));
  return `${BASKET_HASH}${parts.join(",")}`;
}

/**
 * Read basket lines from a URL fragment. Returns null when the fragment is not a basket
 * link, else {lines, malformed, problems}: the well-formed lines (at most 20), the parts
 * that could not be read (decoded, cut to 80 characters, for showing) and, for each of
 * those, {line, reason}. The reason is worked out from the whole part, before it is cut,
 * so a long percent-encoded line gets its real reason. It does not check the catalogue or
 * stock: addLinesFromLink does.
 */
export function parseBasketHash(hash) {
  if (typeof hash !== "string" || !hash.startsWith(BASKET_HASH)) return null;
  const lines = [];
  const malformed = [];
  const problems = [];
  for (const part of hash.slice(BASKET_HASH.length).split(",").filter(Boolean)) {
    const fields = decodeLinkFields(part);
    const reason = linkFieldsProblem(fields) || (lines.length >= MAX_LINK_LINES ? tooManyLines() : null);
    if (!reason) {
      lines.push({ fabricId: fields[0], colourId: fields[1], metres: Number(fields[2]) });
      continue;
    }
    const line = linkPartText(part, fields);
    malformed.push(line);
    problems.push({ line, reason });
  }
  return { lines, malformed, problems };
}

/** The fields of one link part, each percent-decoded, or null when a % code is broken. */
function decodeLinkFields(part) {
  try {
    return String(part).split(":").map(decodeURIComponent);
  } catch {
    return null;
  }
}

/** A link part as the visitor should see it: decoded when it can be, at most 80 characters. */
function linkPartText(part, fields) {
  return (fields ? fields.join(":") : String(part)).slice(0, 80);
}

function linkFieldsProblem(fields) {
  if (!fields) return "This part of the link has a broken % code, so it can't be read.";
  if (fields.length !== 3) return "This part of the link isn't a bag line (a line is fabric:colour:metres).";
  if (!LINK_ID_RE.test(fields[0]) || !LINK_ID_RE.test(fields[1])) return "This part of the link has no valid fabric or colour id.";
  if (!LINK_METRES_RE.test(fields[2])) return "The metres in this part of the link must be a number, such as 1.5.";
  return null;
}

function tooManyLines() {
  return `A bag link carries at most ${MAX_LINK_LINES} lines, so this one was left out.`;
}

/** Why one part of a basket link is not a basket line, in words for the visitor. */
export function basketLinkProblem(part) {
  return linkFieldsProblem(decodeLinkFields(part)) || tooManyLines();
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

// ---------- the saved basket (browser only) ----------

/**
 * Keeps the basket lines in the visitor's browser on this site's origin (localStorage),
 * so the basket survives a reload and the basket window (bridge/basket-window.js) adds
 * to the same basket as the shop page. Lines only: no personal details.
 */
export class BasketStore {
  /** The storage key. */
  static key() {
    return "remnant-room-basket-v1";
  }

  /** The browser's localStorage, or null when there is none or it throws. */
  static browser() {
    try {
      const storage = globalThis.localStorage;
      if (!storage) return null;
      const probe = `${BasketStore.key()}-probe`;
      storage.setItem(probe, "1");
      storage.removeItem(probe);
      return new BasketStore(storage);
    } catch {
      return null;
    }
  }

  /** @param storage An object with getItem, setItem and removeItem, such as localStorage. */
  constructor(storage) {
    this.storage = storage;
  }

  /** The saved lines, well formed but not yet checked against the catalogue or stock. */
  load() {
    try {
      const data = JSON.parse(this.storage.getItem(BasketStore.key()) || "[]");
      if (!Array.isArray(data)) return [];
      return data.filter((l) => isPlainObject(l) && LINK_ID_RE.test(String(l.fabricId)) && LINK_ID_RE.test(String(l.colourId))
        && Number.isInteger(l.tenths) && l.tenths > 0 && l.tenths <= 10000).slice(0, MAX_BASKET_LINES)
        .map((l) => ({ fabricId: l.fabricId, colourId: l.colourId, tenths: l.tenths }));
    } catch {
      return [];
    }
  }

  /** Save the lines. Returns true when the browser kept them. */
  save(lines) {
    try {
      if (lines.length) this.storage.setItem(BasketStore.key(), JSON.stringify(lines));
      else this.storage.removeItem(BasketStore.key());
      return true;
    } catch {
      return false;
    }
  }
}

// ---------- the page object ----------

/** The shop: catalogue, filters, basket and demo checkout. */
export class ShopPage {
  /**
   * @param {{now?: () => Date, store?: BasketStore|null}} [options] now is injectable for
   *   tests. store keeps the basket in the browser; without one it lives in this page only.
   */
  constructor({ now = () => new Date(), store = null, shelfStore = null } = {}) {
    this.now = now;
    this.fabrics = clone(FABRICS); // stock changes in memory only
    this.filters = { query: "", fibre: "", colourFamily: "", minWidthCm: 0, goodFor: "" };
    this.basket = []; // [{fabricId, colourId, tenths}]
    this.version = 0;
    this.latestOrder = null;
    this.orderSeq = 0;
    this.listeners = new Set();
    this.store = store;
    this.basketSaved = false; // whether the browser kept the basket at the last change
    if (store) this.basket = this.validLines(store.load());
    // the offcut shelf (shelf.js): what is in the bag from it, and what this visitor offers on it
    this.shelfStore = shelfStore;
    this.shelf = shelfStore ? shelfStore.load((f, c) => this.findColour(f, c).ok) : { bag: [], offered: [] };
    this.soldMakes = new Set(); // one of each: sold in this page's demo orders
  }

  // ---------- the offcut shelf ----------

  /** A shelf thing's cloth in words: "Silk crepe de chine, dusty rose". */
  makeCloth(m) {
    const [f, c] = m.cloth.split("/"), { fabric, colour } = this.findColour(f, c);
    return `${fabric.name}, ${colour.name.toLowerCase()}`;
  }

  shelfChanged(kind = "basket") { if (this.shelfStore) this.shelfStore.save(this.shelf); if (kind === "basket") this.version += 1; this.emit(kind); }

  addMake(id) {
    const m = makeById(id);
    if (!m) return refuse(`There's no "${id}" on the offcut shelf.`, "id");
    if (this.soldMakes.has(id)) return refuse(`The ${m.short.toLowerCase()} is sold: there is one of each.`, "id");
    if (this.shelf.bag.includes(id)) return refuse(`The ${m.short.toLowerCase()} is already in your bag: there is one of each.`, "id");
    this.shelf = { ...this.shelf, bag: [...this.shelf.bag, id] };
    this.shelfChanged();
    return { ok: true, message: `Added the ${m.short.toLowerCase()}. Bag: ${this.basketSummary().subtotal}.` };
  }

  removeMake(id) {
    const m = makeById(id);
    if (!m || !this.shelf.bag.includes(id)) return refuse("That isn't in your bag.", "id");
    this.shelf = { ...this.shelf, bag: this.shelf.bag.filter((x) => x !== id) };
    this.shelfChanged();
    return { ok: true, message: `Removed the ${m.short.toLowerCase()}. Bag: ${this.basketSummary().subtotal}.` };
  }

  /** The visitor's own make, offered from the Studio by its link; the same one twice is one. */
  offerMake(o) {
    const same = (x) => x.id === o.id && x.fabricId === o.fabricId && x.colourId === o.colourId;
    if (!this.shelf.offered.some(same)) this.shelf = { ...this.shelf, offered: [o, ...this.shelf.offered].slice(0, 9) };
    this.shelfChanged("shelf");
    return { ok: true, message: `Your ${makeById(o.id).short.toLowerCase()} is on the shelf. This is a demo, so only this browser shows it.` };
  }

  takeBackOffer(o) {
    this.shelf = { ...this.shelf, offered: this.shelf.offered.filter((x) => x !== o) };
    this.shelfChanged("shelf");
    return { ok: true, message: `Your ${makeById(o.id).short.toLowerCase()} is off the shelf.` };
  }

  /** Keep only saved lines the shop would still accept: a known fabric and colour, within stock, at least the minimum cut. */
  validLines(lines) {
    const kept = [];
    for (const l of lines) {
      const c = this.findColour(l.fabricId, l.colourId);
      if (!c.ok || kept.some((k) => k.fabricId === l.fabricId && k.colourId === l.colourId)) continue;
      if (l.tenths < toTenths(MIN_CUT) || l.tenths > toTenths(c.colour.stockMetres)) continue;
      kept.push({ ...l });
    }
    return kept;
  }

  /** Save the basket in the browser, if this page has a store. Called after every basket change. */
  persist() {
    this.basketSaved = this.store ? this.store.save(this.basket) : false;
    return this.basketSaved;
  }

  /** Read the basket again from the store, after another tab or the basket window changed it. */
  reloadBasket() {
    if (!this.store) return false;
    const lines = this.validLines(this.store.load());
    if (JSON.stringify(lines) === JSON.stringify(this.basket)) return false;
    this.basket = lines;
    this.version += 1;
    this.emit("basket");
    return true;
  }

  // ---------- events ----------

  /** Call fn(changeKind) after every change. Returns an unsubscribe function. */
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(kind) {
    for (const fn of this.listeners) fn(kind);
  }

  // ---------- lookups ----------

  findFabric(fabricId) {
    const fabric = this.fabrics.find((f) => f.id === fabricId);
    if (!fabric) {
      return refuse(`There's no fabric with id "${fabricId}" in this shop's catalogue.`, "fabricId");
    }
    return { ok: true, fabric };
  }

  findColour(fabricId, colourId) {
    const f = this.findFabric(fabricId);
    if (!f.ok) return f;
    const colour = f.fabric.colours.find((c) => c.id === colourId);
    if (!colour) {
      const ids = f.fabric.colours.map((c) => c.id).join(", ");
      return refuse(`${f.fabric.name} doesn't come in "${colourId}". Its colours are: ${ids}.`, "colourId");
    }
    return { ok: true, fabric: f.fabric, colour };
  }

  basketTenths(fabricId, colourId) {
    const line = this.basket.find((l) => l.fabricId === fabricId && l.colourId === colourId);
    return line ? line.tenths : 0;
  }

  // ---------- reading ----------

  options() {
    const fibres = [...new Set(this.fabrics.map((f) => f.fibre))].sort();
    const colourFamilies = [...new Set(this.fabrics.flatMap((f) => f.colours.map((c) => c.family)))].sort();
    const widthsCm = [...new Set(this.fabrics.map((f) => f.widthCm))].sort((a, b) => a - b);
    const goodFor = Object.keys(GOOD_FOR_LABELS).filter((t) => this.fabrics.some((f) => f.goodFor.includes(t)));
    return { fibres, colourFamilies, widthsCm, goodFor, goodForLabels: GOOD_FOR_LABELS, drapes: DRAPES };
  }

  /**
   * The reversible pairs a fabric belongs to, seen from that fabric: which side it is and
   * which fabric and colour it pairs with. Plain data, names included.
   */
  reversiblePairs(fabricId) {
    const name = (ref) => {
      const fab = this.fabrics.find((x) => x.id === ref.fabricId);
      const col = fab && fab.colours.find((c) => c.id === ref.colourId);
      return { fabricId: ref.fabricId, fabricName: fab ? fab.name : ref.fabricId, colourId: ref.colourId, colourName: col ? col.name : ref.colourId };
    };
    const out = [];
    for (const p of REVERSIBLE_PAIRS) {
      for (const [side, other] of [["side1", "side2"], ["side2", "side1"]]) {
        if (p[side].fabricId !== fabricId) continue;
        out.push({ pairId: p.id, side, colourId: p[side].colourId, pairsWith: name(p[other]), note: p.note });
      }
    }
    return out;
  }

  fabricSummary(f, colours = f.colours) {
    return {
      id: f.id,
      name: f.name,
      fibre: f.fibre,
      composition: f.composition,
      weave: f.weave,
      weightGsm: f.weightGsm,
      widthCm: f.widthCm,
      pricePerMetre: f.pricePerMetre,
      pricePerMetrePence: pencePerMetre(f),
      price: `${formatPence(pencePerMetre(f))} per metre`,
      directional: f.directional,
      drape: f.drape,
      stretch: f.stretch,
      swatch: f.swatch,
      goodFor: [...f.goodFor],
      care: f.care,
      description: f.description,
      origin: f.origin,
      // what one face of a SZUGAR capsule piece takes (the capsule crepes only), "0.9 m: one crew top"
      cuts: (f.cuts || []).map((c) => ({ metres: c.metres, what: c.what, text: `${fmtMetres(c.metres)}: ${c.what}` })),
      deadstock: true,
      reversiblePair: this.reversiblePairs(f.id).length > 0,
      reversiblePairs: this.reversiblePairs(f.id),
      colours: colours.map((c) => ({
        id: c.id,
        name: c.name,
        hex: c.hex,
        family: c.family,
        stockMetres: c.stockMetres,
        ...(isOnRequest(c) ? { onRequest: true } : {}),
        inBasketMetres: fromTenths(this.basketTenths(f.id, c.id)),
      })),
    };
  }

  basketSummary() {
    const lines = this.basket.map((l) => {
      const fabric = this.fabrics.find((f) => f.id === l.fabricId);
      const colour = fabric.colours.find((c) => c.id === l.colourId);
      const metres = fromTenths(l.tenths);
      const pence = cutPence(fabric, metres);
      return {
        fabricId: fabric.id,
        colourId: colour.id,
        fabricName: fabric.name,
        colourName: colour.name,
        hex: colour.hex,
        swatch: fabric.swatch,
        metres,
        stockMetres: colour.stockMetres,
        pricePerMetre: formatPence(pencePerMetre(fabric)),
        pricePerMetrePence: pencePerMetre(fabric),
        lineTotal: formatPence(pence),
        lineTotalPence: pence,
      };
    });
    // from the offcut shelf: one of each, beside the cuts of cloth
    const makes = this.shelf.bag.map(makeById).map((m) => ({ id: m.id, name: m.short, cloth: this.makeCloth(m), lineTotal: formatPence(100 * m.price), lineTotalPence: 100 * m.price }));
    const subtotalPence = [...lines, ...makes].reduce((sum, l) => sum + l.lineTotalPence, 0);
    const totalTenths = this.basket.reduce((sum, l) => sum + l.tenths, 0);
    return {
      version: this.version,
      lines,
      ...(makes.length ? { makes } : {}),
      lineCount: lines.length + makes.length,
      totalMetres: fromTenths(totalTenths),
      subtotal: formatPence(subtotalPence),
      subtotalPence,
    };
  }

  today() {
    const d = this.now();
    const iso = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    const label = `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    const hours = SHOP.openingHours[(d.getDay() + 6) % 7];
    const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    const openNow = !!hours.opens && time >= hours.opens && time < hours.closes;
    return {
      iso,
      label,
      time,
      openingHours: hours.opens ? `${hours.opens}–${hours.closes}` : "Closed",
      shopOpenNow: openNow,
    };
  }

  /** Plain-JSON copy of everything the page shows. Safe to call at any time. */
  getState() {
    const visible = this.searchFabrics(this.filterQuery());
    return clone({
      shopName: SHOP.name,
      demo: SHOP.demoNotice,
      today: this.today(),
      version: this.version,
      filters: this.filters,
      filterOptions: this.options(),
      visibleFabricIds: visible.ok ? visible.fabrics.map((f) => f.id) : [],
      catalogue: this.fabrics.map((f) => this.fabricSummary(f)),
      basket: this.basketSummary(),
      latestOrder: this.latestOrder,
      cuttingRules: { minCutMetres: MIN_CUT, stepMetres: STEP },
      shop: SHOP,
    });
  }

  filterQuery() {
    const q = {};
    if (this.filters.query) q.query = this.filters.query;
    if (this.filters.fibre) q.fibre = this.filters.fibre;
    if (this.filters.colourFamily) q.colour = this.filters.colourFamily;
    if (this.filters.minWidthCm) q.minWidthCm = this.filters.minWidthCm;
    if (this.filters.goodFor) q.goodFor = this.filters.goodFor;
    return q;
  }

  /**
   * Read-only search. Every criterion is optional; all given criteria must match.
   * colour matches a colour id, name or family ("green"). Colours that don't match
   * the colour / minMetres criteria are left out of each result.
   */
  searchFabrics(criteria = {}) {
    if (!isPlainObject(criteria)) return refuse("Search criteria must be an object.", "criteria");
    const bad = unknownKey(criteria, SEARCH_KEYS, "searchFabrics");
    if (bad) return bad;
    const c = { ...criteria };
    const opts = this.options();

    let query = "";
    if (c.query != null && c.query !== "") {
      if (typeof c.query !== "string") return refuse("query must be text.", "query");
      query = foldText(c.query.trim()).slice(0, MAX_STRING);
    }
    let fibre = "";
    if (c.fibre != null && c.fibre !== "") {
      if (typeof c.fibre !== "string") return refuse("fibre must be text.", "fibre");
      fibre = c.fibre.trim().toLowerCase();
      if (!opts.fibres.some((x) => x.toLowerCase() === fibre)) {
        return refuse(`No fabrics are "${c.fibre}". Fibres in stock: ${opts.fibres.join(", ")}.`, "fibre");
      }
    }
    let colour = "";
    if (c.colour != null && c.colour !== "") {
      if (typeof c.colour !== "string") return refuse("colour must be text.", "colour");
      colour = c.colour.trim().toLowerCase();
    }
    let goodFor = "";
    if (c.goodFor != null && c.goodFor !== "") {
      if (typeof c.goodFor !== "string") return refuse("goodFor must be one tag.", "goodFor");
      goodFor = c.goodFor.trim().toLowerCase();
      if (!opts.goodFor.includes(goodFor)) {
        return refuse(`"${c.goodFor}" isn't a tag the shop uses. Tags: ${opts.goodFor.join(", ")}.`, "goodFor");
      }
    }
    const nums = {};
    for (const key of ["minWidthCm", "maxPricePerMetre", "minMetres"]) {
      if (c[key] == null || c[key] === "") continue;
      const n = toNumber(c[key]);
      if (!Number.isFinite(n) || n < 0) return refuse(`${key} must be a number of 0 or more.`, key);
      nums[key] = n;
    }
    for (const key of ["stretch", "directional"]) {
      if (c[key] != null && typeof c[key] !== "boolean") return refuse(`${key} must be true or false.`, key);
    }

    const matchesColour = (col) =>
      !colour || col.id === colour || col.family === colour || col.name.toLowerCase().includes(colour);
    const hasMetres = (col) => nums.minMetres == null || col.stockMetres >= nums.minMetres;

    const fabrics = [];
    for (const f of this.fabrics) {
      if (fibre && f.fibre.toLowerCase() !== fibre) continue;
      if (goodFor && !f.goodFor.includes(goodFor)) continue;
      if (nums.minWidthCm != null && f.widthCm < nums.minWidthCm) continue;
      if (nums.maxPricePerMetre != null && f.pricePerMetre > nums.maxPricePerMetre) continue;
      if (c.stretch != null && f.stretch !== c.stretch) continue;
      if (c.directional != null && f.directional !== c.directional) continue;
      if (query) {
        const hay = foldText([f.name, f.fibre, f.composition, f.weave, f.description, f.drape, f.origin || "", "deadstock",
          ...(f.cuts || []).map((cut) => cut.what), f.cuts ? "szugar capsule" : "",
          this.reversiblePairs(f.id).length ? "reversible pair" : "",
          ...f.goodFor, ...f.goodFor.map((t) => GOOD_FOR_LABELS[t] || ""),
          ...f.colours.flatMap((col) => [col.name, col.family])].join(" "));
        const words = query.split(/\s+/).filter(Boolean);
        if (!words.every((w) => hay.includes(w))) continue;
      }
      const colours = f.colours.filter((col) => matchesColour(col) && hasMetres(col));
      if (colours.length === 0) continue;
      fabrics.push(this.fabricSummary(f, colours));
    }
    return clone({ ok: true, count: fabrics.length, fabrics });
  }

  /**
   * Read-only. Can this cut be had? Answers {ok:true, available, ...} for a valid
   * question (available:false with a reason when stock is short) or a refusal when
   * the question itself is invalid (unknown fabric, bad length).
   */
  checkStock({ fabricId, colourId, metres } = {}) {
    const found = this.findColour(fabricId, colourId);
    if (!found.ok) return found;
    const m = validateMetres(metres);
    if (!m.ok) return m;
    const { fabric, colour } = found;
    const inBasketTenths = this.basketTenths(fabric.id, colour.id);
    const stockTenths = toTenths(colour.stockMetres);
    const available = toTenths(m.metres) <= stockTenths;
    const canAdd = toTenths(m.metres) + inBasketTenths <= stockTenths;
    const pence = cutPence(fabric, m.metres);
    let reason;
    if (!available) reason = isOnRequest(colour) ? onRequestReason(fabric, colour) : `Only ${fmtMetres(colour.stockMetres)} of ${fabric.name} in ${colour.name} is in stock.`;
    else if (!canAdd) reason = `${fmtMetres(m.metres)} is in stock, but you already have ${fmtMetres(fromTenths(inBasketTenths))} in your bag, so only ${fmtMetres(fromTenths(stockTenths - inBasketTenths))} more can be added.`;
    return {
      ok: true,
      available,
      canAddToBasket: canAdd,
      fabricId: fabric.id,
      colourId: colour.id,
      fabricName: fabric.name,
      colourName: colour.name,
      metres: m.metres,
      inStockMetres: colour.stockMetres,
      inBasketMetres: fromTenths(inBasketTenths),
      pricePerMetre: formatPence(pencePerMetre(fabric)),
      price: formatPence(pence),
      pricePence: pence,
      ...(isOnRequest(colour) ? { onRequest: true } : {}),
      ...(reason ? { reason } : {}),
    };
  }

  // ---------- writing ----------

  /** Change the page's filter bar. Any filter left out stays as it is; "" or 0 clears one. */
  setFilters(partial = {}) {
    if (!isPlainObject(partial)) return refuse("Filters must be an object.", "filters");
    const bad = unknownKey(partial, FILTER_KEYS, "setFilters");
    if (bad) return bad;
    const next = { ...this.filters, ...partial };
    next.query = String(next.query ?? "").slice(0, MAX_STRING);
    next.minWidthCm = next.minWidthCm === "" || next.minWidthCm == null ? 0 : toNumber(next.minWidthCm);
    for (const k of ["fibre", "colourFamily", "goodFor"]) next[k] = String(next[k] ?? "");
    const q = {};
    if (next.query) q.query = next.query;
    if (next.fibre) q.fibre = next.fibre;
    if (next.colourFamily) {
      if (!this.options().colourFamilies.includes(next.colourFamily)) {
        return refuse(`"${next.colourFamily}" isn't a colour family here. Families: ${this.options().colourFamilies.join(", ")}.`, "colourFamily");
      }
      q.colour = next.colourFamily;
    }
    if (next.minWidthCm) q.minWidthCm = next.minWidthCm;
    if (next.goodFor) q.goodFor = next.goodFor;
    const result = this.searchFabrics(q);
    if (!result.ok) return result.field === "colour" ? { ...result, field: "colourFamily" } : result;
    this.filters = next;
    this.emit("filters");
    return { ok: true, filters: clone(this.filters), count: result.count, visibleFabricIds: result.fabrics.map((f) => f.id) };
  }

  /** Add a cut to the basket (adds to an existing line for the same fabric and colour). */
  addToBasket({ fabricId, colourId, metres } = {}) {
    const found = this.findColour(fabricId, colourId);
    if (!found.ok) return found;
    const m = validateMetres(metres);
    if (!m.ok) return m;
    const { fabric, colour } = found;
    const have = this.basketTenths(fabric.id, colour.id);
    const want = have + toTenths(m.metres);
    const stock = toTenths(colour.stockMetres);
    if (want > stock) {
      const left = fromTenths(Math.max(0, stock - have));
      const already = have ? ` You already have ${fmtMetres(fromTenths(have))} in your bag.` : "";
      const reason = isOnRequest(colour)
        ? onRequestReason(fabric, colour)
        : `Only ${fmtMetres(colour.stockMetres)} of ${fabric.name} in ${colour.name} is in stock.${already} You can add up to ${fmtMetres(left)} more.`;
      return refuse(reason, "metres", { inStockMetres: colour.stockMetres, inBasketMetres: fromTenths(have) });
    }
    const line = this.basket.find((l) => l.fabricId === fabric.id && l.colourId === colour.id);
    if (!line && this.basket.length >= MAX_BASKET_LINES) {
      return refuse(`A demo bag holds at most ${MAX_BASKET_LINES} different cuts. Check out, or remove a cut from your bag, first.`, "fabricId");
    }
    if (line) line.tenths = want;
    else this.basket.push({ fabricId: fabric.id, colourId: colour.id, tenths: want });
    this.version += 1;
    this.persist();
    this.emit("basket");
    const basket = this.basketSummary();
    return {
      ok: true,
      message: `Added ${fmtMetres(m.metres)} of ${fabric.name} in ${colour.name}. Bag: ${basket.lineCount} line${basket.lineCount === 1 ? "" : "s"}, ${basket.subtotal}.`,
      line: clone(basket.lines.find((l) => l.fabricId === fabric.id && l.colourId === colour.id)),
      basket: clone(basket),
      version: this.version,
    };
  }

  /**
   * Add the same length of both fabrics of a reversible pair (the page's "Add both"). Both
   * cuts are checked first, so either both are added or neither is, with the shop's reason.
   */
  addPair({ pairId, metres } = {}) {
    const pair = REVERSIBLE_PAIRS.find((p) => p.id === pairId);
    if (!pair) return refuse(`There's no reversible pair "${pairId}" in this shop.`, "pairId");
    const m = validateMetres(metres);
    if (!m.ok) return m;
    const cuts = [pair.side1, pair.side2];
    let newLines = 0;
    for (const cut of cuts) {
      const check = this.checkStock({ ...cut, metres: m.metres });
      if (!check.ok) return check;
      // say which side of the pair is short: the stock reason alone doesn't name it
      if (!check.canAddToBasket) return refuse(check.reason.includes(check.fabricName) ? check.reason : `${check.fabricName} in ${check.colourName}: ${check.reason}`, "metres");
      if (!this.basketTenths(cut.fabricId, cut.colourId)) newLines += 1;
    }
    if (this.basket.length + newLines > MAX_BASKET_LINES) {
      return refuse(`A demo bag holds at most ${MAX_BASKET_LINES} different cuts. Check out, or remove a cut from your bag, first.`, "fabricId");
    }
    const added = cuts.map((cut) => this.addToBasket({ ...cut, metres: m.metres }));
    const basket = this.basketSummary();
    const names = added.map((r) => `${r.line.fabricName} in ${r.line.colourName}`).join(" and ");
    return {
      ok: true,
      message: `Added ${fmtMetres(m.metres)} of each: ${names}. Bag: ${basket.lineCount} line${basket.lineCount === 1 ? "" : "s"}, ${basket.subtotal}.`,
      lines: added.map((r) => r.line),
      basket: clone(basket),
      version: this.version,
    };
  }

  /**
   * Set the metres of one or more basket lines. 0 removes a line. Every line is checked
   * first; if any is invalid nothing changes.
   */
  setBasketMetres(lines) {
    if (!Array.isArray(lines) || lines.length === 0) {
      return refuse("setBasketMetres needs a list of {fabricId, colourId, metres}.", "lines");
    }
    const planned = [];
    const seen = new Set();
    for (let i = 0; i < lines.length; i++) {
      const item = lines[i];
      const where = `lines[${i}]`;
      if (!isPlainObject(item)) return refuse(`Line ${i + 1} must be {fabricId, colourId, metres}.`, where);
      const found = this.findColour(item.fabricId, item.colourId);
      if (!found.ok) return { ...found, field: `${where}.${found.field}` };
      const key = `${item.fabricId}::${item.colourId}`;
      if (seen.has(key)) return refuse(`${found.fabric.name} in ${found.colour.name} is listed twice.`, where);
      seen.add(key);
      const m = validateMetres(item.metres, { allowZero: true, field: `${where}.metres` });
      if (!m.ok) return { ...m, reason: `${found.fabric.name} in ${found.colour.name}: ${m.reason}` };
      if (toTenths(m.metres) > toTenths(found.colour.stockMetres)) {
        return refuse(
          `Only ${fmtMetres(found.colour.stockMetres)} of ${found.fabric.name} in ${found.colour.name} is in stock.`,
          `${where}.metres`,
          { inStockMetres: found.colour.stockMetres },
        );
      }
      planned.push({ fabricId: item.fabricId, colourId: item.colourId, tenths: toTenths(m.metres) });
    }
    let changed = false;
    for (const p of planned) {
      const idx = this.basket.findIndex((l) => l.fabricId === p.fabricId && l.colourId === p.colourId);
      if (p.tenths === 0) {
        if (idx >= 0) { this.basket.splice(idx, 1); changed = true; }
      } else if (idx >= 0) {
        if (this.basket[idx].tenths !== p.tenths) { this.basket[idx].tenths = p.tenths; changed = true; }
      } else {
        this.basket.push(p);
        changed = true;
      }
    }
    if (changed) {
      this.version += 1;
      this.persist();
      this.emit("basket");
    }
    const basket = this.basketSummary();
    return {
      ok: true,
      message: changed ? `Bag updated: ${basket.lineCount} line${basket.lineCount === 1 ? "" : "s"}, ${basket.subtotal}.` : "Bag unchanged.",
      basket: clone(basket),
      version: this.version,
    };
  }

  /**
   * Put the lines a basket link carries (see parseBasketHash) in the basket, each through
   * addToBasket, so each gets the same checks as the page's own Add button. A link says
   * what the basket should hold, so opening it twice, or after the basket window saved the
   * cut, never adds a cut twice: only what the basket lacks is added. A fabric and colour
   * the link names more than once counts as one cut with the metres added up. A line the
   * shop refuses, or cannot read, is skipped and the others are still added. Each added
   * entry gives the cut's length now; a cut that was lengthened also gives
   * lengthenedFromMetres. Returns null when the fragment is not a basket link, else
   * {ok, added, already, skipped}.
   */
  addLinesFromLink(hash) {
    const parsed = parseBasketHash(hash);
    if (!parsed) return null;
    const added = [];
    const already = [];
    const skipped = [...parsed.problems];
    const merged = new Map();
    for (const line of parsed.lines) {
      const text = `${line.fabricId}:${line.colourId}:${line.metres}`;
      const found = this.findColour(line.fabricId, line.colourId);
      const m = found.ok ? validateMetres(line.metres) : found;
      if (!m.ok) {
        skipped.push({ line: text, reason: m.reason });
        continue;
      }
      const key = `${line.fabricId}:${line.colourId}`;
      if (!merged.has(key)) merged.set(key, { ...line, fabric: found.fabric, colour: found.colour, parts: [] });
      merged.get(key).parts.push({ text, tenths: toTenths(m.metres) });
    }
    for (const line of merged.values()) {
      const have = this.basketTenths(line.fabricId, line.colourId);
      const names = { fabricId: line.fabricId, colourId: line.colourId, fabricName: line.fabric.name, colourName: line.colour.name };
      // The parts in link order, as many as the shop accepts: when all of them together
      // are refused (say, more than is in stock), the first ones are still added and only
      // the parts left over are skipped, each as the link wrote it.
      let refusal = null;
      let kept = line.parts.length;
      for (; kept > 0; kept -= 1) {
        const tenths = line.parts.slice(0, kept).reduce((sum, p) => sum + p.tenths, 0);
        const metres = fromTenths(tenths);
        if (have >= tenths) {
          already.push({ ...names, metres });
          break;
        }
        // A cut already in the basket is lengthened to what the link asks for (one
        // longer cut), so a top-up shorter than the smallest cut still works.
        const r = have
          ? this.setBasketMetres([{ fabricId: line.fabricId, colourId: line.colourId, metres }])
          : this.addToBasket({ fabricId: line.fabricId, colourId: line.colourId, metres });
        if (r.ok) {
          added.push({ ...names, metres, ...(have ? { lengthenedFromMetres: fromTenths(have) } : {}) });
          break;
        }
        refusal = refusal || r;
      }
      // Each part left over is refused as it stands now, after the first ones went in.
      for (const part of line.parts.slice(kept)) {
        const now = kept ? this.checkStock({ fabricId: line.fabricId, colourId: line.colourId, metres: fromTenths(part.tenths) }) : null;
        skipped.push({ line: part.text, reason: (now && now.reason) || refusal.reason });
      }
    }
    return { ok: true, added, already, skipped, version: this.version };
  }

  /**
   * Read-only. Check a demo order without placing it. Same input as placeDemoOrder.
   * expectedVersion must equal the basket's current version (getState().version).
   */
  checkOrder(input = {}) {
    if (!isPlainObject(input)) return refuse("Order details must be an object.", "order");
    const bad = unknownKey(input, ORDER_KEYS, "checkOrder");
    if (bad) return bad;
    const { name, email, fulfilment, address, expectedVersion } = input;
    if (this.basket.length === 0 && this.shelf.bag.length === 0) return refuse("The bag is empty. Add some fabric first.", "basket");
    if (typeof name !== "string" || name.trim().length < 2) return refuse("Please give a name for the order.", "name");
    if (name.length > 100) return refuse("That name is too long.", "name");
    if (typeof email !== "string" || !EMAIL_RE.test(email.trim()) || email.length > MAX_STRING) {
      return refuse("Please give a valid email address, like name@example.com.", "email");
    }
    if (fulfilment !== "pickup" && fulfilment !== "post") {
      return refuse('Choose "pickup" (collect from the shop) or "post".', "fulfilment");
    }
    let addr = null;
    if (fulfilment === "post") {
      if (typeof address !== "string" || address.trim().length < 10) {
        return refuse("Posting needs a full UK address, including the postcode.", "address");
      }
      if (address.length > 500) return refuse("That address is too long.", "address");
      if (!UK_POSTCODE_RE.test(address)) return refuse("Please add the postcode to the address, like LS1 4AP.", "address");
      addr = address.trim();
    }
    if (!Number.isInteger(expectedVersion)) {
      return refuse(`expectedVersion must be the bag version you reviewed (currently ${this.version}).`, "expectedVersion");
    }
    if (expectedVersion < this.version) {
      return refuse(
        `The bag has changed since it was reviewed (version ${expectedVersion}; it is now version ${this.version}). Review the bag again before placing the order.`,
        "expectedVersion", { currentVersion: this.version },
      );
    }
    if (expectedVersion > this.version) {
      return refuse(
        `Bag version ${expectedVersion} doesn't exist yet (the current version is ${this.version}). Read the bag again before placing the order.`,
        "expectedVersion", { currentVersion: this.version },
      );
    }
    for (const l of this.basket) {
      const { fabric, colour } = this.findColour(l.fabricId, l.colourId);
      if (l.tenths > toTenths(colour.stockMetres)) {
        return refuse(`Only ${fmtMetres(colour.stockMetres)} of ${fabric.name} in ${colour.name} is left. Change that line first.`, "basket");
      }
    }
    const basket = this.basketSummary();
    const post = SHOP.fulfilment.post;
    const deliveryPence = fulfilment === "pickup" ? 0
      : (basket.subtotalPence > post.freeOverPence ? 0 : post.pricePence);
    const totalPence = basket.subtotalPence + deliveryPence;
    return clone({
      ok: true,
      version: this.version,
      name: name.trim(),
      email: email.trim(),
      fulfilment,
      fulfilmentLabel: SHOP.fulfilment[fulfilment].label,
      address: addr,
      lines: basket.lines,
      ...(basket.makes ? { makes: basket.makes } : {}),
      subtotal: basket.subtotal,
      subtotalPence: basket.subtotalPence,
      delivery: formatPence(deliveryPence),
      deliveryPence,
      total: formatPence(totalPence),
      totalPence,
      demo: SHOP.demoNotice,
    });
  }

  /**
   * Irreversible (in this demo: reduces in-memory stock and empties the basket).
   * Runs checkOrder first and refuses if it refuses.
   */
  placeDemoOrder(input = {}) {
    const check = this.checkOrder(input);
    if (!check.ok) return check;
    for (const l of this.basket) {
      const { colour } = this.findColour(l.fabricId, l.colourId);
      colour.stockMetres = fromTenths(toTenths(colour.stockMetres) - l.tenths);
    }
    this.orderSeq += 1;
    const today = this.today();
    const order = {
      orderNumber: `RR-${today.iso.replace(/-/g, "").slice(2)}-${String(1000 + this.orderSeq)}`,
      placedOn: today.iso,
      placedOnLabel: today.label,
      name: check.name,
      email: check.email,
      fulfilment: check.fulfilment,
      fulfilmentLabel: check.fulfilmentLabel,
      address: check.address,
      lines: check.lines.map(({ fabricId, colourId, fabricName, colourName, metres, lineTotal, lineTotalPence }) =>
        ({ fabricId, colourId, fabricName, colourName, metres, lineTotal, lineTotalPence })),
      ...(check.makes ? { makes: check.makes } : {}),
      subtotal: check.subtotal,
      subtotalPence: check.subtotalPence,
      delivery: check.delivery,
      deliveryPence: check.deliveryPence,
      total: check.total,
      totalPence: check.totalPence,
      demo: "Demo — no payment taken, nothing will be posted.",
    };
    this.latestOrder = order;
    this.basket = [];
    for (const id of this.shelf.bag) this.soldMakes.add(id);
    this.shelf = { ...this.shelf, bag: [] };
    if (this.shelfStore) this.shelfStore.save(this.shelf);
    this.version += 1;
    this.persist();
    this.emit("order");
    return { ok: true, message: `Demo order ${order.orderNumber} placed. No payment taken, nothing will be posted.`, order: clone(order), version: this.version };
  }
}

// ---------- the view (browser only) ----------

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "style") node.setAttribute("style", v);
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) if (c != null) node.append(c);
  return node;
}

const TEXTURED = new Set(FABRICS.filter((f) => f.texture).map((f) => f.id));
/** The photograph of a fabric in one colour, from the site's folder, or null (bridge/basket-window.js shows it). */
export const fabricPhoto = (fabricId, colourId) => (TEXTURED.has(fabricId) ? `media/cloth/${fabricId}--${colourId}.webp` : null);
// The photographed cloth (media/cloth/<fabric>--<colour>.webp, baked from a Poly Haven scan in
// that colour) loads when its swatch comes near the screen (at once with no IntersectionObserver);
// until then, and with no image, the swatch's CSS pattern shows in the colour.
const showTexture = (node) => {
  if (!node.style || typeof node.style.setProperty !== "function" || !node.dataset) return; // a bare DOM: the CSS pattern stays
  node.style.setProperty("--tex", `url("media/cloth/${node.dataset.tex}.webp")`);
  if (node.classList) node.classList.add("has-tex");
};
/** Show another colour of the same fabric on a swatch: its colour now, its picture when in view. */
function recolour(node, fabricId, colour) {
  node.style.setProperty("--c", colour.hex);
  if (!TEXTURED.has(fabricId) || !node.dataset) return;
  node.dataset.tex = `${fabricId}--${colour.id}`;
  if (node.classList && node.classList.contains("has-tex")) showTexture(node);
}
const textureWatch = typeof IntersectionObserver === "function"
  ? new IntersectionObserver((entries, obs) => { for (const e of entries) if (e.isIntersecting) { obs.unobserve(e.target); showTexture(e.target); } }, { rootMargin: "300px" })
  : null;

/** A swatch in the colour hex; with a fabric and colour id, the photographed cloth in that colour. */
function swatchEl(swatch, hex, extraClass = "", fabricId = null, colourId = null) {
  const node = el("span", { class: `swatch swatch--${swatch} ${extraClass}`.trim(), style: `--c:${hex}`, "aria-hidden": "true" });
  if (fabricId && colourId && TEXTURED.has(fabricId) && node.dataset) {
    node.dataset.tex = `${fabricId}--${colourId}`;
    if (textureWatch) textureWatch.observe(node); else showTexture(node);
  }
  return node;
}

const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Renders App.page and wires the page's controls to the page object's methods. */
export class ShopView {
  constructor(page) {
    this.page = page;
    this.cards = new Map(); // fabricId -> {colourId, metres}
    this.cardRefs = new Map(); // fabricId -> {stock, add, options: [{label, colourId}]} of the card on show
    this.review = null; // checkOrder result while confirming
    this.lastAdded = null; // fabricId of the card the visitor last added from, for "Back to fabrics"
    this.$ = (s) => document.querySelector(s);
  }

  init() {
    const s = this.page.getState();
    // Today's hours sit on the Collect option at checkout (and in "Opening hours").
    this.$("#pickup-hours").textContent = s.today.openingHours === "Closed" ? "Closed today" : `Open today ${s.today.openingHours}`;
    this.checkoutOpen = false;
    this.buildFilters(s);
    this.renderPolicies(s);
    this.renderGrid();
    this.renderBasket();
    this.renderShelf();
    this.wireCheckout();
    this.wireBasketBar();
    this.page.subscribe((kind) => {
      if (kind === "basket" || kind === "order") this.clearOldMessages();
      if (kind === "filters" || kind === "order") this.renderGrid();
      else this.refreshCardStock();
      if (kind === "order") this.showPlacedOrder();
      this.renderBasket();
      this.renderShelf();
      if (kind === "basket" && this.review) this.cancelReview("The bag changed, so please review the order again.");
    });
  }

  /**
   * Clear the messages the cards and the basket showed for an earlier add or link, so an
   * old refusal never sits next to a new result. The page's own Add button sets its new
   * message after this runs. Moves no focus.
   */
  clearOldMessages() {
    for (const refs of this.cardRefs.values()) {
      refs.msg.textContent = "";
      refs.msg.className = "card-msg";
    }
    const note = this.$("#basket-note");
    note.textContent = "";
    note.hidden = true;
  }

  /**
   * Add the lines of a basket link, such as the one the shop's basket window gives a
   * visitor coming from another site's assistant, then say what was added and what not.
   * Returns addLinesFromLink's result, or null when the fragment is not a basket link.
   */
  applyBasketLink(hash) {
    const r = this.page.addLinesFromLink(hash);
    if (!r) return null;
    const note = this.$("#basket-note");
    const parts = [];
    const fresh = r.added.filter((l) => l.lengthenedFromMetres === undefined);
    const longer = r.added.filter((l) => l.lengthenedFromMetres !== undefined);
    if (fresh.length) {
      parts.push(`Added from your link: ${fresh.map((l) => `${l.metres} m of ${l.fabricName} in ${l.colourName}`).join("; ")}.`);
    }
    // A top-up lengthens the cut already in the basket: say so, rather than name a cut
    // shorter than the smallest the shop makes.
    if (longer.length) {
      parts.push(`Made longer from your link: ${longer.map((l) => `${l.fabricName} in ${l.colourName}, from ${l.lengthenedFromMetres} m to ${l.metres} m`).join("; ")}.`);
    }
    if (r.already.length) {
      parts.push(`Already in your bag: ${r.already.map((l) => `${l.metres} m of ${l.fabricName} in ${l.colourName}`).join("; ")}.`);
    }
    for (const s of r.skipped) parts.push(`Not added (${s.line}): ${s.reason}`);
    if (!parts.length) parts.push("The link you followed had no bag lines.");
    note.textContent = parts.join(" ");
    note.className = r.skipped.length ? "basket-note bad" : "basket-note";
    note.hidden = false;
    return r;
  }

  renderShelf() {
    const root = this.$("#shelf-body");
    if (!root) return;
    drawShelf(root, this.page, { el, swatchEl, say: (r) => { this.$("#shelf-msg").textContent = r.ok ? r.message : r.reason; } });
  }

  /** A Studio visitor's own make (#shelf=scarf:wool-crepe:ink) goes on the shelf. Returns null when the link is not one. */
  applyShelfLink(hash) {
    const o = parseShelfHash(hash, (f, c) => this.page.findColour(f, c).ok);
    if (!o) return null;
    const r = this.page.offerMake(o);
    this.$("#shelf-msg").textContent = r.message;
    return r;
  }

  announce(text) {
    const live = this.$("#basket-live");
    live.textContent = "";
    // A fresh text node each time so repeated messages are still announced.
    requestAnimationFrame(() => { live.textContent = text; });
  }

  // ----- filters -----

  buildFilters(s) {
    const o = s.filterOptions;
    const fill = (sel, values, label) => {
      const select = this.$(sel);
      for (const v of values) select.append(el("option", { value: String(v), text: label(v) }));
    };
    fill("#f-fibre", o.fibres, (v) => v);
    fill("#f-colour", o.colourFamilies, titleCase);
    fill("#f-width", o.widthsCm, (v) => `${v} cm or wider`);
    fill("#f-goodfor", o.goodFor, (v) => o.goodForLabels[v] || v);

    const form = this.$("#filters");
    const apply = () => {
      const r = this.page.setFilters({
        query: this.$("#f-query").value,
        fibre: this.$("#f-fibre").value,
        colourFamily: this.$("#f-colour").value,
        minWidthCm: Number(this.$("#f-width").value) || 0,
        goodFor: this.$("#f-goodfor").value,
      });
      if (!r.ok) this.$("#results-count").textContent = r.reason;
    };
    this.applyFilters = apply;
    form.addEventListener("input", apply);
    form.addEventListener("change", apply);
    form.addEventListener("submit", (e) => { e.preventDefault(); apply(); });
    form.addEventListener("reset", () => setTimeout(apply, 0));

    // Fibre, colour, width, good for and "Clear filters" sit behind one button on every
    // screen, in the same form, so submit and reset work as before.
    const toggle = this.$("#filters-toggle");
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      this.$("#filters-more").setAttribute("data-open", String(open));
    });
    // One tap to the reversible pairs: the same "Good for" filter as the select.
    this.$("#chip-pairs").addEventListener("click", () => {
      const goodFor = this.$("#f-goodfor");
      goodFor.value = this.page.getState().filters.goodFor === "reversible" ? "" : "reversible";
      apply();
    });
    // The cloth chips set the search to their cloth; the same chip again clears it.
    for (const { chip, term } of this.clothChips()) {
      chip.addEventListener("click", () => {
        const query = this.$("#f-query");
        query.value = foldText(this.page.getState().filters.query.trim()) === foldText(term) ? "" : term;
        apply();
      });
    }
    this.syncFilterControls(s);
  }

  /** The quick cloth chips on the page, each with the cloth it searches for. */
  clothChips() {
    return CLOTH_CHIPS.map(([id, term]) => ({ chip: this.$(`#${id}`), term })).filter((c) => c.chip);
  }

  /** "More filters" counts the filters in use; each chip shows whether it is on. */
  syncFilterControls(s = this.page.getState()) {
    const f = s.filters;
    const active = [f.fibre, f.colourFamily, f.minWidthCm, f.goodFor].filter(Boolean).length;
    this.$("#filters-toggle").textContent = active ? `More filters (${active})` : "More filters";
    const pairs = f.goodFor === "reversible";
    this.$("#chip-pairs").setAttribute("aria-pressed", String(pairs));
    this.$("#chip-pairs-hint").hidden = !pairs;
    const query = foldText(f.query.trim());
    for (const { chip, term } of this.clothChips()) chip.setAttribute("aria-pressed", String(query !== "" && query === foldText(term)));
  }

  // ----- fabric grid -----

  renderGrid() {
    const s = this.page.getState();
    const grid = this.$("#fabric-grid");
    const visible = new Set(s.visibleFabricIds);
    const fabrics = s.catalogue.filter((f) => visible.has(f.id));
    this.pairsOn = s.filters.goodFor === "reversible";
    grid.replaceChildren(...fabrics.map((f) => this.card(f)));
    const n = fabrics.length;
    const all = s.catalogue.length;
    this.$("#results-count").textContent = n === 0
      ? "No fabrics match those filters. Try clearing one."
      : n === all ? `${all} fabrics` : `${n} of ${all} fabrics`;
    this.syncFilterControls(s);
  }

  cardState(f) {
    if (!this.cards.has(f.id)) {
      const first = f.colours.find((c) => c.stockMetres >= 0.5) || f.colours[0];
      this.cards.set(f.id, { colourId: first.id, metres: "1" });
    }
    return this.cards.get(f.id);
  }

  card(f) {
    const st = this.cardState(f);
    const colour = () => f.colours.find((c) => c.id === st.colourId) || f.colours[0];
    const cid = `card-${f.id}`;
    const swatch = swatchEl(f.swatch, colour().hex, "swatch--hero", f.id, colour().id);
    const colourName = el("span", { class: "colour-name", text: colour().name });
    const stock = el("p", { class: "stock", id: `${cid}-stock` });
    const msg = el("p", { class: "card-msg", id: `${cid}-msg`, role: "status" });
    // With "Reversible pairs" on, a paired card says what it pairs with and offers "Add both".
    const pairLine = this.pairsOn && f.reversiblePairs.length ? el("p", { class: "pair-line", id: `${cid}-pair` }) : null;
    const addBoth = pairLine ? el("button", { type: "button", class: "btn btn-quiet", "aria-describedby": `${cid}-pair ${cid}-msg` }, "Add both") : null;

    const options = [];
    const picker = el("fieldset", { class: "colour-picker" },
      el("legend", {}, "Colour: ", colourName),
      el("div", { class: "colour-options" }, f.colours.map((c) => {
        const input = el("input", {
          type: "radio", name: `${cid}-colour`, value: c.id, id: `${cid}-${c.id}`,
          checked: c.id === st.colourId,
          onchange: () => {
            st.colourId = c.id;
            recolour(swatch, f.id, c);
            colourName.textContent = c.name;
            msg.textContent = "";
            this.updateStock(f.id);
          },
        });
        const label = el("label", { class: "colour-option", for: `${cid}-${c.id}`, title: c.name },
          input,
          swatchEl(f.swatch, c.hex, "swatch--dot"),
          el("span", { class: "sr-only", text: `${c.name}${isOnRequest(c) ? " (out of stock, on request)" : ""}` }));
        options.push({ label, colourId: c.id });
        return label;
      })));

    const metres = el("input", {
      type: "number", id: `${cid}-metres`, name: "metres", min: "0.5", step: "0.1", inputmode: "decimal",
      value: st.metres, required: true, "aria-describedby": `${cid}-hint ${cid}-stock ${cid}-msg`,
      oninput: (e) => { st.metres = e.target.value; },
    });
    const add = el("button", { type: "submit", class: "btn btn-quiet" }, "Add to bag");
    const done = (r) => {
      msg.className = "card-msg ok";
      this.lastAdded = f.id;
      this.$("#basket-back").setAttribute("href", `#${cid}`);
      this.announce(r.message);
      // on phones the line can sit under the bottom bar: bring it into view (no focus move)
      globalThis.UX?.reveal(msg);
    };
    const refused = (r) => {
      msg.className = "card-msg bad";
      msg.textContent = r.reason;
      if (r.field === "metres") metres.focus();
    };

    const form = el("form", {
      class: "card-buy", novalidate: true, "aria-label": `Buy ${f.name}`,
      onsubmit: (e) => {
        e.preventDefault();
        const r = this.page.addToBasket({ fabricId: f.id, colourId: st.colourId, metres: metres.value });
        if (!r.ok) return refused(r);
        msg.textContent = `Added ${r.line.metres === Number(metres.value) ? "" : "more "}to your bag (${r.line.metres} m in total).`;
        done(r);
      },
    },
      picker,
      el("div", { class: "buy-row" },
        el("label", { class: "metres-field", for: `${cid}-metres` },
          el("span", { class: "label-text", text: "Metres" }),
          el("span", { class: "unit-input" }, metres, el("span", { "aria-hidden": "true", text: "m" }))),
        // (said once on the page, over the fabrics; read out here with each field)
        el("span", { class: "sr-only", id: `${cid}-hint`, text: "From 0.5 m, in 10 cm steps" }), stock),
      pairLine,
      el("div", { class: "add-row" }, add, addBoth),
      msg);

    if (addBoth) {
      addBoth.addEventListener("click", () => {
        const rp = this.pairFor(f, st.colourId);
        if (!rp) return refused({ reason: `${colour().name} has no pair. Choose ${this.pairedColours(f)}.` });
        const r = this.page.addPair({ pairId: rp.pairId, metres: metres.value });
        if (!r.ok) return refused(r);
        msg.textContent = `Added ${metres.value.trim()} m of each to your bag.`;
        done(r);
      });
    }

    const facts = [f.reversiblePair ? "Reversible pair" : "", f.directional ? "One-way design" : "", f.stretch ? "Stretch" : ""].filter(Boolean);
    // The buying controls show first; the description, origin, pairs, fibre and uses sit in
    // "Origin and uses", closed on every screen so the cards stay short.
    const more = el("details", { class: "card-more" },
      el("summary", { class: "card-more__sum" }, "Origin and uses"),
      f.cuts.length ? el("div", { class: "cuts", id: `${cid}-cuts` },
        el("p", { class: "cuts-h", text: "What it cuts, one face" }),
        el("ul", {}, f.cuts.map((c) => el("li", {}, el("strong", { text: fmtMetres(c.metres) }), `: ${c.what}`))),
        el("a", { class: "cuts-link", href: `${SHOP.collective.url}?sample=capsule#create` }, "See these pieces in the SZUGAR Studio")) : null,
      el("p", { class: "desc", text: f.description }),
      f.origin ? el("p", { class: "origin" }, el("span", { class: "origin-label", text: "Deadstock origin: " }), f.origin) : null,
      f.reversiblePairs.length ? el("div", { class: "pairs" },
        el("span", { class: "origin-label", text: "Pairs:" }),
        el("ul", {}, f.reversiblePairs.map((rp) => {
          const mine = (f.colours.find((c) => c.id === rp.colourId) || {}).name || rp.colourId;
          const partner = `${rp.pairsWith.fabricName}, ${rp.pairsWith.colourName}`;
          const link = el("a", {
            href: `#card-${rp.pairsWith.fabricId}`,
            onclick: (e) => this.showPartner(e, rp.pairsWith),
          }, partner);
          return rp.side === "side1"
            ? el("li", {}, `${mine} out, with `, link, " in")
            : el("li", {}, `${mine} in, behind `, link);
        }))) : null,
      f.cuts.length ? el("p", { class: "capsule-line" }, el("span", { class: "origin-label", text: "The whole capsule: " }),
        `one face of every piece in ${CAPSULE_CUTS.colours.map((c) => `${c.name} ${fmtMetres(c.metres)}`).join(", ")}. ${CAPSULE_CUTS.note}`) : null,
      el("p", { class: "fibre-line", text: `${f.composition} · ${titleCase(f.drape)} drape` }),
      el("p", { class: "uses-line", text: `Good for: ${f.goodFor.filter((t) => t !== "reversible").map((t) => GOOD_FOR_LABELS[t] || t).join(", ")}` }));

    const article = el("article", { class: "fabric-card", id: cid, "aria-labelledby": `${cid}-h` },
      swatch,
      el("div", { class: "card-body" },
        el("header", { class: "card-head" },
          el("h3", { id: `${cid}-h`, text: f.name }),
          el("p", { class: "price" }, el("strong", { text: formatPence(f.pricePerMetrePence) }), el("span", { text: " / m" }))),
        el("p", { class: "spec-line", text: [`${f.widthCm} cm wide`, `${f.weightGsm} gsm`, ...facts].join(" · ") }),
        form, more));
    // Keep references to the parts updateStock changes, so it never searches the page.
    this.cardRefs.set(f.id, { stock, msg, add, addBoth, pairLine, options });
    this.updateStock(f.id);
    return article;
  }

  /** The reversible pair this card's colour belongs to, or null. */
  pairFor(f, colourId) {
    return f.reversiblePairs.find((rp) => rp.colourId === colourId) || null;
  }

  /** "Graphite or Pearl": the colours of this fabric that belong to a pair. */
  pairedColours(f) {
    const names = [...new Set(f.reversiblePairs.map((rp) => (f.colours.find((c) => c.id === rp.colourId) || {}).name || rp.colourId))];
    return names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names[0];
  }

  updateStock(fabricId) {
    const refs = this.cardRefs.get(fabricId);
    if (!refs) return;
    const s = this.page.getState();
    const f = s.catalogue.find((x) => x.id === fabricId);
    const st = this.cardState(f);
    const c = f.colours.find((x) => x.id === st.colourId);
    const out = c.stockMetres - c.inBasketMetres < 0.5;
    let text = isOnRequest(c) ? "Out of stock in this colour: on request, ask the shop" : `${c.stockMetres} m in stock`;
    if (c.inBasketMetres) text += ` · ${c.inBasketMetres} m in your bag`;
    refs.stock.textContent = text;
    refs.stock.className = c.stockMetres < 3 ? "stock low" : "stock";
    refs.add.disabled = out;
    refs.add.textContent = out ? (isOnRequest(c) ? "On request" : "All in bag") : "Add to bag";
    if (refs.pairLine) {
      const rp = this.pairFor(f, c.id);
      refs.pairLine.textContent = rp
        ? `${rp.side === "side1" ? "Inside" : "Outside"}: ${rp.pairsWith.fabricName}, ${rp.pairsWith.colourName}`
        : `Choose ${this.pairedColours(f)} for its pair.`;
      refs.addBoth.disabled = !rp;
    }
    for (const option of refs.options) {
      const col = f.colours.find((x) => x.id === option.colourId);
      option.label.className = isOnRequest(col) ? "colour-option is-out" : "colour-option";
    }
  }

  refreshCardStock() {
    for (const id of this.cards.keys()) this.updateStock(id);
  }

  /**
   * A partner link in a card's reversible pairs: show the partner card with the paired
   * colour picked. When a filter hides that card, clear the filters first, so the link
   * always lands. Browser only (it needs the rendered card).
   */
  showPartner(event, pairsWith) {
    const s = this.page.getState();
    if (!s.visibleFabricIds.includes(pairsWith.fabricId)) {
      this.$("#filters").reset();
      this.page.setFilters({ query: "", fibre: "", colourFamily: "", minWidthCm: 0, goodFor: "" });
    }
    const colour = document.getElementById(`card-${pairsWith.fabricId}-${pairsWith.colourId}`);
    if (colour && !colour.checked) colour.click();
    if (globalThis.UX) {
      event.preventDefault();
      globalThis.UX.reveal(`#card-${pairsWith.fabricId}`, { block: "start" });
      globalThis.UX.reveal(`#card-${pairsWith.fabricId}-h`, { focus: true, scroll: false });
    }
  }

  // ----- basket -----

  renderBasket() {
    const s = this.page.getState();
    const b = s.basket;
    const list = this.$("#basket-lines");
    this.$("#basket-count").textContent = b.lineCount ? `${b.lineCount}` : "0";
    this.$("#header-basket").setAttribute("aria-label", `Bag: ${b.lineCount} line${b.lineCount === 1 ? "" : "s"}, ${b.subtotal}`);
    const chipTotal = this.$("#basket-chip-total");
    chipTotal.textContent = b.lineCount ? b.subtotal : "";
    chipTotal.hidden = b.lineCount === 0;
    this.$("#basket-subtotal").textContent = b.subtotal;
    // A demo order just placed reads first, not "Your bag is empty".
    this.$("#basket-empty").hidden = b.lineCount > 0 || !this.$("#confirmation").hidden;
    this.$("#basket-foot").hidden = b.lineCount === 0;
    // "Check out" reveals the form; an emptied bag closes it again.
    if (b.lineCount === 0 && !this.review) this.checkoutOpen = false;
    this.$("#checkout").hidden = !(this.checkoutOpen || this.review);
    this.$("#checkout-open").setAttribute("aria-expanded", String(Boolean(this.checkoutOpen)));
    list.replaceChildren(...b.lines.map((l) => this.basketLine(l)), ...(b.makes || []).map((m) => this.makeLine(m)));
    this.renderBasketBar(b);
  }

  /**
   * The bottom bar on phones and tablets is for the bag only: the cuts and total with
   * "Bag and checkout", or "Demo order placed" with "View order". With neither, there is no
   * bar. js/ux.js draws it and hides it over the bag and checkout.
   *
   * :param b: basketSummary(), when the caller has it.
   */
  renderBasketBar(b = this.page.basketSummary()) {
    const total = this.$("#basket-bar-total");
    const go = this.$("#basket-bar-go");
    let status = "";
    let label = "";
    let href = "#basket";
    if (b.lineCount > 0) {
      status = `${b.lineCount} ${b.makes ? "item" : "cut"}${b.lineCount === 1 ? "" : "s"} · ${b.subtotal}`;
      label = "Bag and checkout";
    } else if (!this.$("#confirmation").hidden) {
      status = "Demo order placed";
      label = "View order";
      href = "#confirmation";
    }
    total.textContent = status;
    total.hidden = !status;
    // the header chip shows the same total from 480px, so CSS hides this line there
    total.dataset.total = b.lineCount > 0 ? "1" : "0";
    go.textContent = label || "Bag and checkout";
    go.setAttribute("href", href);
    go.hidden = !label;
    // the bar is for the bag only: with nothing in it, there is no bar (Ask is in the header)
    globalThis.UX?.bar?.set({ status, mainLabel: label, mainHref: href, show: Boolean(label) });
  }

  /** "Bag and checkout" goes to the bag and its heading; "View order" to the receipt. */
  wireBasketBar() {
    // "Check out" (the bag's primary action) reveals the checkout form and moves focus to it.
    this.$("#checkout-open").addEventListener("click", () => {
      this.checkoutOpen = true;
      this.renderBasket();
      const heading = this.$("#checkout-h");
      if (globalThis.UX) {
        globalThis.UX.reveal(this.$("#checkout"), { block: "start" });
        globalThis.UX.reveal(heading, { focus: true, scroll: false });
      } else heading.focus();
    });
    this.$("#basket-bar-go").addEventListener("click", (event) => {
      if (!globalThis.UX) return;
      event.preventDefault();
      const order = this.$("#basket-bar-go").getAttribute("href") === "#confirmation";
      const panel = order ? this.$("#confirmation") : this.$("#basket");
      globalThis.UX.reveal(panel, { block: "start" });
      globalThis.UX.reveal(order ? this.$("#confirm-h") : this.$("#basket-h"), { focus: true, scroll: false });
    });
    this.$("#basket-back").addEventListener("click", (event) => {
      if (!globalThis.UX) return;
      event.preventDefault();
      const card = this.lastAdded && this.page.getState().visibleFabricIds.includes(this.lastAdded) ? `#card-${this.lastAdded}` : "#fabrics";
      globalThis.UX.reveal(card, { block: "start" });
      globalThis.UX.reveal(card === "#fabrics" ? "#fabrics-h" : `${card}-h`, { focus: true, scroll: false });
    });
  }

  /** A bag line from the offcut shelf: one of it, so there is only Remove. */
  makeLine(m) {
    return el("li", { class: "basket-line" },
      el("img", { class: "swatch--line line-make", src: `./media/offcuts/${m.id}.webp`, alt: "", width: "56", height: "56" }),
      el("div", { class: "line-main" },
        el("div", { class: "line-head" }, el("p", { class: "line-name" }, el("strong", { text: m.name })), el("p", { class: "line-total", text: m.lineTotal })),
        el("p", { class: "line-meta", text: m.cloth }),
        el("div", { class: "line-controls" }, el("button", { type: "button", class: "btn btn-quiet", "aria-label": `Remove the ${m.name.toLowerCase()}`,
          onclick: () => { const r = this.page.removeMake(m.id); this.announce(r.ok ? r.message : r.reason); this.$("#basket-h").focus(); } }, "Remove"))));
  }

  /** The lines of an order, cloth first, for the review and the receipt. */
  orderLines(o) {
    return [...o.lines.map((l) => el("li", {}, el("span", { text: `${l.fabricName}, ${l.colourName} — ${l.metres} m` }), el("span", { text: l.lineTotal }))),
      ...(o.makes || []).map((m) => el("li", {}, el("span", { text: m.name }), el("span", { text: m.lineTotal })))];
  }

  basketLine(l) {
    const id = `bl-${l.fabricId}-${l.colourId}`;
    const msg = el("p", { class: "line-msg", id: `${id}-msg`, role: "status" });
    const input = el("input", {
      type: "number", id: `${id}-m`, min: "0.5", step: "0.1", inputmode: "decimal", value: String(l.metres),
      "aria-describedby": `${id}-msg`,
    });
    const commit = () => {
      if (Number(input.value) === l.metres) return;
      const r = this.page.setBasketMetres([{ fabricId: l.fabricId, colourId: l.colourId, metres: input.value }]);
      if (r.ok) {
        this.announce(r.message);
        const again = document.getElementById(`${id}-m`);
        if (again) again.focus();
      } else {
        msg.textContent = r.reason;
        msg.className = "line-msg bad";
      }
    };
    input.addEventListener("change", commit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } });
    return el("li", { class: "basket-line" },
      swatchEl(l.swatch, l.hex, "swatch--line", l.fabricId, l.colourId),
      el("div", { class: "line-main" },
        el("div", { class: "line-head" },
          el("p", { class: "line-name" }, el("strong", { text: l.fabricName }), el("span", { text: ` · ${l.colourName}` })),
          el("p", { class: "line-total", text: l.lineTotal })),
        el("p", { class: "line-meta", text: `${l.pricePerMetre} per metre` }),
        el("div", { class: "line-controls" },
          el("label", { for: `${id}-m`, class: "line-metres" },
            el("span", { class: "sr-only", text: `Metres of ${l.fabricName}, ${l.colourName}` }),
            el("span", { class: "unit-input" }, input, el("span", { "aria-hidden": "true", text: "m" }))),
          el("button", {
            type: "button", class: "btn btn-quiet",
            "aria-label": `Remove ${l.fabricName}, ${l.colourName}`,
            onclick: () => {
              const r = this.page.setBasketMetres([{ fabricId: l.fabricId, colourId: l.colourId, metres: 0 }]);
              if (r.ok) {
                this.announce(`Removed ${l.fabricName} in ${l.colourName}. ${r.message}`);
                this.$("#basket-h").focus();
              }
            },
          }, "Remove")),
        msg));
  }

  // ----- checkout -----

  readCheckout() {
    let fulfilment = "";
    if (this.$("#c-post").checked) fulfilment = "post";
    else if (this.$("#c-pickup").checked) fulfilment = "pickup";
    return {
      name: this.$("#c-name").value,
      email: this.$("#c-email").value,
      fulfilment,
      address: this.$("#c-address").value,
    };
  }

  wireCheckout() {
    const form = this.$("#checkout-form");
    const addressRow = this.$("#address-row");
    const syncAddress = () => {
      const post = this.readCheckout().fulfilment === "post";
      addressRow.hidden = !post;
      this.$("#c-address").required = post;
    };
    form.addEventListener("change", syncAddress);
    syncAddress();

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      this.clearErrors();
      const r = this.page.checkOrder({ ...this.readCheckout(), expectedVersion: this.page.getState().version });
      if (!r.ok) return this.showError(r);
      this.review = r;
      this.showReview(r);
    });
    this.$("#review-back").addEventListener("click", () => this.cancelReview());
    this.$("#review-place").addEventListener("click", () => {
      const r = this.page.placeDemoOrder({ ...this.readCheckout(), expectedVersion: this.review.version });
      if (!r.ok) {
        this.cancelReview();
        return this.showError(r);
      }
      this.review = null;
      this.$("#review").hidden = true;
      form.hidden = false;
      form.reset();
      this.renderBasket();
      syncAddress();
      this.showConfirmation(r.order);
      this.announce(r.message);
    });
    this.$("#confirm-dismiss").addEventListener("click", () => {
      this.$("#confirmation").hidden = true;
      this.renderBasket();
      this.$("#fabrics-h").focus();
    });
  }

  clearErrors() {
    const err = this.$("#checkout-error");
    err.hidden = true;
    err.textContent = "";
    for (const id of ["#c-name", "#c-email", "#c-address", "#c-pickup"]) { this.$(id).removeAttribute("aria-invalid"); this.$(id).removeAttribute("aria-describedby"); }
  }

  showError(r) {
    const err = this.$("#checkout-error");
    err.textContent = r.reason;
    err.hidden = false;
    const map = { name: "#c-name", email: "#c-email", address: "#c-address", fulfilment: "#c-pickup" };
    const target = map[r.field] && this.$(map[r.field]);
    if (target) {
      target.setAttribute("aria-invalid", "true");
      target.setAttribute("aria-describedby", "checkout-error");
      if (globalThis.UX) {
        // the message and the field's label stay in view below the sticky header: show the
        // message at the top, then focus the field without another scroll
        globalThis.UX.reveal(err, { block: "start" });
        globalThis.UX.reveal(target, { focus: true, scroll: false });
      } else target.focus();
    } else if (globalThis.UX) {
      globalThis.UX.reveal(err, { block: "start", focus: true });
    } else {
      err.focus();
    }
  }

  showReview(r) {
    this.$("#checkout-form").hidden = true;
    const box = this.$("#review");
    const lines = this.$("#review-lines");
    lines.replaceChildren(...this.orderLines(r));
    this.$("#review-who").textContent = `${r.name} · ${r.email}`;
    this.$("#review-how").textContent = r.fulfilment === "post" ? `${r.fulfilmentLabel} to: ${r.address}` : r.fulfilmentLabel;
    this.$("#review-subtotal").textContent = r.subtotal;
    this.$("#review-delivery").textContent = r.deliveryPence === 0 ? "Free" : r.delivery;
    this.$("#review-total").textContent = r.total;
    box.hidden = false;
    this.$("#review-h").focus();
  }

  cancelReview(message) {
    this.review = null;
    const box = this.$("#review");
    const hadFocus = box.contains(document.activeElement);
    box.hidden = true;
    this.$("#checkout-form").hidden = false;
    this.renderBasket();
    if (message) this.showError({ reason: message, field: null });
    // focus never falls to the page when the review it was in disappears
    if (hadFocus && !message) this.$("#checkout-form").querySelector("input, select, textarea, button")?.focus();
  }

  /**
   * Show the order just placed, by the page's own button or by the assistant, in the
   * confirmation panel, and close any review it replaces. Moves no focus.
   */
  showPlacedOrder() {
    if (this.review) {
      this.review = null;
      this.$("#review").hidden = true;
      this.$("#checkout-form").hidden = false;
    }
    this.clearErrors();
    this.renderConfirmation(this.page.latestOrder);
  }

  showConfirmation(o) {
    this.renderConfirmation(o);
    this.$("#confirm-h").focus();
  }

  renderConfirmation(o) {
    const box = this.$("#confirmation");
    this.$("#confirm-number").textContent = o.orderNumber;
    this.$("#confirm-lines").replaceChildren(...this.orderLines(o));
    this.$("#confirm-total").textContent = `${o.total} (${o.deliveryPence === 0 ? "free delivery" : `including ${o.delivery} postage`})`;
    this.$("#confirm-how").textContent = o.fulfilment === "post" ? `${o.fulfilmentLabel} to ${o.address}` : o.fulfilmentLabel;
    box.hidden = false;
    this.$("#basket-empty").hidden = true;
    this.renderBasketBar();
  }

  // ----- policies (rendered from SHOP) -----

  renderPolicies(s) {
    const shop = s.shop;
    const root = this.$("#policies-body");
    // Each block is a disclosure, closed on every screen; a link to one opens it.
    const block = (title, ...children) => el("details", { class: "policy" },
      el("summary", { class: "policy-sum" }, el("h3", { text: title })), ...children);
    const list = (items) => el("ul", {}, items.map((t) => el("li", { text: t })));
    const f = shop.fulfilment;
    root.replaceChildren(
      block("Deadstock", el("p", { text: shop.deadstock.summary }), list(shop.deadstock.rules)),
      block("Charity trims", el("p", { text: shop.charityTrims })),
      block("Cutting", list(shop.cutting.rules)),
      Object.assign(block("Collection and post", el("dl", { class: "policy-dl" },
        [f.pickup, f.post].map((x) => el("div", {}, el("dt", { text: x.label }), el("dd", { text: x.description }))))), { id: "policy-post" }),
      block("Returns", list(shop.returns)),
      block(`Opening hours · ${s.today.openingHours === "Closed" ? "Closed today" : `Open today ${s.today.openingHours}`}`, el("dl", { class: "hours" },
        shop.openingHours.map((h) => el("div", { class: h.day.startsWith(s.today.label.slice(0, 3)) ? "is-today" : null },
          el("dt", { text: h.day }), el("dd", { text: h.opens ? `${h.opens}–${h.closes}` : "Closed" }))))),
      block("Find us",
        el("address", {}, ...shop.address.lines.flatMap((l, i) => (i ? [el("br"), l] : [l]))),
        el("p", {}, el("a", { href: `mailto:${shop.email}`, text: shop.email }), el("br"), shop.phone),
        el("p", { class: "fine", text: `Open today: ${s.today.openingHours === "Closed" ? "closed" : s.today.openingHours}` })),
    );
    // The demo status is said once on browsing screens (the footer) and again at checkout.
  }
}

/** Static access to the single page object, which site-actions.js and site.js use. */
export class App {
  // In a browser the basket is kept on this site's origin, so it survives a reload and the
  // basket window can add to it. In Node (tests) there is no store.
  static page = new ShopPage({ store: typeof window !== "undefined" ? BasketStore.browser() : null, shelfStore: typeof window !== "undefined" ? ShelfStore.browser() : null });
  static view = null;
}

if (typeof document !== "undefined" && document.querySelector && document.querySelector("#fabric-grid")) {
  App.view = new ShopView(App.page);
  App.view.init();
  // The basket window, or this shop in another tab, changed the saved basket: show it here too.
  globalThis.addEventListener?.("storage", (event) => {
    if (event.key === null || event.key === BasketStore.key()) App.page.reloadBasket();
  });
  // A basket link (#basket=...) adds its lines once, then leaves the address bar, so a
  // reload does not add them again; also when the shop is already open and only the
  // fragment changes.
  const takeBasketLink = () => {
    if (typeof location === "undefined" || !App.view.applyBasketLink(location.hash)) return;
    history.replaceState(null, "", location.pathname + location.search);
    document.getElementById("basket").scrollIntoView();
  };
  takeBasketLink();
  globalThis.addEventListener?.("hashchange", takeBasketLink);
  // the Studio's "Offer it on the offcut shelf"
  const takeShelfLink = () => {
    if (typeof location === "undefined" || !App.view.applyShelfLink(location.hash)) return;
    history.replaceState(null, "", location.pathname + location.search);
    document.getElementById("shelf").scrollIntoView();
  };
  takeShelfLink();
  globalThis.addEventListener?.("hashchange", takeShelfLink);
}
