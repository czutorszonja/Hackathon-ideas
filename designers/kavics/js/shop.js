// SZUGAR designer shop — page logic, shared by every SZUGAR brand-extension site.
// One page object (App.page) owns all state. The page's own buttons and forms call the
// same methods the assistant calls, so both follow one set of rules. Every operation
// that cannot be done returns {ok: false, reason, field} and changes nothing. Methods
// throw only on genuine bugs. Nothing here touches the DOM at import time, so tests and
// the action bridge can import it in plain Node or a hidden frame.
//
// The catalogue comes from js/catalogue.js (catalogue.json at the site root is written
// from it by designers/sync.mjs). Fit rules come from js/standard.js, an identical copy
// of the SZUGAR Fit Standard.
import { DESIGNER, PIECES, SHOP } from "./catalogue.js";
import { STUDIO } from "./collective.js";
import {
  ADJUSTERS, ADJUST_RANGE_CM, FIT_BANDS, JOINS, MODULE_KINDS, STANDARD_VERSION, bandFor, joinCircumference,
} from "./standard.js";

// ---------- constants ----------

export const BAND_IDS = FIT_BANDS.map((b) => b.id);
export const MTM = "MTM"; // the size code of a made-to-measure line
export const SIZES = [...BAND_IDS, MTM];
export const PRINTS = ["poppy", "stripe", "gingham", "linen", "indigo", "plain"];
export const MAX_QUANTITY = 3;
const MAX_TEXT = 200;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// A UK postcode anywhere in the address, in the official format (outward code, spaces or
// none, inward code), such as "LS1 4AP", "sw1a1aa" or "HM1 1AA". A no-break space (which
// some phones and pasted addresses use) counts as a space.
export const UK_POSTCODE_RE = /(?:^|[^A-Za-z0-9])[A-Za-z]{1,2}[0-9][A-Za-z0-9]?[ \t\u00a0\u202f]*[0-9][ABD-HJLNP-UW-Zabd-hjlnp-uw-z]{2}(?![A-Za-z0-9])/;
const SEARCH_KEYS = ["kind", "band", "join", "shape", "length", "neckline", "maxPriceGBP", "print"];
const PIECE_KEYS = ["pieceId", "band", "madeToMeasure", "quantity"];
const BAND_KEYS = ["bust", "waist", "hip"];
/** The body girths find_band accepts, in cm. Outside this, it is a typo, not a body. */
export const GIRTH_LIMITS_CM = [40, 220];
const ORDER_KEYS = ["name", "email", "fulfilment", "address", "expectedVersion"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Module kinds with readable names, from the standard's MODULE_KINDS. */
export const KINDS = {
  "skirt-base": { label: "Skirt base", partner: "skirt length", base: "a mini skirt that zips to any skirt length" },
  "skirt-length": { label: "Skirt length", partner: "skirt base" },
  "shorts-base": { label: "Shorts base", partner: "trouser leg", base: "a pair of shorts that zips to any trouser legs" },
  "trouser-leg": { label: "Trouser legs", partner: "shorts base" },
  "bodice": { label: "Bodice", partner: "sleeve", base: "a cap-sleeve bodice that zips to any sleeves" },
  "sleeve": { label: "Sleeves", partner: "bodice" },
};

/** The option values each kind allows, read from the standard. */
export const KIND_OPTIONS = Object.fromEntries(Object.entries(MODULE_KINDS).map(([kind, spec]) => {
  const options = {};
  if (spec.lengths) options.length = [...spec.lengths];
  if (spec.shapes) options.shape = [...spec.shapes];
  if (spec.necklines) options.neckline = [...spec.necklines];
  return [kind, options];
}));

const ALL = (key) => [...new Set(Object.values(KIND_OPTIONS).flatMap((o) => o[key] || []))];
export const LENGTHS = ALL("length");
export const SHAPES = ALL("shape");
export const NECKLINES = ALL("neckline");

const OPTION_LABELS = {
  knee: "Knee length", midi: "Midi length", maxi: "Maxi length", ankle: "Ankle length",
  elbow: "Elbow length", wrist: "Wrist length",
  straight: "straight", "a-line": "A-line", flared: "flared", wide: "wide", balloon: "balloon",
  bell: "bell", bishop: "bishop", puff: "puff",
  square: "Square neckline", boat: "Boat neckline", high: "High neckline", v: "V neckline",
};

// ---------- helpers (exported for tests, the view and the bridge) ----------

export function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

/** 16500 -> "£165.00". */
export function formatPence(pence) {
  if (!Number.isInteger(pence)) throw new TypeError(`formatPence needs whole pence, got ${pence}`);
  const sign = pence < 0 ? "-" : "";
  const abs = Math.abs(pence);
  const pounds = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}£${pounds}.${String(abs % 100).padStart(2, "0")}`;
}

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

function pad2(n) {
  return String(n).padStart(2, "0");
}

/** "Band C has 1 in stock." A plain count, without "only" or "left". */
function stockText(piece, band, stock) {
  return `${piece.name} has ${stock} in stock in band ${band}.`;
}

/** Readable names for print values; a site can rename them in SHOP.printLabels. */
export function printLabel(print) {
  return SHOP.printLabels?.[print] || print.charAt(0).toUpperCase() + print.slice(1);
}

/** The join a module kind provides (bases) or attaches at (extensions). */
export function joinOf(kind) {
  const spec = MODULE_KINDS[kind];
  if (!spec) return null;
  return spec.role === "base"
    ? { id: spec.joins[0], side: "provides" }
    : { id: spec.attachesAt, side: "attaches" };
}

/** "Midi length, A-line" from a piece's kind and options. */
export function optionsText(kind, options = {}) {
  if (kind === "bodice") return `${OPTION_LABELS[options.neckline]}, cap sleeve`;
  if (options.length) return `${OPTION_LABELS[options.length]}, ${OPTION_LABELS[options.shape]}`;
  return kind === "skirt-base" ? "Mini, with waist tabs" : "Short, with waist tabs";
}

/** The sentence a card and a result give about joining other SZUGAR pieces. */
export function fitsText(kind, band) {
  const join = joinOf(kind);
  const name = JOINS[join.id].name.toLowerCase();
  const partner = KINDS[kind].partner;
  if (!band) {
    const sizes = BAND_IDS.map((b) => `${b} ${joinCircumference(join.id, b)}`).join(" · ");
    return `Fits any SZUGAR ${partner} of the same band at the ${name} (zip, cm: ${sizes}).`;
  }
  return `Fits any SZUGAR band-${band} ${partner} at the ${name} (${joinCircumference(join.id, band)} cm zip).`;
}

/**
 * Which band's join a made-to-measure piece gets, by join (as the SZUGAR Studio drafts
 * it): the skirt and trouser joins hang from the hip, the sleeve join goes round the arm.
 * The join is the standard size for the top of that band, so it clears your own girth.
 */
const MTM_JOIN_BASIS = {
  "skirt-length": "the band your hip is in",
  "trouser-leg": "the band your hip is in, or a bigger band if your thigh needs a wider leg",
  "sleeve": "the band your bust is in, or a bigger band if your upper arm needs a wider sleeve",
};

/** The sentence a made-to-measure check gives about its join. */
export function madeToMeasureJoinText(kind) {
  const join = joinOf(kind);
  return `Made to measure, its ${JOINS[join.id].name.toLowerCase()} is the standard size for ${MTM_JOIN_BASIS[join.id]}.`;
}

function sizeLabel(size) {
  if (size === MTM) return "Made to measure";
  const band = FIT_BANDS.find((b) => b.id === size);
  return `Band ${band.id} (UK ${band.uk})`;
}

// ---------- bag links (#bag=<pieceId>:<size>:<quantity>[,...]) ----------

const BAG_HASH = "#bag=";
const MAX_LINK_LINES = 12;
// Different lines (piece and size) one demo bag holds: addToBag refuses more, and the
// saved bag is read back up to the same number, so nothing saved is ever dropped.
const MAX_BAG_LINES = 30;
const LINK_ID_RE = /^[a-z0-9-]{1,60}$/;
const LINK_SIZE_RE = /^(?:[A-F]|MTM)$/;
const LINK_QTY_RE = /^[1-9]$/;

/**
 * Build the URL fragment that carries bag lines to the shop page, such as
 * "#bag=pip-poppy-skirt-base:C:1". The bag window (bridge/bag-window.js) links with it.
 */
export function bagHash(lines) {
  const parts = lines.map((l) => [l.pieceId, l.size, String(l.quantity)].map(encodeURIComponent).join(":"));
  return `${BAG_HASH}${parts.join(",")}`;
}

/**
 * Read bag lines from a URL fragment. Returns null when it is not a bag link, else
 * {lines, malformed, problems}: the well-formed lines (at most 12), the parts that could
 * not be read (decoded, cut to 80 characters, for showing) and, for each of those,
 * {line, reason}. The reason is worked out from the whole part, before it is cut, so a
 * long percent-encoded line gets its real reason. It does not check the catalogue or
 * stock: addLinesFromLink does.
 */
export function parseBagHash(hash) {
  if (typeof hash !== "string" || !hash.startsWith(BAG_HASH)) return null;
  const lines = [];
  const malformed = [];
  const problems = [];
  for (const part of hash.slice(BAG_HASH.length).split(",").filter(Boolean)) {
    const fields = decodeLinkFields(part);
    const reason = linkFieldsProblem(fields) || (lines.length >= MAX_LINK_LINES ? tooManyLines() : null);
    if (!reason) {
      lines.push({ pieceId: fields[0], size: fields[1], quantity: Number(fields[2]) });
      continue;
    }
    const line = (fields ? fields.join(":") : part).slice(0, 80);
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

function linkFieldsProblem(fields) {
  if (!fields) return "This part of the link has a broken % code, so it can't be read.";
  if (fields.length !== 3) return "This part of the link isn't a bag line (a line is piece:band:quantity).";
  if (!LINK_ID_RE.test(fields[0])) return "This part of the link has no valid piece id.";
  if (!LINK_SIZE_RE.test(fields[1])) return "The size in this part of the link must be a band from A to F, or MTM for made to measure.";
  if (!LINK_QTY_RE.test(fields[2])) return `The quantity in this part of the link must be from 1 to ${MAX_QUANTITY}.`;
  return null;
}

function tooManyLines() {
  return `A bag link carries at most ${MAX_LINK_LINES} lines, so this one was left out.`;
}

/** Why one part of a bag link is not a bag line, in words for the visitor. */
export function bagLinkProblem(part) {
  return linkFieldsProblem(decodeLinkFields(part)) || tooManyLines();
}

/** The arguments of check_piece / add_to_bag for a bag line's size. */
export function sizeArgs(size) {
  return size === MTM ? { madeToMeasure: true } : { band: size };
}

// ---------- the standard, as plain data for the page and the agent ----------

/** Where made to measure stops: the standard sets joins up to band F only. */
export function madeToMeasureLimit() {
  const F = FIT_BANDS[FIT_BANDS.length - 1];
  return `Made to measure has a limit: its joins are never larger than band ${F.id}'s. So skirt and shorts bases fit a hip up to ${F.hip[1]} cm, and bodices and sleeves suit a bust up to ${F.bust[1]} cm.`;
}

/** What to do when made to measure is not big enough: the designer's (demo) contact. */
export function oneOffText() {
  return `Need more room than that? Email ${SHOP.contact} about a one-off piece.`;
}

function listText(items) {
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : items[0];
}

/**
 * find_band's answer when a girth is larger than band F. Made to measure is drafted at
 * the visitor's own girths, but its joins stay at band F's size, so it cannot make a
 * skirt or shorts base for a hip over band F, nor a bodice or sleeves when the bust
 * (which the standard uses to size the upper arm) is over band F. Names what it can
 * still make, and advises it only when it can make something.
 */
export function overBandF(m) {
  const F = FIT_BANDS[FIT_BANDS.length - 1];
  const groups = [
    { girth: "hip", what: "skirt and shorts bases", kinds: ["skirt-base", "skirt-length", "shorts-base", "trouser-leg"], why: `Their joins stop at band ${F.id}'s size, which fits a hip up to ${F.hip[1]} cm.` },
    { girth: "bust", what: "bodices and sleeves", kinds: ["bodice", "sleeve"], why: `Their arm join stops at band ${F.id}'s size, so it is likely to be tight on your upper arm.` },
  ];
  const over = BAND_KEYS.filter((k) => m[k] > F[k][1]);
  const cannot = groups.filter((g) => m[g.girth] > F[g.girth][1]);
  const can = groups.filter((g) => !cannot.includes(g));
  const names = (list) => (list.length === groups.length ? "any piece" : list[0].what);
  const text = [`Your ${listText(over)} ${over.length > 1 ? "are" : "is"} larger than band ${F.id}, the largest band.`];
  if (cannot.length) {
    text.push(`Made to measure can't make ${names(cannot)} for you.`);
    text.push(...(cannot.length > 1 ? cannot.map((g) => `${g.what[0].toUpperCase()}${g.what.slice(1)}: ${g.why.replace("Their ", "the ")}`) : [cannot[0].why]));
  }
  if (can.length) {
    text.push(`Made to measure can make ${can.length === groups.length ? "every piece" : can[0].what} for you. It is drafted at your measurements plus ${ADJUST_RANGE_CM / 2} cm.`);
    for (const g of can) {
      if (m[g.girth] == null) text.push(`Give your ${g.girth} too: ${g.what} fit a ${g.girth} up to ${F[g.girth][1]} cm.`);
    }
  }
  if (cannot.length) text.push(cannot.length > 1 ? `Email ${SHOP.contact} about a one-off piece.` : `For ${cannot[0].what}, email ${SHOP.contact} about a one-off piece.`);
  return {
    madeToMeasureAdvised: can.length > 0,
    madeToMeasureKinds: can.flatMap((g) => g.kinds),
    note: text.join(" "),
  };
}

/** Bands, joins (with the circumference in every band) and adjusters, from standard.js. */
export function standardSummary() {
  return {
    version: STANDARD_VERSION,
    adjustRangeCm: ADJUST_RANGE_CM,
    bands: FIT_BANDS.map((b) => ({ id: b.id, uk: b.uk, bustCm: b.bust, waistCm: b.waist, hipCm: b.hip })),
    joins: Object.entries(JOINS).map(([id, j]) => ({
      id,
      name: j.name,
      where: j.where,
      fastening: j.fastening,
      circumferenceCm: Object.fromEntries(BAND_IDS.map((band) => [band, joinCircumference(id, band)])),
    })),
    adjusters: Object.entries(ADJUSTERS).map(([id, a]) => ({ id, name: a.name, how: a.how, takesInCm: a.takesInCm })),
    madeToMeasure: `Drafted at your own measurements plus ${ADJUST_RANGE_CM / 2} cm and worn at the middle adjuster setting, so it can be let out or taken in by ${ADJUST_RANGE_CM / 2} cm. Its joins are the standard size for one band: the band your hip is in for skirts and shorts (a bigger band if your thigh needs a wider leg), and the band your bust is in for bodices and sleeves (a bigger band if your upper arm needs a wider sleeve). So other designers' pieces of that band still zip on. ${madeToMeasureLimit()}`,
  };
}

/** Check the catalogue against the standard. Returns a list of problems (empty when fine). */
export function catalogueProblems(pieces = PIECES) {
  const problems = [];
  const ids = new Set();
  for (const p of pieces) {
    const where = p.id || "(no id)";
    if (!LINK_ID_RE.test(p.id || "")) problems.push(`${where}: id must be lower-case letters, digits and hyphens.`);
    if (ids.has(p.id)) problems.push(`${where}: duplicate id.`);
    ids.add(p.id);
    if (!MODULE_KINDS[p.kind]) { problems.push(`${where}: unknown kind ${p.kind}.`); continue; }
    const allowed = KIND_OPTIONS[p.kind];
    for (const [key, values] of Object.entries(allowed)) {
      if (!values.includes(p.options?.[key])) problems.push(`${where}: option ${key} must be one of ${values.join(", ")}.`);
    }
    for (const key of Object.keys(p.options || {})) {
      if (!allowed[key]) problems.push(`${where}: ${p.kind} takes no option ${key}.`);
    }
    for (const side of ["side1", "side2"]) {
      const face = p.faces?.[side];
      if (!face || !face.name || !PRINTS.includes(face.print) || !Array.isArray(face.colors) || !face.colors.length
        || !face.colors.every((c) => /^#[0-9a-f]{6}$/i.test(c))) problems.push(`${where}: ${side} needs a name, a print and hex colours.`);
    }
    if (p.faces?.side2?.print !== "plain") problems.push(`${where}: side 2 is the plain face.`);
    for (const band of BAND_IDS) {
      const b = p.bands?.[band];
      if (!b || !Number.isInteger(b.stock) || b.stock < 0 || !Number.isInteger(b.priceGBP) || b.priceGBP <= 0) {
        problems.push(`${where}: band ${band} needs whole stock and priceGBP.`);
      }
    }
    if (Object.keys(p.bands || {}).some((k) => !BAND_IDS.includes(k))) problems.push(`${where}: unknown band.`);
    const mtm = p.madeToMeasure;
    if (!mtm || !Number.isInteger(mtm.priceGBP) || !Number.isInteger(mtm.weeks) || mtm.weeks < 1) {
      problems.push(`${where}: madeToMeasure needs whole priceGBP and weeks.`);
    }
    if (!p.description) problems.push(`${where}: needs a description.`);
  }
  return problems;
}

/** The public catalogue file (catalogue.json) for this site. */
export function publicCatalogue() {
  return {
    designer: {
      id: DESIGNER.id, name: DESIGNER.name, tagline: DESIGNER.tagline, origin: DESIGNER.origin, network: DESIGNER.network,
    },
    standardVersion: STANDARD_VERSION,
    pieces: PIECES.map((p) => ({
      id: p.id, name: p.name, kind: p.kind, options: p.options, faces: p.faces, bands: p.bands,
      madeToMeasure: p.madeToMeasure, description: p.description,
    })),
  };
}

// ---------- the saved bag ----------

/**
 * Keeps the visitor's bag lines in this browser, on this site's origin, so the bag
 * survives a reload and the bag window (bridge/bag-window.js) can add to the same bag the
 * shop page shows. Only {pieceId, size, quantity} is kept: no personal details. Storage can
 * be missing or blocked (a private window, blocked site data); then load() gives no lines
 * and save() returns false, and the callers say so.
 */
export class BagStore {
  /** The storage key, one per designer site. */
  static key() {
    return `szugar-${DESIGNER.id}-bag-v1`;
  }

  /**
   * The browser's localStorage, or null when there is none or it throws.
   *
   * :return: A BagStore, or null.
   */
  static browser() {
    try {
      const storage = globalThis.localStorage;
      if (!storage) return null;
      const probe = `${BagStore.key()}-probe`;
      storage.setItem(probe, "1");
      storage.removeItem(probe);
      return new BagStore(storage);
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
      const data = JSON.parse(this.storage.getItem(BagStore.key()) || "[]");
      if (!Array.isArray(data)) return [];
      return data.filter((l) => isPlainObject(l) && LINK_ID_RE.test(String(l.pieceId)) && LINK_SIZE_RE.test(String(l.size))
        && Number.isInteger(l.quantity) && l.quantity >= 1 && l.quantity <= MAX_QUANTITY).slice(0, MAX_BAG_LINES)
        .map((l) => ({ pieceId: l.pieceId, size: l.size, quantity: l.quantity }));
    } catch {
      return [];
    }
  }

  /** Save the lines. Returns true when the browser kept them. */
  save(lines) {
    try {
      if (lines.length) this.storage.setItem(BagStore.key(), JSON.stringify(lines));
      else this.storage.removeItem(BagStore.key());
      return true;
    } catch {
      return false;
    }
  }
}

// ---------- the page object ----------

/** The shop: catalogue, bag and demo checkout. */
export class DesignerShopPage {
  /**
   * @param {{now?: () => Date, store?: BagStore|null}} [options] now is injectable for
   *   tests. store keeps the bag in the browser; without one the bag lives in this page only.
   */
  constructor({ now = () => new Date(), store = null } = {}) {
    this.now = now;
    this.pieces = clone(PIECES); // stock changes in memory only
    this.bag = []; // [{pieceId, size, quantity}]
    this.version = 0;
    this.latestOrder = null;
    this.orderSeq = 0;
    this.listeners = new Set();
    this.store = store;
    this.bagSaved = false; // whether the browser kept the bag at the last change
    if (store) this.bag = this.validLines(store.load());
  }

  /**
   * Keep only saved lines the shop would still accept, with the same checks as Add.
   *
   * :param lines: Lines from the store.
   * :return: The accepted lines.
   */
  validLines(lines) {
    const kept = [];
    for (const l of lines) {
      const piece = this.pieces.find((p) => p.id === l.pieceId);
      if (!piece || !SIZES.includes(l.size) || kept.some((k) => k.pieceId === l.pieceId && k.size === l.size)) continue;
      if (l.size !== MTM && l.quantity > piece.bands[l.size].stock) continue;
      kept.push({ ...l });
    }
    return kept;
  }

  /** Save the bag in the browser, if this page has a store. Called after every bag change. */
  persist() {
    this.bagSaved = this.store ? this.store.save(this.bag) : false;
    return this.bagSaved;
  }

  /**
   * Read the bag again from the store, after another tab or the bag window changed it.
   * Returns true when the bag changed.
   */
  reloadBag() {
    if (!this.store) return false;
    const lines = this.validLines(this.store.load());
    if (JSON.stringify(lines) === JSON.stringify(this.bag)) return false;
    this.bag = lines;
    this.version += 1;
    this.emit("bag");
    return true;
  }

  /** Call fn(changeKind) after every change. Returns an unsubscribe function. */
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(kind) {
    for (const fn of this.listeners) fn(kind);
  }

  // ---------- lookups ----------

  findPiece(pieceId) {
    const piece = this.pieces.find((p) => p.id === pieceId);
    if (!piece) return refuse(`There's no piece with id "${pieceId}" in this shop's catalogue.`, "pieceId");
    return { ok: true, piece };
  }

  bagQuantity(pieceId, size) {
    const line = this.bag.find((l) => l.pieceId === pieceId && l.size === size);
    return line ? line.quantity : 0;
  }

  unitPence(piece, size) {
    return (size === MTM ? piece.madeToMeasure.priceGBP : piece.bands[size].priceGBP) * 100;
  }

  /**
   * Read {band | madeToMeasure} into one size code. Exactly one must be given.
   * Returns {ok, size} or a refusal.
   */
  readSize({ band, madeToMeasure } = {}) {
    const hasBand = band != null && band !== "";
    const mtm = madeToMeasure === true;
    if (madeToMeasure != null && typeof madeToMeasure !== "boolean") return refuse("madeToMeasure must be true or false.", "madeToMeasure");
    if (hasBand && mtm) return refuse("Choose either a band or made to measure, not both.", "band");
    if (mtm) return { ok: true, size: MTM };
    if (!hasBand) return refuse(`Choose a fit band (${BAND_IDS.join(", ")}) or made to measure.`, "band");
    if (!BAND_IDS.includes(band)) return refuse(`"${band}" isn't a SZUGAR fit band. Bands are ${BAND_IDS.join(", ")}.`, "band");
    return { ok: true, size: band };
  }

  readQuantity(raw, { allowZero = false } = {}) {
    const q = raw == null ? 1 : raw;
    if (!Number.isInteger(q)) return refuse("Quantity must be a whole number.", "quantity");
    if (allowZero && q === 0) return { ok: true, quantity: 0 };
    if (q < 1) return refuse("Quantity must be at least 1.", "quantity");
    if (q > MAX_QUANTITY) return refuse(`At most ${MAX_QUANTITY} of one piece in one size fit in a demo bag.`, "quantity");
    return { ok: true, quantity: q };
  }

  // ---------- reading ----------

  /** The searchable values, for filters and schemas. */
  options() {
    // Side 2 is always plain, so the print that tells pieces apart is side 1's.
    const prints = PRINTS.filter((pr) => this.pieces.some((p) => p.faces.side1.print === pr));
    return {
      kinds: Object.keys(KINDS),
      kindLabels: Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.label])),
      bands: [...BAND_IDS],
      joins: Object.keys(JOINS),
      shapes: SHAPES,
      lengths: LENGTHS,
      necklines: NECKLINES,
      prints,
      printLabels: Object.fromEntries(prints.map((pr) => [pr, printLabel(pr)])),
    };
  }

  /** One piece as plain data. With a band, only that band's row is listed. */
  pieceSummary(p, { band = null } = {}) {
    const join = joinOf(p.kind);
    const bandIds = band ? [band] : BAND_IDS;
    const prices = BAND_IDS.map((b) => p.bands[b].priceGBP);
    const summary = {
      id: p.id,
      name: p.name,
      kind: p.kind,
      kindLabel: KINDS[p.kind].label,
      role: MODULE_KINDS[p.kind].role,
      options: { ...p.options },
      optionsText: optionsText(p.kind, p.options),
      faces: clone(p.faces),
      reversible: true,
      join: {
        id: join.id,
        name: JOINS[join.id].name,
        side: join.side,
        circumferenceCm: Object.fromEntries(bandIds.map((b) => [b, joinCircumference(join.id, b)])),
      },
      fits: fitsText(p.kind, band),
      bands: bandIds.map((b) => ({
        band: b,
        uk: FIT_BANDS.find((x) => x.id === b).uk,
        stock: p.bands[b].stock,
        priceGBP: p.bands[b].priceGBP,
        price: formatPence(p.bands[b].priceGBP * 100),
        inBag: this.bagQuantity(p.id, b),
      })),
      samePriceInEveryBand: prices.every((x) => x === prices[0]),
      madeToMeasure: {
        priceGBP: p.madeToMeasure.priceGBP,
        price: formatPence(p.madeToMeasure.priceGBP * 100),
        weeks: p.madeToMeasure.weeks,
        inBag: this.bagQuantity(p.id, MTM),
      },
      description: p.description,
    };
    const adjuster = MODULE_KINDS[p.kind].adjusters?.[0];
    if (adjuster) summary.adjuster = { id: adjuster, name: ADJUSTERS[adjuster].name, takesInCm: ADJUSTERS[adjuster].takesInCm };
    return summary;
  }

  bagSummary() {
    const lines = this.bag.map((l) => {
      const piece = this.pieces.find((p) => p.id === l.pieceId);
      const unit = this.unitPence(piece, l.size);
      const line = {
        pieceId: piece.id,
        name: piece.name,
        kindLabel: KINDS[piece.kind].label,
        size: l.size,
        sizeLabel: sizeLabel(l.size),
        quantity: l.quantity,
        unitPrice: formatPence(unit),
        unitPence: unit,
        lineTotal: formatPence(unit * l.quantity),
        lineTotalPence: unit * l.quantity,
      };
      if (l.size === MTM) line.weeks = piece.madeToMeasure.weeks;
      return line;
    });
    const subtotalPence = lines.reduce((sum, l) => sum + l.lineTotalPence, 0);
    return {
      version: this.version,
      lines,
      lineCount: lines.length,
      itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotal: formatPence(subtotalPence),
      subtotalPence,
    };
  }

  today() {
    const d = this.now();
    return {
      iso: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
      label: `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`,
    };
  }

  /** Plain-JSON copy of everything the page shows. Safe to call at any time. */
  getState() {
    return clone({
      shopName: DESIGNER.name,
      designer: {
        id: DESIGNER.id, name: DESIGNER.name, tagline: DESIGNER.tagline, origin: DESIGNER.origin,
        fictional: "A fictional designer, made up for this demo of the SZUGAR collective.",
      },
      demo: SHOP.demoNotice,
      today: this.today(),
      version: this.version,
      bag: this.bagSummary(),
      latestOrder: this.latestOrder,
      policies: {
        fulfilment: SHOP.fulfilment,
        madeToMeasure: `${SHOP.madeToMeasure} ${madeToMeasureLimit()} ${oneOffText()}`,
        returns: SHOP.returns,
        care: SHOP.care,
        contact: SHOP.contact,
        maxQuantityPerLine: MAX_QUANTITY,
      },
      links: {
        studio: { name: STUDIO.name, url: STUDIO.url, offers: STUDIO.offers },
      },
      standard: standardSummary(),
      catalogue: this.pieces.map((p) => this.pieceSummary(p)),
    });
  }

  /**
   * Read-only search. Every criterion is optional; all given criteria must match.
   * band keeps pieces in stock in that band and lists only that band; join keeps pieces
   * that provide or attach at it; print matches side 1 (side 2 is always plain).
   */
  searchPieces(criteria = {}) {
    if (!isPlainObject(criteria)) return refuse("Search criteria must be an object.", "criteria");
    const bad = unknownKey(criteria, SEARCH_KEYS, "search_pieces");
    if (bad) return bad;
    const c = {};
    for (const [key, value] of Object.entries(criteria)) if (value != null && value !== "") c[key] = value;
    const opts = this.options();
    const lists = { kind: opts.kinds, band: opts.bands, join: opts.joins, shape: SHAPES, length: LENGTHS, neckline: NECKLINES, print: PRINTS };
    for (const [key, allowed] of Object.entries(lists)) {
      if (c[key] != null && !allowed.includes(c[key])) {
        return refuse(`"${c[key]}" isn't a ${key} here. Use one of: ${allowed.join(", ")}.`, key);
      }
    }
    if (c.maxPriceGBP != null && (typeof c.maxPriceGBP !== "number" || !Number.isFinite(c.maxPriceGBP) || c.maxPriceGBP < 0)) {
      return refuse("maxPriceGBP must be a number of 0 or more.", "maxPriceGBP");
    }
    const pieces = [];
    for (const p of this.pieces) {
      if (c.kind && p.kind !== c.kind) continue;
      if (c.join && joinOf(p.kind).id !== c.join) continue;
      if (c.shape && p.options.shape !== c.shape) continue;
      if (c.length && p.options.length !== c.length) continue;
      if (c.neckline && p.options.neckline !== c.neckline) continue;
      if (c.print && p.faces.side1.print !== c.print) continue;
      if (c.band && p.bands[c.band].stock < 1) continue;
      if (c.maxPriceGBP != null) {
        const price = c.band ? p.bands[c.band].priceGBP : Math.min(...BAND_IDS.map((b) => p.bands[b].priceGBP));
        if (price > c.maxPriceGBP) continue;
      }
      pieces.push(this.pieceSummary(p, { band: c.band || null }));
    }
    const result = { ok: true, count: pieces.length, pieces };
    const notes = [];
    if (c.band) notes.push(`Only pieces in stock in band ${c.band} are listed. Any piece can also be made to measure.`);
    if (c.print === "plain") notes.push("print matches side 1. Every piece's side 2 is plain, so every piece can be worn plain.");
    if (notes.length) result.note = notes.join(" ");
    return clone(result);
  }

  /**
   * Read-only. Can this piece be had in this size? {ok: true, available, ...} for a valid
   * question (available false with a reason when sold out), or a refusal when the
   * question itself is invalid (unknown piece, no size, bad quantity).
   */
  checkPiece(input = {}) {
    if (!isPlainObject(input)) return refuse("The question must be an object.", "piece");
    const bad = unknownKey(input, PIECE_KEYS, "check_piece");
    if (bad) return bad;
    const found = this.findPiece(input.pieceId);
    if (!found.ok) return found;
    const size = this.readSize(input);
    if (!size.ok) return size;
    const qty = this.readQuantity(input.quantity);
    if (!qty.ok) return qty;
    const piece = found.piece;
    const join = joinOf(piece.kind);
    const inBag = this.bagQuantity(piece.id, size.size);
    const unit = this.unitPence(piece, size.size);
    const answer = {
      ok: true,
      available: true,
      canAddToBag: true,
      pieceId: piece.id,
      name: piece.name,
      kindLabel: KINDS[piece.kind].label,
      optionsText: optionsText(piece.kind, piece.options),
      size: size.size,
      sizeLabel: sizeLabel(size.size),
      quantity: qty.quantity,
      unitPrice: formatPence(unit),
      unitPence: unit,
      price: formatPence(unit * qty.quantity),
      pricePence: unit * qty.quantity,
      inBag,
      join: { id: join.id, name: JOINS[join.id].name, side: join.side },
    };
    const adjuster = MODULE_KINDS[piece.kind].adjusters?.[0];
    if (adjuster) answer.adjuster = ADJUSTERS[adjuster].how;
    if (size.size === MTM) {
      answer.weeks = piece.madeToMeasure.weeks;
      answer.fits = `${fitsText(piece.kind)} ${madeToMeasureJoinText(piece.kind)}`;
      answer.madeToMeasure = `${SHOP.madeToMeasure} ${madeToMeasureLimit()} ${oneOffText()}`;
      if (inBag + qty.quantity > MAX_QUANTITY) {
        answer.canAddToBag = false;
        answer.reason = `You already have ${inBag} made to measure in your bag; at most ${MAX_QUANTITY} of one piece in one size fit in a demo bag.`;
      }
      return answer;
    }
    const stock = piece.bands[size.size].stock;
    answer.stock = stock;
    answer.join.circumferenceCm = joinCircumference(join.id, size.size);
    answer.fits = fitsText(piece.kind, size.size);
    if (qty.quantity > stock) {
      answer.available = false;
      answer.canAddToBag = false;
      answer.reason = stock === 0
        ? `${piece.name} is sold out in band ${size.size}. It can be made to measure (${formatPence(piece.madeToMeasure.priceGBP * 100)}, about ${piece.madeToMeasure.weeks} weeks).`
        : `You asked for ${qty.quantity}, and ${stockText(piece, size.size, stock)}`;
    } else if (inBag + qty.quantity > stock) {
      answer.canAddToBag = false;
      answer.reason = `${stockText(piece, size.size, stock)} You already have ${inBag} in your bag, so ${qty.quantity} more would be more than the shop has.`;
    } else if (inBag + qty.quantity > MAX_QUANTITY) {
      answer.canAddToBag = false;
      answer.reason = `You already have ${inBag} in your bag; at most ${MAX_QUANTITY} of one piece in one size fit in a demo bag.`;
    }
    return answer;
  }

  /**
   * Read-only. Which SZUGAR fit band fits these body girths, by the standard's own rule
   * (standard.bandFor): the smallest band whose top covers every girth given; made to
   * measure when no band is big enough, or when one girth would need more take-in than the
   * adjusters give. It only compares numbers the visitor gives; it measures nothing.
   */
  findBand(input = {}) {
    if (!isPlainObject(input)) return refuse("The measurements must be an object.", "measurements");
    const bad = unknownKey(input, BAND_KEYS, "find_band");
    if (bad) return bad;
    const m = {};
    const [low, high] = GIRTH_LIMITS_CM;
    for (const key of BAND_KEYS) {
      const value = input[key];
      if (value == null || value === "") continue;
      if (typeof value !== "number" || !Number.isFinite(value) || value < low || value > high) {
        return refuse(`${key} must be a body girth in cm, between ${low} and ${high}.`, key);
      }
      m[key] = Math.round(value * 10) / 10;
    }
    if (!Object.keys(m).length) return refuse("Give at least one of bust, waist or hip, in cm.", "bust");
    const given = Object.keys(m);
    const missing = BAND_KEYS.filter((k) => !given.includes(k));
    const fit = bandFor(m);
    const answer = {
      ok: true,
      measurementsCm: m,
      rule: `The smallest band whose top covers every girth given. Each piece is drafted at the top of its band and its adjusters take in up to ${ADJUST_RANGE_CM} cm.`,
    };
    if (missing.length) answer.missing = `Not given: ${missing.join(", ")}. The band may change once ${missing.length === 1 ? "it is" : "they are"} known.`;
    if (!fit.ok) {
      return clone({ ...answer, band: null, ...overBandF(m) });
    }
    const band = FIT_BANDS.find((b) => b.id === fit.band);
    return clone({
      ...answer,
      band: fit.band,
      uk: fit.uk,
      sizeLabel: sizeLabel(fit.band),
      bandRangesCm: { bust: band.bust, waist: band.waist, hip: band.hip },
      takeInCm: fit.takeInCm,
      madeToMeasureAdvised: Boolean(fit.note),
      note: fit.note || `Band ${fit.band} fits: the adjusters take it in to your ${given.length > 1 ? `${given.slice(0, -1).join(", ")} and ${given.at(-1)}` : given[0]}.`,
    });
  }

  // ---------- writing ----------

  /** Add a piece in one size to the bag (adds to an existing line for the same size). */
  addToBag(input = {}) {
    const check = this.checkPiece(input);
    if (!check.ok) return check;
    if (!check.canAddToBag) return refuse(check.reason, "quantity", { stock: check.stock, inBag: check.inBag });
    const line = this.bag.find((l) => l.pieceId === check.pieceId && l.size === check.size);
    if (!line && this.bag.length >= MAX_BAG_LINES) {
      return refuse(`A demo bag holds at most ${MAX_BAG_LINES} different pieces and sizes. Check out, or remove a line from your bag, first.`, "pieceId");
    }
    if (line) line.quantity += check.quantity;
    else this.bag.push({ pieceId: check.pieceId, size: check.size, quantity: check.quantity });
    this.version += 1;
    this.persist();
    this.emit("bag");
    const bag = this.bagSummary();
    return {
      ok: true,
      message: `Added ${check.quantity} × ${check.name}, ${check.sizeLabel}. Bag: ${bag.itemCount} item${bag.itemCount === 1 ? "" : "s"}, ${bag.subtotal}.`,
      line: clone(bag.lines.find((l) => l.pieceId === check.pieceId && l.size === check.size)),
      bag: clone(bag),
      version: this.version,
    };
  }

  /** Set one bag line's quantity; 0 removes it. Used by the bag's own buttons. */
  setLineQuantity({ pieceId, size, quantity } = {}) {
    const index = this.bag.findIndex((l) => l.pieceId === pieceId && l.size === size);
    if (index < 0) return refuse("That piece isn't in your bag in that size.", "pieceId");
    const qty = this.readQuantity(quantity, { allowZero: true });
    if (!qty.ok) return qty;
    const piece = this.pieces.find((p) => p.id === pieceId);
    if (size !== MTM && qty.quantity > piece.bands[size].stock) {
      return refuse(stockText(piece, size, piece.bands[size].stock), "quantity");
    }
    if (qty.quantity === 0) this.bag.splice(index, 1);
    else this.bag[index].quantity = qty.quantity;
    this.version += 1;
    this.persist();
    this.emit("bag");
    return { ok: true, bag: this.bagSummary(), version: this.version };
  }

  /**
   * Put the lines a bag link carries (see parseBagHash) in the bag, each through addToBag,
   * so each gets the same checks as the page's own Add button. A link says what the bag
   * should hold, so opening it twice, or after the bag window saved the line, never adds
   * a line twice: only what the bag lacks is added. A piece and size the link names more
   * than once counts as one line with the quantities added up. Returns null when the
   * fragment is not a bag link, else {ok, added, already, skipped}.
   */
  addLinesFromLink(hash) {
    const parsed = parseBagHash(hash);
    if (!parsed) return null;
    const added = [];
    const already = [];
    const skipped = [...parsed.problems];
    const merged = new Map();
    for (const line of parsed.lines) {
      const key = `${line.pieceId}:${line.size}`;
      if (!merged.has(key)) merged.set(key, { pieceId: line.pieceId, size: line.size, parts: [] });
      merged.get(key).parts.push({ text: `${key}:${line.quantity}`, quantity: line.quantity });
    }
    for (const line of merged.values()) {
      const found = this.findPiece(line.pieceId);
      const have = this.bagQuantity(line.pieceId, line.size);
      // The parts in link order, as many as the shop accepts: when all of them together
      // are refused (say, more than one bag line holds), the first ones are still added
      // and only the parts left over are skipped, each as the link wrote it.
      let refusal = null;
      let kept = line.parts.length;
      for (; kept > 0; kept -= 1) {
        const quantity = line.parts.slice(0, kept).reduce((sum, p) => sum + p.quantity, 0);
        if (found.ok && have >= quantity) {
          already.push({ pieceId: line.pieceId, name: found.piece.name, size: line.size, sizeLabel: sizeLabel(line.size), quantity });
          break;
        }
        const r = this.addToBag({ pieceId: line.pieceId, ...sizeArgs(line.size), quantity: Math.max(1, quantity - have) });
        if (r.ok) {
          added.push({ pieceId: line.pieceId, name: r.line.name, size: line.size, sizeLabel: r.line.sizeLabel, quantity: Math.max(1, quantity - have) });
          break;
        }
        refusal = refusal || r;
      }
      // Each part left over is refused as it stands now, after the first ones went in.
      for (const part of line.parts.slice(kept)) {
        const now = kept ? this.checkPiece({ pieceId: line.pieceId, ...sizeArgs(line.size), quantity: part.quantity }) : null;
        skipped.push({ line: part.text, reason: (now && now.ok && !now.canAddToBag && now.reason) || refusal.reason });
      }
    }
    return { ok: true, added, already, skipped, version: this.version };
  }

  /**
   * Read-only. Check a demo order without placing it. Same input as placeDemoOrder.
   * expectedVersion must equal the bag's current version.
   */
  checkOrder(input = {}) {
    if (!isPlainObject(input)) return refuse("Order details must be an object.", "order");
    const bad = unknownKey(input, ORDER_KEYS, "the demo checkout");
    if (bad) return bad;
    const { name, email, fulfilment, address, expectedVersion } = input;
    if (this.bag.length === 0) return refuse("Your bag is empty. Add a piece first.", "bag");
    if (typeof name !== "string" || name.trim().length < 2) return refuse("Please give a name for the order.", "name");
    if (name.trim().length > 100) return refuse("That name is too long (100 characters at most).", "name");
    if (typeof email !== "string" || email.trim().length > MAX_TEXT || !EMAIL_RE.test(email.trim())) {
      return refuse("Please give a valid email address, like name@example.com.", "email");
    }
    if (!Object.hasOwn(SHOP.fulfilment, fulfilment)) {
      return refuse(`Choose ${Object.keys(SHOP.fulfilment).map((k) => `"${k}"`).join(" or ")}.`, "fulfilment");
    }
    let addr = null;
    if (fulfilment === "post") {
      if (typeof address !== "string" || address.trim().length < 10) return refuse("Posting needs a full UK address, including the postcode.", "address");
      if (address.trim().length > 500) return refuse("That address is too long (500 characters at most).", "address");
      if (!UK_POSTCODE_RE.test(address)) return refuse("Please add the postcode to the address, like LS1 4AP.", "address");
      addr = address.trim();
    }
    if (!Number.isInteger(expectedVersion)) {
      return refuse(`expectedVersion must be the bag version you reviewed (currently ${this.version}).`, "expectedVersion");
    }
    if (expectedVersion < this.version) {
      return refuse(`Your bag has changed since it was reviewed (version ${expectedVersion}; it is now version ${this.version}). Review the bag again before placing the order.`, "expectedVersion", { currentVersion: this.version });
    }
    if (expectedVersion > this.version) {
      return refuse(`Bag version ${expectedVersion} doesn't exist yet (the current version is ${this.version}). Read the bag again before placing the order.`, "expectedVersion", { currentVersion: this.version });
    }
    for (const l of this.bag) {
      const piece = this.pieces.find((p) => p.id === l.pieceId);
      if (l.size !== MTM && l.quantity > piece.bands[l.size].stock) {
        return refuse(`${stockText(piece, l.size, piece.bands[l.size].stock)} Change that line first.`, "bag");
      }
    }
    const bag = this.bagSummary();
    const rule = SHOP.fulfilment[fulfilment];
    const deliveryPence = rule.freeOverPence != null && bag.subtotalPence >= rule.freeOverPence ? 0 : rule.pricePence;
    const weeks = Math.max(0, ...bag.lines.filter((l) => l.size === MTM).map((l) => l.weeks));
    return clone({
      ok: true,
      version: this.version,
      name: name.trim(),
      email: email.trim(),
      fulfilment,
      fulfilmentLabel: rule.label,
      address: addr,
      lines: bag.lines,
      subtotal: bag.subtotal,
      subtotalPence: bag.subtotalPence,
      delivery: deliveryPence === 0 ? "Free" : formatPence(deliveryPence),
      deliveryPence,
      total: formatPence(bag.subtotalPence + deliveryPence),
      totalPence: bag.subtotalPence + deliveryPence,
      madeToMeasureWeeks: weeks || null,
      demo: SHOP.demoNotice,
    });
  }

  /**
   * Irreversible (in this demo: lowers in-memory stock and empties the bag). Runs
   * checkOrder first and refuses if it refuses. No payment, nothing is made or posted.
   */
  placeDemoOrder(input = {}) {
    const check = this.checkOrder(input);
    if (!check.ok) return check;
    for (const l of this.bag) {
      if (l.size === MTM) continue;
      const piece = this.pieces.find((p) => p.id === l.pieceId);
      piece.bands[l.size].stock -= l.quantity;
    }
    this.orderSeq += 1;
    const today = this.today();
    const order = {
      orderNumber: `${DESIGNER.orderPrefix}-${today.iso.replace(/-/g, "").slice(2)}-${1000 + this.orderSeq}`,
      placedOn: today.iso,
      placedOnLabel: today.label,
      name: check.name,
      email: check.email,
      fulfilment: check.fulfilment,
      fulfilmentLabel: check.fulfilmentLabel,
      address: check.address,
      lines: check.lines.map(({ pieceId, name, size, sizeLabel: label, quantity, lineTotal, lineTotalPence, weeks }) =>
        ({ pieceId, name, size, sizeLabel: label, quantity, lineTotal, lineTotalPence, ...(weeks ? { weeks } : {}) })),
      subtotal: check.subtotal,
      subtotalPence: check.subtotalPence,
      delivery: check.delivery,
      deliveryPence: check.deliveryPence,
      total: check.total,
      totalPence: check.totalPence,
      demo: "Demo: no payment taken, nothing will be made or posted.",
    };
    if (check.madeToMeasureWeeks) {
      order.madeToMeasure = `In a real order you would now send your measurements, and made-to-measure pieces would take about ${check.madeToMeasureWeeks} weeks.`;
    }
    this.latestOrder = order;
    this.bag = [];
    this.version += 1;
    this.persist();
    this.emit("order");
    return { ok: true, message: `Demo order ${order.orderNumber} placed. No payment taken; nothing will be made or posted.`, order: clone(order), version: this.version };
  }
}

// ---------- the view (browser only) ----------

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children.flat()) if (c != null) node.append(c);
  return node;
}

/** A fabric face as a CSS swatch: the print in its colours (see .swatch in styles.css). */
export function swatchStyle(face) {
  return face.colors.map((c, i) => `--c${i + 1}:${c}`).join(";");
}

function swatch(face) {
  return el("div", { class: `swatch swatch--${face.print}`, style: swatchStyle(face), "aria-hidden": "true" });
}

/** Both faces side by side, with one caption that names each side. */
function faceStrip(faces) {
  return el("figure", { class: "faces" },
    el("div", { class: "faces-strip" }, swatch(faces.side1), swatch(faces.side2)),
    el("figcaption", { class: "faces-cap" },
      el("span", { class: "face-side", text: "Side 1" }), ` ${faces.side1.name} · `,
      el("span", { class: "face-side", text: "Side 2" }), ` ${faces.side2.name}`));
}

/** Renders App.page and wires the page's controls to the page object's methods. */
export class DesignerShopView {
  constructor(page) {
    this.page = page;
    this.cardRefs = new Map(); // pieceId -> {size, qty, status, add, fits, chips, viewBag}
    this.review = null; // checkOrder result while confirming
    this.$ = (id) => document.getElementById(id);
  }

  init() {
    this.buildFilters();
    this.wireFinder();
    this.renderStandard();
    this.renderGrid();
    this.renderBag();
    this.wireCheckout();
    this.wireBagBar();
    this.page.subscribe((kind) => {
      this.refreshCards();
      this.renderBag();
      if (kind === "order") this.showPlacedOrder();
    });
  }

  announce(text) {
    this.$("live").textContent = text;
  }

  // ---------- filters and grid ----------

  buildFilters() {
    const o = this.page.options();
    const fill = (select, values, labels, any) => {
      select.replaceChildren(el("option", { value: "", text: any }), ...values.map((v) => el("option", { value: v, text: labels(v) })));
    };
    fill(this.$("f-kind"), o.kinds, (k) => o.kindLabels[k], "All pieces");
    fill(this.$("f-band"), o.bands, (b) => `Band ${b} (UK ${FIT_BANDS.find((x) => x.id === b).uk})`, "Any band");
    fill(this.$("f-print"), o.prints, (p) => o.printLabels[p], `Any ${(SHOP.printFilterLabel || "print").toLowerCase()}`);
    for (const id of ["f-kind", "f-band", "f-print"]) this.$(id).addEventListener("change", () => this.renderGrid());
    this.$("f-clear").addEventListener("click", () => {
      for (const id of ["f-kind", "f-band", "f-print"]) this.$(id).value = "";
      this.renderGrid();
    });
  }

  criteria() {
    const c = {};
    if (this.$("f-kind").value) c.kind = this.$("f-kind").value;
    if (this.$("f-band").value) c.band = this.$("f-band").value;
    if (this.$("f-print").value) c.print = this.$("f-print").value;
    return c;
  }

  renderGrid() {
    const criteria = this.criteria();
    const result = this.page.searchPieces(criteria);
    const grid = this.$("piece-grid");
    this.cardRefs.clear();
    const pieces = result.ok ? result.pieces : [];
    grid.replaceChildren(...pieces.map((p) => this.card(p.id, criteria.band || "")));
    this.$("f-count").textContent = `${pieces.length} piece${pieces.length === 1 ? "" : "s"}`;
    // The closed Filter button says how many of its own filters (kind, print) are on.
    const on = ["kind", "print"].filter((k) => criteria[k]).length;
    this.$("f-active").textContent = on ? ` (${on} on)` : "";
    // "Sold-out pieces are hidden" is true only while a band is chosen.
    this.$("f-band-hint").hidden = !criteria.band;
    this.$("grid-empty").hidden = pieces.length > 0;
  }

  // ---------- the band finder ----------

  wireFinder() {
    this.$("bf-go").addEventListener("click", () => this.findBandFromForm());
    for (const id of ["bf-bust", "bf-waist", "bf-hip"]) {
      this.$(id).addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          this.findBandFromForm();
        }
      });
    }
  }

  /**
   * Read the finder's girths, ask page.findBand (the same read find_band wraps) and show
   * its answer. A band that fits sets "Your band", so every card offers that band.
   *
   * :return: findBand's answer.
   */
  findBandFromForm() {
    const input = {};
    for (const [key, id] of [["bust", "bf-bust"], ["waist", "bf-waist"], ["hip", "bf-hip"]]) {
      const raw = String(this.$(id).value ?? "").trim().replace(",", ".");
      if (raw !== "") input[key] = Number(raw);
    }
    const r = this.page.findBand(input);
    const out = this.$("bf-result");
    if (!r.ok) {
      out.textContent = r.reason;
      return r;
    }
    const named = `Band ${r.band} (UK ${r.uk})`;
    const parts = !r.band ? [r.note]
      : r.note.startsWith(`Band ${r.band} `) ? [r.note.replace(`Band ${r.band}`, named)] : [`${named}. ${r.note}`];
    if (r.missing) parts.push(r.missing);
    if (r.band && !r.madeToMeasureAdvised) {
      this.$("f-band").value = r.band;
      this.renderGrid();
      parts.push(`The pieces below now show band ${r.band}.`);
    } else if (r.madeToMeasureAdvised) {
      parts.push("Choose Made to measure in a piece's Size menu.");
    }
    out.textContent = parts.join(" ");
    return r;
  }

  card(pieceId, presetBand) {
    const p = this.page.pieceSummary(this.page.findPiece(pieceId).piece);
    const refs = {};
    const sizeId = `size-${p.id}`;
    const qtyId = `qty-${p.id}`;
    refs.size = el("select", { id: sizeId },
      el("option", { value: "", text: "Choose band…" }),
      // A sold-out band stays in the menu, so the visitor sees it, but cannot be chosen.
      ...p.bands.map((b) => el("option", { value: b.band, disabled: b.stock === 0, text: `Band ${b.band} · UK ${b.uk}${b.stock === 0 ? " · sold out" : ""}` })),
      el("option", { value: MTM, text: "Made to measure" }));
    refs.size.value = presetBand;
    refs.qty = el("select", { id: qtyId }, ...[1, 2, 3].map((n) => el("option", { value: String(n), text: String(n) })));
    refs.qty.value = "1";
    // Not a live region: every bag change refreshes every card, and each would be read out.
    // A change the visitor makes on this card is announced once, through #live.
    refs.status = el("p", { class: "buy-status", id: `status-${p.id}` });
    refs.add = el("button", { type: "button", class: "btn btn-quiet btn-add", text: "Add to bag" });
    refs.fits = el("p", { class: "fits" });
    refs.chips = el("p", { class: "stock-line" });
    // Shown after a successful add, beside the status line.
    refs.viewBag = el("a", { class: "view-bag", href: "#bag", text: "View bag" });
    refs.viewBag.hidden = true;
    // said once: hidden while Made to measure is chosen, because the status line gives it then
    refs.mtm = el("p", { class: "mtm-line", text: `Made to measure: ${p.madeToMeasure.price}, about ${p.madeToMeasure.weeks} weeks.` });
    const update = () => {
      this.updateCard(p.id);
      if (refs.status.textContent) this.announce(refs.status.textContent);
    };
    refs.size.addEventListener("change", () => {
      // a band chosen clears the "choose a band" error tied to the select
      refs.size.removeAttribute("aria-invalid");
      refs.size.removeAttribute("aria-describedby");
    });
    refs.size.addEventListener("change", update);
    refs.qty.addEventListener("change", update);
    refs.add.addEventListener("click", () => this.addFromCard(p.id));
    this.cardRefs.set(p.id, refs);

    const price = p.samePriceInEveryBand
      ? p.bands[0].price
      : `From ${formatPence(Math.min(...p.bands.map((b) => b.priceGBP)) * 100)}`;
    const bands = `bands ${BAND_IDS[0]}–${BAND_IDS[BAND_IDS.length - 1]}`;
    // The default view: the faces, the name, one price line and the buy row. The rest is
    // one tap away under "Details, fit and stock"; updateCard fills it while it is closed.
    const card = el("article", { class: `piece-card piece-card--${p.role}`, id: `piece-${p.id}`, "aria-labelledby": `name-${p.id}` },
      faceStrip(p.faces),
      el("div", { class: "card-body" },
        el("p", { class: "kind-tag" }, el("span", { class: "kind", text: p.kindLabel }), ` ${p.optionsText}`),
        el("h3", { id: `name-${p.id}`, text: p.name }),
        el("p", { class: "price-line" },
          el("strong", { text: price }),
          el("span", { text: ` · ${bands} or made to measure` })),
        el("div", { class: "buy" },
          el("label", { for: sizeId }, "Size", refs.size),
          refs.add),
        el("div", { class: "buy-foot" }, refs.status, refs.viewBag),
        el("details", { class: "more more--card" },
          el("summary", { class: "more__sum" },
            el("span", { class: "more__line", text: "Details, fit and stock" }),
            el("span", { class: "more__hint", "aria-hidden": "true", text: "More" })),
          el("div", { class: "card-more" },
            el("p", { class: "desc", text: p.description }),
            refs.fits,
            refs.chips,
            refs.mtm,
            el("label", { for: qtyId, class: "qty-label" }, "Quantity", refs.qty)))));
    this.updateCard(p.id);
    return card;
  }

  /** Fill a card's stock chips, its join sentence and its status for the chosen size. */
  updateCard(pieceId) {
    const refs = this.cardRefs.get(pieceId);
    if (!refs) return;
    const p = this.page.pieceSummary(this.page.findPiece(pieceId).piece);
    // One plain line, not boxes, so it does not look tappable.
    const inStock = p.bands.filter((b) => b.stock > 0).map((b) => `${b.band} ${b.stock}`);
    const out = p.bands.filter((b) => b.stock === 0).map((b) => b.band);
    refs.chips.textContent = `In stock by band: ${inStock.length ? inStock.join(" · ") : "none"}${out.length ? `. Sold out: ${out.join(", ")} (made to measure instead)` : ""}.`;
    // The "View bag" link belongs to the status it was shown with.
    refs.viewBag.hidden = true;
    const size = refs.size.value;
    refs.mtm.hidden = false;
    refs.fits.textContent = size === MTM
      ? `${fitsText(p.kind)} ${madeToMeasureJoinText(p.kind)}`
      : fitsText(p.kind, BAND_IDS.includes(size) ? size : null);
    if (!size) {
      refs.status.textContent = "";
      refs.status.className = "buy-status";
      return;
    }
    const check = this.page.checkPiece({ pieceId, ...sizeArgs(size), quantity: Number(refs.qty.value) });
    if (!check.ok) {
      refs.status.textContent = check.reason;
      refs.status.className = "buy-status is-bad";
    } else if (!check.canAddToBag) {
      refs.status.textContent = check.reason;
      refs.status.className = "buy-status is-bad";
    } else {
      const when = check.size === MTM ? `, made for you in about ${check.weeks} weeks` : `, ${check.stock} in stock`;
      refs.status.textContent = `${check.sizeLabel}: ${check.price}${when}.`;
      refs.status.className = "buy-status is-ok";
      refs.mtm.hidden = check.size === MTM;
    }
  }

  refreshCards() {
    for (const id of this.cardRefs.keys()) this.updateCard(id);
  }

  addFromCard(pieceId) {
    const refs = this.cardRefs.get(pieceId);
    const size = refs.size.value;
    const args = size ? { pieceId, ...sizeArgs(size), quantity: Number(refs.qty.value) } : { pieceId };
    const result = this.page.addToBag(args);
    if (!result.ok) {
      refs.status.textContent = result.reason;
      refs.status.className = "buy-status is-bad";
      if (!size) {
        // tie the error to the select, as the checkout form does, so it is heard again there
        refs.size.setAttribute("aria-invalid", "true");
        refs.size.setAttribute("aria-describedby", refs.status.id);
        refs.size.focus();
      } else {
        this.announce(result.reason);
      }
      return;
    }
    refs.status.textContent = result.message;
    refs.status.className = "buy-status is-ok";
    refs.viewBag.hidden = false;
    this.announce(result.message);
  }

  /** A bag link (#bag=...) adds its lines once. Returns true when the hash was a bag link. */
  applyBagLink(hash) {
    const result = this.page.addLinesFromLink(hash);
    if (!result) return false;
    const parts = [];
    const list = (lines) => lines.map((l) => `${l.quantity} × ${l.name}, ${l.sizeLabel}`).join("; ");
    if (result.added.length) parts.push(`Added from your link: ${list(result.added)}.`);
    if (result.already.length) parts.push(`Already in your bag: ${list(result.already)}.`);
    for (const s of result.skipped) parts.push(`Not added (${s.line}): ${s.reason}`);
    // The note is focused once the page has scrolled to it, so a screen reader reads it
    // then; it is not a live region as well, which would read it twice.
    const note = this.$("bag-link-note");
    note.textContent = parts.join(" ");
    note.hidden = parts.length === 0;
    return true;
  }

  // ---------- the standard ----------

  renderStandard() {
    const s = standardSummary();
    this.$("std-version").textContent = s.version;
    this.$("std-bands").replaceChildren(...s.bands.map((b) => el("tr", {},
      el("th", { scope: "row", text: b.id }), el("td", { text: b.uk }),
      el("td", { text: `${b.bustCm[0]}–${b.bustCm[1]}` }), el("td", { text: `${b.waistCm[0]}–${b.waistCm[1]}` }),
      el("td", { text: `${b.hipCm[0]}–${b.hipCm[1]}` }))));
    this.$("std-joins").replaceChildren(...s.joins.map((j) => el("tr", {},
      el("th", { scope: "row", text: j.name.replace(/ join$/, "") }),
      ...BAND_IDS.map((b) => el("td", { text: `${j.circumferenceCm[b]}` })))));
    this.$("std-join-where").replaceChildren(...s.joins.map((j) => el("li", {},
      el("strong", { text: `${j.name}: ` }), `${j.where} Fastening: ${j.fastening}.`)));
    this.$("std-adjusters").replaceChildren(...s.adjusters.map((a) => el("li", {},
      el("strong", { text: `${a.name}. ` }), a.how)));
    this.$("std-mtm").textContent = s.madeToMeasure;
    this.$("mtm-limit").textContent = `${madeToMeasureLimit()} ${oneOffText()}`;
  }

  // ---------- bag and checkout ----------

  renderBag() {
    const bag = this.page.bagSummary();
    const list = this.$("bag-lines");
    // Keep keyboard focus on the same line's button when the list is rebuilt.
    const active = document.activeElement;
    const fk = active && list.contains(active) ? active.dataset.fk : null;
    list.replaceChildren(...bag.lines.map((l) => this.bagLine(l)));
    if (fk) {
      const [lineKey, which] = [fk.slice(0, fk.lastIndexOf("|")), fk.slice(fk.lastIndexOf("|") + 1)];
      const same = list.querySelector(`[data-fk="${CSS.escape(fk)}"]`);
      const other = list.querySelector(`[data-fk="${CSS.escape(`${lineKey}|${which === "plus" ? "minus" : "plus"}`)}"]`);
      const target = same && !same.disabled ? same : other && !other.disabled ? other : null;
      if (target) target.focus();
      else (list.querySelector("button:not([disabled])") || this.$("bag-heading")).focus();
    }
    // A placed order's receipt comes first, not "Your bag is empty".
    this.$("bag-empty").hidden = bag.lineCount > 0 || !this.$("order-done").hidden;
    this.$("bag-total").hidden = bag.lineCount === 0;
    this.$("bag-subtotal").textContent = bag.subtotal;
    this.$("bag-count").textContent = bag.itemCount ? `(${bag.itemCount})` : "";
    this.$("checkout").hidden = bag.lineCount === 0;
    // An earlier demo order's receipt stays only until the visitor shops again.
    if (bag.lineCount > 0) this.$("order-done").hidden = true;
    this.renderBagBar(bag);
    if (this.review && this.review.version !== bag.version) this.cancelReview("Your bag changed, so review the order again.");
  }

  /**
   * The bag part of the phone's bottom bar: the count and total with "Check out", or
   * "Demo order placed" with "View" after an order. With neither, the bar is the Ask
   * button alone.
   *
   * :param bag: bagSummary(), when the caller has it.
   */
  renderBagBar(bag = this.page.bagSummary()) {
    const total = this.$("bag-bar-total");
    const go = this.$("bag-bar-go");
    let status = "";
    let label = "";
    if (bag.lineCount > 0) {
      status = `${bag.itemCount} item${bag.itemCount === 1 ? "" : "s"} · ${bag.subtotal}`;
      label = "Check out";
    } else if (!this.$("order-done").hidden) {
      status = "Demo order placed";
      label = "View";
    }
    total.textContent = status;
    total.hidden = !status;
    go.textContent = label || "Check out";
    go.hidden = !label;
    // js/ux.js draws the same in the bar (and shows only Ask when there is no label).
    globalThis.UX?.bar?.set({ status, mainLabel: label, mainHref: "#bag" });
    // presentation only: the hero's action steps back while the bar offers Check out
    globalThis.document?.body?.classList?.toggle("bag-has-items", bag.lineCount > 0);
  }

  /** "Check out" goes to the bag and starts the form; "View" goes to the receipt. */
  wireBagBar() {
    this.$("bag-bar-go").addEventListener("click", (event) => {
      event.preventDefault();
      const target = !this.$("checkout").hidden ? this.$("c-name")
        : !this.$("order-done").hidden ? this.$("order-done") : this.$("bag-heading");
      if (globalThis.UX) {
        globalThis.UX.reveal(this.$("bag"), { block: "start" });
        globalThis.UX.reveal(target, { focus: true, scroll: false });
      } else {
        target.focus?.();
      }
    });
  }

  bagLine(l) {
    const step = (delta) => () => {
      const quantity = l.quantity + delta;
      const r = this.page.setLineQuantity({ pieceId: l.pieceId, size: l.size, quantity });
      if (!r.ok) this.announce(r.reason);
      else this.announce(quantity > 0 ? `${l.name}, ${l.sizeLabel}: ${quantity} in your bag.` : `${l.name}, ${l.sizeLabel}, taken out of your bag.`);
    };
    const key = `${l.pieceId}:${l.size}`;
    return el("li", { class: "bag-line" },
      el("div", { class: "bag-line-main" },
        el("strong", { text: l.name }),
        el("span", { text: ` ${l.sizeLabel}${l.weeks ? `, about ${l.weeks} weeks` : ""}` })),
      el("div", { class: "bag-line-qty" },
        el("button", { type: "button", class: "btn btn-quiet btn-small", "data-fk": `${key}|minus`, "aria-label": `One fewer ${l.name}`, text: "−", onclick: step(-1) }),
        el("span", { class: "qty", text: `${l.quantity}` }),
        el("button", { type: "button", class: "btn btn-quiet btn-small", "data-fk": `${key}|plus`, "aria-label": `One more ${l.name}`, text: "+", onclick: step(1), disabled: l.quantity >= MAX_QUANTITY }),
        el("span", { class: "bag-line-total", text: l.lineTotal })));
  }

  readCheckout() {
    return {
      name: this.$("c-name").value,
      email: this.$("c-email").value,
      fulfilment: this.$("c-collect").checked ? "collect" : "post",
      address: this.$("c-address").value,
      expectedVersion: this.page.version,
    };
  }

  wireCheckout() {
    const toggleAddress = () => {
      this.$("c-address-row").hidden = this.$("c-collect").checked;
    };
    this.$("c-post").addEventListener("change", toggleAddress);
    this.$("c-collect").addEventListener("change", toggleAddress);
    toggleAddress();
    this.$("checkout").addEventListener("submit", (event) => {
      event.preventDefault();
      this.clearErrors();
      const input = this.readCheckout();
      if (input.fulfilment !== "post") delete input.address;
      const check = this.page.checkOrder(input);
      if (!check.ok) return this.showError(check);
      this.showReview(check);
    });
    this.$("review-back").addEventListener("click", () => {
      this.cancelReview("");
      this.$("c-name").focus();
    });
    this.$("review-place").addEventListener("click", () => {
      const r = this.review;
      if (!r) return;
      // Placing the order changes the bag; that is not the "bag changed" renderBag warns about.
      this.review = null;
      const input = { name: r.name, email: r.email, fulfilment: r.fulfilment, expectedVersion: r.version };
      if (r.address) input.address = r.address;
      // The receipt gets focus below, which reads it out; showPlacedOrder then stays quiet.
      this.receiptFocused = true;
      const placed = this.page.placeDemoOrder(input);
      this.receiptFocused = false;
      if (!placed.ok) {
        this.cancelReview(placed.reason);
        return;
      }
      for (const id of ["c-name", "c-email", "c-address"]) this.$(id).value = "";
      this.$("c-post").checked = true;
      this.$("c-collect").checked = false;
      toggleAddress();
      this.$("order-done").focus?.();
    });
  }

  clearErrors() {
    this.$("checkout-error").textContent = "";
    this.$("checkout-error").hidden = true;
    for (const id of ["c-name", "c-email", "c-address"]) {
      const input = this.$(id);
      input.setCustomValidity?.("");
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    }
  }

  showError(r) {
    this.$("checkout-error").textContent = r.reason;
    this.$("checkout-error").hidden = false;
    const fieldIds = { name: "c-name", email: "c-email", address: "c-address" };
    if (fieldIds[r.field]) {
      const input = this.$(fieldIds[r.field]);
      input.setCustomValidity?.(r.reason);
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", "checkout-error");
      input.focus();
    }
  }

  showReview(r) {
    this.review = r;
    const rows = [
      ...r.lines.map((l) => [`${l.quantity} × ${l.name}`, `${l.sizeLabel}: ${l.lineTotal}`]),
      ["Subtotal", r.subtotal],
      [r.fulfilmentLabel, r.delivery],
      ["Total", r.total],
      ["Name", r.name],
      ["Email", r.email],
    ];
    if (r.address) rows.push(["Address", r.address]);
    if (r.madeToMeasureWeeks) rows.push(["Made to measure", `about ${r.madeToMeasureWeeks} weeks after you send your measurements`]);
    this.$("review-list").replaceChildren(...rows.flatMap(([k, v]) => [el("dt", { text: k }), el("dd", { text: v })]));
    this.$("order-review").hidden = false;
    this.$("review-place").focus();
  }

  cancelReview(message) {
    this.review = null;
    const box = this.$("order-review");
    const hadFocus = box.contains(document.activeElement);
    box.hidden = true;
    if (message) {
      this.$("checkout-error").textContent = message;
      this.$("checkout-error").hidden = false;
    }
    // focus never falls to the page when the review it was in disappears
    if (hadFocus) {
      const form = this.$("checkout");
      if (!form.hidden) form.querySelector("button[type=submit]").focus();
      else this.$("bag-heading").focus();
    }
  }

  showPlacedOrder() {
    const o = this.page.latestOrder;
    if (!o) return;
    this.review = null;
    this.$("order-review").hidden = true;
    this.clearErrors();
    const box = this.$("order-done");
    box.replaceChildren(
      el("h3", { text: `Demo order ${o.orderNumber}` }),
      el("p", { text: `${o.lines.map((l) => `${l.quantity} × ${l.name}, ${l.sizeLabel}`).join("; ")}.` }),
      el("p", { text: `Total ${o.total}. ${o.fulfilmentLabel}.` }),
      el("p", { text: o.madeToMeasure || "" }),
      el("p", { class: "demo-tag", text: o.demo }));
    box.hidden = false;
    this.$("bag-empty").hidden = true;
    this.renderBagBar();
    // An order the assistant placed leaves focus in the chat, so say it once here.
    if (!this.receiptFocused) this.announce(`Demo order ${o.orderNumber} placed. No payment taken.`);
  }
}

/** Static access to the single page object, which site-actions.js and site.js use. */
export class App {
  // In a browser the bag is kept on this site's origin, so it survives a reload and the
  // bag window can add to it. In Node (tests, sync.mjs) there is no store.
  static page = new DesignerShopPage({ store: typeof window !== "undefined" ? BagStore.browser() : null });
  static view = null;
}

if (typeof document !== "undefined" && document.getElementById && typeof document.querySelector === "function"
  && document.querySelector("#piece-grid")) {
  App.view = new DesignerShopView(App.page);
  App.view.init();
  // The bag window, or this shop in another tab, changed the saved bag: show it here too.
  globalThis.addEventListener?.("storage", (event) => {
    if (event.key === null || event.key === BagStore.key()) App.page.reloadBag();
  });
  // A bag link (#bag=...) adds its lines once, then leaves the address bar, so a reload
  // does not add them again. It works when the page loads with it, and when the shop is
  // already open and only the fragment changes (a link followed into this tab).
  const takeBagLink = (onLoad) => {
    if (typeof location === "undefined" || !App.view.applyBagLink(location.hash)) return;
    history.replaceState(null, "", location.pathname + location.search);
    // Scroll once fonts and the assistant have laid out the page above the bag.
    // The note says what the link added; focus it so keyboard and screen-reader users hear it.
    const toBag = () => setTimeout(() => {
      const note = document.getElementById("bag-link-note");
      if (note && !note.hidden) note.focus({ preventScroll: true });
      document.getElementById("bag").scrollIntoView?.();
    }, 150);
    if (!onLoad || document.readyState === "complete") toBag();
    else window.addEventListener("load", toBag, { once: true });
  };
  takeBagLink(true);
  globalThis.addEventListener?.("hashchange", () => takeBagLink(false));
}
