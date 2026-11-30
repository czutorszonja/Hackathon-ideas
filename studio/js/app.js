// SZUGAR Studio page logic. One page object (App.page) owns all state, with a version
// counter. The page's own controls and the assistant (site-actions.js) call the same
// methods, so both follow one set of rules. Operations refuse bad input by returning
// {ok:false, reason, field} without changing anything; they never move focus or reset forms.
//
// Flow: measurements -> fit (band A-F per garment group, or made to measure) -> outfit of
// Puzzleware modules (studio pieces and pieces from the collective) -> drafts, joins,
// fit statuses -> 3D preview, patterns and fabric for both faces.
import { MODULES, KINDS, draftOutfit, patternToSVG, patternToPrintTiles, estimateFabric, layoutToSVG } from "./garments/index.js";
import { BODY_LIMITS, layoutLeftovers, charityIdea } from "./garments/common.js";
import * as S from "./standard.js";
import { outfitFitReport, bodyGirths, changedGirths } from "./garment-mesh.js";
import { mannequinProfile } from "./mannequin.js";
import {
  SITE, COLLECTIVE, STARTER_MEASUREMENTS, FACE_COLOURS, SIDE1_PRINTS, STUDIO_FACES, PRESETS,
  FABRIC_WIDTHS, MOTIONS, BODY_CHANGE_CM,
} from "./config.js";

const REQUIRED_MEASUREMENTS = ["bust", "waist", "hip", "hipDepth", "height"];
const OPTIONAL_MEASUREMENTS = ["upperArm", "thigh", "backLength", "armLength", "bodyRise", "shoulder"];
const MEASUREMENT_KEYS = [...REQUIRED_MEASUREMENTS, ...OPTIONAL_MEASUREMENTS];
const MEASUREMENT_LABELS = {
  bust: "Bust", waist: "Waist", hip: "Hip", hipDepth: "Waist to hip", height: "Height",
  upperArm: "Upper arm", thigh: "Thigh", backLength: "Back length", armLength: "Arm length",
  bodyRise: "Body rise", shoulder: "Shoulder",
};
const BAND_IDS = S.FIT_BANDS.map((b) => b.id);
const MAX_MODULES = 8;
const DEFAULT_FABRIC_WIDTH = 150;
const SNAPSHOT_VERSION = 1;
const TOILE_ADVICE = "Always make a toile (a test version in cheap cloth) before cutting good fabric.";
// Which girths each garment touches: the band of a group comes from these (standard.bandFor).
const GROUPS = {
  top: { label: "Bodice and sleeves", kinds: ["bodice", "sleeve"], girths: ["bust", "waist"] },
  bottom: { label: "Skirts and shorts", kinds: ["skirt-base", "skirt-length", "shorts-base", "trouser-leg"], girths: ["waist", "hip"] },
};
const GROUP_OF = Object.fromEntries(Object.entries(GROUPS).flatMap(([g, v]) => v.kinds.map((k) => [k, g])));
const BASE_OF = { "skirt-length": "skirt-base", "trouser-leg": "shorts-base", sleeve: "bodice" };
const SLOT_OF = { bodice: "top", "skirt-base": "lower", "shorts-base": "lower", "skirt-length": "skirt-length", "trouser-leg": "trouser-leg", sleeve: "sleeve" };

const round1 = (n) => Math.round(n * 10) / 10;
const fmt = (n) => `${round1(n)} cm`;
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const refuse = (field, reason) => ({ ok: false, reason, field });
const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function reduceMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Readable option value: "a-line" -> "A-line", "v" -> "V-neck". */
export function optionLabel(v) {
  return { "a-line": "A-line", v: "V-neck", high: "high neck", square: "square neck", boat: "boat neck" }[v] || String(v);
}

/** "length: midi, shape: a-line" -> "midi, A-line" */
export function optionsText(kind, options) {
  const spec = MODULES[kind];
  if (!spec) return "";
  return Object.keys(spec.options).map((k) => optionLabel(options[k])).join(", ");
}

/** Plain-English name of a module, such as "Sleeves (elbow, puff)". */
export function moduleName(kind, options) {
  const spec = MODULES[kind];
  const text = optionsText(kind, options || {});
  return text ? `${spec.label} (${text})` : spec.label;
}

/** A face choice {print, colour} -> what the preview and the page show {name, print, colors}. */
export function faceSpec(choice, side) {
  const colour = FACE_COLOURS.find((c) => c.id === (choice && choice.colour)) || FACE_COLOURS[0];
  const print = side === "side2" ? "plain" : ((choice && choice.print) || "plain");
  if (print === "plain") return { name: colour.name, print: "plain", colors: [colour.hex] };
  const motifs = [...colour.motifs];
  if (print === "gingham" && !colour.light) motifs[0] = "#F3E9D4";
  return { name: `${cap(print)} on ${colour.name.toLowerCase()}`, print, colors: [colour.hex, ...motifs] };
}

/** Check a face choice {side1:{print?, colour?}, side2:{colour?}} against the studio's cloth. */
function checkFaceChoice(faces, current) {
  if (!isPlainObject(faces)) return refuse("faces", "Faces must name side1 and/or side2.");
  // nothing to change is not a choice: it must never quietly give a piece its own copy of the cloth
  if (!Object.values(faces).some((f) => isPlainObject(f) ? Object.keys(f).length : f !== undefined)) {
    return refuse("faces", "Say what to change: a side 1 print or colour, or a side 2 colour. Or reset the cloth.");
  }
  const next = { side1: { ...current.side1 }, side2: { ...current.side2 } };
  for (const key of Object.keys(faces)) {
    if (key !== "side1" && key !== "side2") return refuse(`faces.${key}`, `"${key}" is not a face. Use side1 (print) or side2 (plain).`);
    const f = faces[key];
    if (!isPlainObject(f)) return refuse(`faces.${key}`, `${key} must be an object with a colour${key === "side1" ? " and a print" : ""}.`);
    for (const k of Object.keys(f)) {
      if (k === "colour") {
        if (!FACE_COLOURS.some((c) => c.id === f.colour)) return refuse(`faces.${key}.colour`, `Colour must be one of: ${FACE_COLOURS.map((c) => c.id).join(", ")}.`);
        next[key].colour = f.colour;
      } else if (k === "print" && key === "side1") {
        if (!SIDE1_PRINTS.includes(f.print)) return refuse("faces.side1.print", `Side 1 print must be one of: ${SIDE1_PRINTS.join(", ")}.`);
        next.side1.print = f.print;
      } else if (k === "print") {
        if (f.print !== "plain") return refuse("faces.side2.print", "Side 2 is always a plain: give it a colour only.");
      } else {
        return refuse(`faces.${key}.${k}`, `"${k}" is not something a face has. Give a colour${key === "side1" ? " and a print" : ""}.`);
      }
    }
  }
  return { ok: true, faces: next };
}

/** A whole number, zero or more (stock, weeks). */
const isCount = (v) => Number.isInteger(v) && v >= 0 && v <= 100000;
/** A price in whole pounds: more than zero, as the designer shops require. */
const isPrice = (v) => isCount(v) && v > 0;
/** "#abc" -> "#aabbcc"; anything but a 3- or 6-digit hex colour -> null. */
function hexColour(c) {
  if (typeof c !== "string") return null;
  const m3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(c);
  if (m3) return `#${m3[1]}${m3[1]}${m3[2]}${m3[2]}${m3[3]}${m3[3]}`;
  return /^#[0-9a-f]{6}$/i.test(c) ? c : null;
}

/** Normalise one designer catalogue (catalogue.json, or the bridge's search_pieces result). */
export function normaliseCatalogue(designer, data) {
  if (!isPlainObject(data) || !Array.isArray(data.pieces)) return refuse("catalogue", "The catalogue is not in the expected form.");
  const pieces = [];
  for (const p of data.pieces.slice(0, 60)) {
    if (!isPlainObject(p) || typeof p.id !== "string" || !Object.hasOwn(MODULES, p.kind)) continue;
    const spec = MODULES[p.kind];
    const options = {};
    let valid = true;
    for (const [k, allowed] of Object.entries(spec.options)) {
      const v = p.options ? p.options[k] : undefined;
      if (!allowed.includes(v)) valid = false;
      options[k] = v;
    }
    if (!valid || !p.faces || !p.faces.side1 || !p.faces.side2) continue;
    const bands = {};
    const list = Array.isArray(p.bands) ? p.bands : Object.entries(p.bands || {}).map(([band, b]) => ({ band, ...b }));
    for (const b of list) {
      // as the designer shops enforce: whole pounds and whole pieces, never negative
      if (b && BAND_IDS.includes(b.band) && isCount(b.stock) && isPrice(b.priceGBP)) bands[b.band] = { stock: b.stock, priceGBP: b.priceGBP };
    }
    const face = (f, side) => ({
      name: String(f.name || (side === "side1" ? "Print" : "Plain")).slice(0, 60),
      print: ["poppy", "stripe", "gingham", "linen", "indigo", "plain"].includes(f.print) ? f.print : "plain",
      colors: (Array.isArray(f.colors) ? f.colors : []).map(hexColour).filter(Boolean).slice(0, 6),
    });
    const mtm = p.madeToMeasure || {};
    pieces.push({
      id: p.id.slice(0, 80),
      name: String(p.name || p.id).slice(0, 80),
      kind: p.kind,
      options,
      faces: { side1: face(p.faces.side1, "side1"), side2: face(p.faces.side2, "side2") },
      bands,
      madeToMeasure: isPrice(mtm.priceGBP) ? { priceGBP: mtm.priceGBP, weeks: isCount(mtm.weeks) ? mtm.weeks : null } : null,
      description: String(p.description || "").slice(0, 400),
    });
  }
  return { ok: true, designer: { id: designer.id, name: designer.name, url: designer.url }, pieces };
}

/**
 * The bands for a body: one per garment group (standard.bandFor with the girths that group
 * touches), and the fit each module is drafted at. fit = {mode:'band', band: null (suggested)
 * or 'A'..'F'} | {mode:'measure'}.
 */
export function resolveBands(m, fit) {
  const groups = {};
  for (const [id, g] of Object.entries(GROUPS)) {
    const body = {};
    for (const k of g.girths) body[k] = m[k];
    const suggested = S.bandFor(body);
    // beyond band F no band fits; whether made to measure can be drafted is up to each piece
    // (a piece that can't is set aside and says why), so the note never promises it
    const largestBand = S.FIT_BANDS[S.FIT_BANDS.length - 1];
    const over = g.girths.filter((k) => isNum(m[k]) && m[k] > largestBand[k][1]);
    const beyond = over.length ? `Your ${over.join(" and ")} ${over.length > 1 ? "are" : "is"} larger than band ${largestBand.id}, the largest band.` : suggested.reason;
    const out = {
      label: g.label,
      girths: g.girths,
      suggestedBand: suggested.ok ? suggested.band : null,
      suggestionNote: suggested.ok ? suggested.note : beyond,
    };
    if (fit.mode === "measure") {
      const girths = S.madeToMeasureGirths(body);
      out.mode = "measure";
      out.draftedAtCm = Object.fromEntries(Object.entries(girths).map(([k, v]) => [k, round1(v)]));
      out.roomEachWayCm = S.ADJUST_RANGE_CM / 2;
    } else {
      const bandId = fit.band || (suggested.ok ? suggested.band : null);
      if (!bandId) {
        out.mode = "measure";
        out.draftedAtCm = Object.fromEntries(Object.entries(S.madeToMeasureGirths(body)).map(([k, v]) => [k, round1(v)]));
        out.roomEachWayCm = S.ADJUST_RANGE_CM / 2;
        out.note = `${beyond} So these pieces are drafted made to measure.`;
      } else {
        const band = S.FIT_BANDS.find((b) => b.id === bandId);
        const bf = S.bandFit(band, body);
        out.mode = "band";
        out.band = band.id;
        out.uk = band.uk;
        out.draftedAtCm = Object.fromEntries(g.girths.map((k) => [k, band[k][1]]));
        out.takeInCm = bf.takeInCm;
        out.roomToGrowCm = bf.roomToGrowCm;
        out.roomToShrinkCm = bf.roomToShrinkCm;
        const tight = g.girths.filter((k) => bf.takeInCm[k] < 0);
        const loose = g.girths.filter((k) => bf.takeInCm[k] > S.ADJUST_RANGE_CM);
        const largest = BAND_IDS[BAND_IDS.length - 1];
        if (tight.length) {
          const better = out.suggestedBand && out.suggestedBand !== band.id ? `Band ${out.suggestedBand} or made to measure fits.` : "Made to measure fits.";
          out.note = `Band ${band.id} is smaller than your ${tight.join(" and ")}: it will be tight. ${band.id === largest ? `No band is larger than ${largest}.` : better}`;
        } else if (loose.length) {
          const smaller = BAND_IDS.indexOf(band.id) > 0 && out.suggestedBand && out.suggestedBand !== band.id;
          out.note = `Band ${band.id} stays loose on your ${loose.join(" and ")} even fully taken in. ${band.id === BAND_IDS[0] ? `Band ${band.id} is the smallest band, so made to measure fits better.` : smaller ? `Band ${out.suggestedBand} or made to measure fits better.` : "Made to measure fits better."}`;
        }
        else if (!fit.band && suggested.note) out.note = suggested.note;
      }
    }
    groups[id] = out;
  }
  const moduleFit = (kind) => {
    const g = groups[GROUP_OF[kind]];
    return g.mode === "band" ? { mode: "band", band: g.band } : { mode: "measure" };
  };
  return { groups, moduleFit };
}

/**
 * Which modules the 3D body wears: one base per slot (the most recently added winning) and
 * one extension per join, zipped onto its own base. An extension whose base is not worn
 * (a skirt length while shorts are worn, or with no base at all) is listed, never drawn
 * hanging in the air.
 */
export function wornModules(modules) {
  const lastOf = (pred) => modules.findLastIndex(pred);
  const worn = new Set([lastOf((m) => SLOT_OF[m.kind] === "lower"), lastOf((m) => m.kind === "bodice")].filter((i) => i >= 0));
  for (const ext of ["skirt-length", "trouser-leg", "sleeve"]) {
    const base = BASE_OF[ext];
    if (![...worn].some((i) => modules[i].kind === base)) continue;
    const i = lastOf((m) => m.kind === ext);
    if (i >= 0) worn.add(i);
  }
  return [...worn].sort((a, b) => a - b);
}

/** Why module i is not on the 3D body: "needs-base" (its base is not in the outfit) or "kept" (to swap in). */
function notWornWhy(modules, i) {
  const base = BASE_OF[modules[i].kind];
  return base && !modules.some((m) => m.kind === base) ? "needs-base" : "kept";
}

// The offcuts of a lay, kept across changes: the page asks again on every change, and the
// same pieces in the same lay leave the same offcuts (estimateFabric keeps its lays the same way).
const LEFTOVERS = new Map();
const leftoverStats = { hits: 0, misses: 0 };
function fingerprint(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return `${text.length}:${(h >>> 0).toString(36)}`;
}
function leftoversFor(drafts, est) {
  const key = fingerprint(JSON.stringify([est.foldedWidthCm, est.lengthCm, est.layout,
    drafts.map((d) => [d.kind, d.pieces.map((p) => [p.id, p.copies, p.onFold, p.cutLine])])]));
  if (LEFTOVERS.has(key)) { leftoverStats.hits += 1; return clone(LEFTOVERS.get(key)); }
  leftoverStats.misses += 1;
  const lo = layoutLeftovers({ drafts }, est);
  LEFTOVERS.set(key, clone(lo));
  if (LEFTOVERS.size > 32) LEFTOVERS.delete(LEFTOVERS.keys().next().value);
  return lo;
}

/**
 * Fabric for the pieces the visitor makes, per face: pieces that share a cloth are laid out
 * together. Returns {ok, faces:[{side, name, print, colors, metres, lengthCm, pieces}], ...}.
 */
function fabricFor(drafts, faceOf, makeIdx, widthCm, directional) {
  if (!makeIdx.length) {
    return { ok: true, none: true, widthCm, directional, faces: [], side1Metres: 0, side2Metres: 0, totalMetres: 0, layouts: [], leftovers: null,
      notes: ["Every piece in this outfit comes from a designer in the collective, made in their own cloth, so there is no fabric to buy."] };
  }
  const groups = [];
  for (const side of ["side1", "side2"]) {
    const bySpec = new Map();
    for (const i of makeIdx) {
      const f = faceOf(i)[side];
      const key = JSON.stringify(f);
      if (!bySpec.has(key)) bySpec.set(key, { side, face: f, idx: [] });
      bySpec.get(key).idx.push(i);
    }
    groups.push(...bySpec.values());
  }
  const cache = new Map();
  const faces = [];
  const layouts = [];
  const leftovers = [];
  for (const g of groups) {
    const dir = g.side === "side1" && directional;
    const key = `${g.idx.join(",")}|${dir}`;
    let est = cache.get(key);
    let lo;
    if (!est) {
      est = estimateFabric({ drafts: g.idx.map((i) => drafts[i]) }, { fabricWidthCm: widthCm, directional: dir });
      if (!est.ok) return est;
      lo = leftoversFor(g.idx.map((i) => drafts[i]), est);
      cache.set(key, est);
      cache.set(`${key}|leftovers`, lo);
      layouts.push({ key, idx: g.idx, est, sides: [] });
    } else {
      lo = cache.get(`${key}|leftovers`);
    }
    // every face group is cut from its own cloth, so each one leaves its own offcuts,
    // even when two faces share a layout
    if (lo) leftovers.push(lo);
    const layout = layouts.find((l) => l.key === key);
    layout.sides.push(g.side);
    faces.push({
      side: g.side,
      name: g.face.name,
      print: g.face.print,
      colors: g.face.colors,
      metres: est.recommendedMetres,
      lengthCm: Math.round(est.lengthCm),
      pieces: g.idx.map((i) => drafts[i].label),
      layout: layouts.indexOf(layout),
    });
  }
  const sum = (side) => round1(faces.filter((f) => f.side === side).reduce((s, f) => s + f.metres, 0));
  const idea = charityIdea(...leftovers);
  const best = leftovers.map((l) => l.largestRectCm).sort((a, b) => b[0] * b[1] - a[0] * a[1])[0] || [0, 0];
  const s1 = sum("side1"), s2 = sum("side2");
  const notes = [
    `Every piece you make is cut twice: once in the side 1 cloth and once in the side 2 plain, then the two layers are sewn together with the seams inside.`,
  ];
  if (directional) notes.push("Side 1 is a one-way print, so its pieces all point the same way; the plain side may be turned to save cloth.");
  return {
    ok: true, none: false, widthCm, directional, faces,
    side1Metres: s1, side2Metres: s2, totalMetres: round1(s1 + s2),
    layouts,
    leftovers: {
      areaCm2: leftovers.reduce((s, l) => s + l.areaCm2, 0),
      largestRectCm: best,
      charityItem: idea.id,
      charityIdea: idea.text,
    },
    notes,
  };
}

/** Hardware for a DIY kit, read from the drafts the visitor makes (zips, buttons, eyelets). */
function kitFor(drafts, makeIdx) {
  const items = [];
  for (const i of makeIdx) {
    const d = drafts[i];
    for (const j of d.joins || []) {
      if (j.side !== "provides") continue;
      const count = j.count || 1;
      items.push({ item: `${count > 1 ? `${count} × ` : ""}reversible separating zip, ${Math.round(j.zipLengthCm)} cm, custom cut`, why: `${d.label}: the ${S.JOINS[j.join].name.toLowerCase()}${count > 1 ? ` (one at each ${j.join === "sleeve" ? "arm" : "leg"})` : ""}; the other half goes on the piece that zips on` });
    }
    for (const j of d.joins || []) {
      if (j.side !== "attaches") continue;
      const providerMade = makeIdx.some((k) => k !== i && (drafts[k].joins || []).some((q) => q.side === "provides" && q.join === j.join));
      const count = j.count || 1;
      if (!providerMade) items.push({ item: `${count > 1 ? `${count} × ` : ""}reversible separating zip, ${Math.round(j.zipLengthCm)} cm (one half of each used)`, why: `${d.label}: zips onto a base from the collective${count > 1 ? ", one zip for each of the pair" : ""}` });
    }
    for (const a of d.adjusters || []) {
      if (a.id === "waist-tabs") items.push({ item: "2 buttons, about 18 mm", why: `${d.label}: one link button each side for the waist tabs (the tabs are in the pattern)` });
      if (a.id === "side-lacing") {
        const per = d.summary.eyeletsPerSide || a.positions * 2;
        items.push({ item: `${per * 2} eyelets and 2 laces`, why: `${d.label}: side lacing, ${per} eyelets each side, ${a.spacingCm} cm apart` });
      }
    }
    if (d.kind === "bodice" && isNum(d.summary.cfZipCm)) items.push({ item: `reversible separating zip, ${Math.round(d.summary.cfZipCm)} cm`, why: `${d.label}: centre front opening` });
  }
  if (makeIdx.length) {
    // interfacing only for what is being made: waistbands (tabs) and eyelet strips (lacing)
    const made = makeIdx.flatMap((i) => (drafts[i].adjusters || []).map((a) => a.id));
    const firm = [made.includes("waist-tabs") && "the waistband", made.includes("side-lacing") && "the eyelet strips"].filter(Boolean);
    items.push(firm.length
      ? { item: "Thread and interfacing", why: `thread to sew both layers; interfacing for ${firm.join(" and ")}` }
      : { item: "Thread", why: "to sew both layers (nothing in these pieces needs interfacing)" });
  }
  return items;
}

/** "Skirt base and Skirt length (midi) are back in your outfit: they can be drafted in band F." */
function putBackNote(names, what, tight = false) {
  const many = names.length > 1;
  return `${many ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} are` : `${names[0]} is`} back in your outfit: ${many ? "they" : "it"} can be drafted ${what}${tight ? `, but ${many ? "they" : "it"} will be tight` : ""}.`;
}

/** The measured figures a scan marks "check" or "poor", in the studio's order. */
function scanFiguresToCheck(scan) {
  const fc = scan.figureConfidence || {};
  return MEASUREMENT_KEYS.filter((k) => scan.measured && isNum(scan.measured[k]) && (fc[k] === "check" || fc[k] === "poor"));
}

/** "a, b and c". */
function listAnd(xs) { return xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || ""; }

/**
 * The note for pieces a change took out of the outfit: one sentence per reason, naming every
 * piece it took out (the first sentence of each reason; the result keeps them in full).
 * lead opens it; by says what can bring them back.
 */
function setAsideNote(setAside, lead, by) {
  const byReason = new Map();
  for (const x of setAside) {
    const why = shortReason(x.reason);
    byReason.set(why, [...(byReason.get(why) || []), x.name]);
  }
  const many = setAside.length > 1;
  const out = [...byReason].map(([why, names]) => `${listAnd(names)} ${names.length > 1 ? "were" : "was"} taken out of your outfit: ${why}`).join(" ");
  // a piece beyond the standard would need a one-off: say plainly that the studio can't make one
  const oneOff = setAside.some((x) => /one-off/.test(x.reason)) ? " The studio can't draft a one-off piece yet." : "";
  return `${lead} ${out} ${many ? "They go back in by themselves" : "It goes back in by itself"} once ${by} let ${many ? "them" : "it"} be drafted.${oneOff}`;
}

/**
 * Copy that offers made to measure for a piece that made to measure can't draft (band F, the
 * largest band, on a body beyond it, when the piece is beyond the standard's joins too) says
 * so instead, so the page never sends the visitor to a fit that will be refused.
 */
function withoutMadeToMeasure(text) {
  return String(text)
    .replace(/,? so made to measure (?:will fit|fits) better\./g, ", and made to measure can't be drafted for you yet.")
    .replace(/ — made to measure fits\./g, "; no band is larger, and made to measure can't be drafted for you yet.")
    .replace(/ Made to measure would fit\./g, " No band is larger, and made to measure can't be drafted for you yet.");
}
const OFFERS_MEASURE = /made to measure (?:will fit|fits|would fit)/i;
/** A fit report with withoutMadeToMeasure applied to the pieces at the given indexes. */
function withoutMeasureFor(report, idx) {
  if (!idx || !idx.length) return report;
  return report.map((r, i) => (r && idx.includes(i) ? { ...r, message: withoutMadeToMeasure(r.message) } : r));
}

/** "Bodice: Your upper arm…" reads "Bodice: your upper arm…" (a piece's name, then its reason). */
function tidyReason(reason) {
  return String(reason).replace(/^([A-Z][^.:]{0,40}:\s+)([A-Z])(?=[a-z])/, (_, head, c) => head + c.toLowerCase());
}

/** The short form of a reason for a note: its first sentence, without "the largest … so far". */
function shortReason(reason) {
  const first = String(reason).replace(/^[A-Z][^.:]{0,40}:\s+/, "").match(/^.*?\.(?=\s+[A-Z]|$)/);
  return (first ? first[0] : String(reason)).replace(/, the largest [^.]*? so far\.$/, ".");
}

/** True when a band group the given kinds use is drafted smaller than the body (taken-in room below 0). */
function tightFor(groups, kinds) {
  return [...new Set(kinds.map((k) => GROUP_OF[k]))].some((g) => groups[g] && groups[g].mode === "band" && Object.values(groups[g].takeInCm || {}).some((v) => v < 0));
}

/** The studio: measurements -> fit -> outfit -> drafts, 3D, patterns and fabric. */
export class StudioPage {
  constructor() {
    this.version = 0;
    this.measurements = { ...STARTER_MEASUREMENTS };
    this.measurementSource = "starter";
    this.fit = { mode: "band", band: null };
    this.modules = PRESETS[0].modules.map((m) => ({ kind: m.kind, options: { ...MODULES[m.kind].defaults, ...m.options }, source: null, faces: null }));
    this.faces = clone(STUDIO_FACES);
    this.fabric = { widthCm: DEFAULT_FABRIC_WIDTH, directional: false };
    this.preview = { motion: reduceMotion() ? "still" : "sway", face: "side1", bodyChangeCm: 0, autoRotate: false };
    this.scan = { status: "none", confidence: null, notes: [], warnings: [], measured: null };
    this.scanMesh = null; // the latest measured scan, held for the visitor to review
    this.scanBody = null; // the scan the visitor chose to use: {id, mesh, waistY, hipY, measured}
    this.scanBodyCount = 0;
    this.useScanBody = false;
    this.collective = Object.fromEntries(COLLECTIVE.map((d) => [d.id, { status: "idle", via: null, reason: null, pieces: [] }]));
    // pieces a measurement change took out of the outfit (they could not be drafted for that
    // body): each is tried again, and put back, when the measurements change again
    this.setAside = [];
    this.derived = null;
    this.previewController = null;
    this.listeners = new Set();
    const first = this.compute({});
    if (first.ok) this.derived = first.derived;
  }

  // ---------- computing ----------

  /** Faces of module i as {side1, side2} specs: a designer's own cloth, or the studio's. */
  facesOf(modules, faces, i) {
    const m = modules[i];
    if (m.source) return clone(m.source.faces);
    const choice = m.faces || faces;
    return { side1: faceSpec(choice.side1, "side1"), side2: faceSpec(choice.side2, "side2") };
  }

  /**
   * Draft everything for a candidate state. Changes nothing. Returns {ok:true, derived} or
   * a refusal with the field to fix.
   */
  compute(change) {
    const measurements = change.measurements || this.measurements;
    const fit = change.fit || this.fit;
    const modules = change.modules || this.modules;
    const faces = change.faces || this.faces;
    const fabric = change.fabric || this.fabric;
    const bodyChangeCm = change.bodyChangeCm ?? this.preview.bodyChangeCm;
    const { groups, moduleFit } = resolveBands(measurements, fit);
    const derived = { groups, outfit: null, drafts: [], fitReport: [], fabric: null, kit: [], worn: [] };
    if (modules.length) {
      const outfit = draftOutfit(modules.map((m) => ({ kind: m.kind, options: m.options, fit: moduleFit(m.kind) })),
        // fabric: false: the page works out each face's cloth itself (fabricFor), for the pieces
        // the visitor makes, so draftOutfit's own whole-outfit lay is not worked out as well
        { measurements, fit: moduleFit(modules[0].kind), fabricWidthCm: fabric.widthCm, fabric: false });
      if (!outfit.ok) {
        const field = outfit.field && REQUIRED_MEASUREMENTS.concat(OPTIONAL_MEASUREMENTS).includes(outfit.field) ? outfit.field : outfit.field || "modules";
        return { ok: false, reason: tidyReason(outfit.reason), field, module: outfit.module };
      }
      derived.outfit = outfit;
      derived.drafts = outfit.drafts;
      derived.worn = wornModules(modules);
      const makeIdx = modules.map((m, i) => (m.source ? -1 : i)).filter((i) => i >= 0);
      const faceOf = (i) => this.facesOf(modules, faces, i);
      // Cloth too narrow for a piece is a problem with the cloth, not with the body or the
      // outfit: it is reported in the fabric state (setFabric refuses such a width outright).
      const fab = fabricFor(outfit.drafts, faceOf, makeIdx, fabric.widthCm, fabric.directional);
      derived.fabric = fab.ok ? fab : {
        ok: false, problem: fab.reason, field: fab.field || "fabricWidthCm", none: false, widthCm: fabric.widthCm, directional: fabric.directional,
        faces: [], side1Metres: null, side2Metres: null, totalMetres: null, layouts: [], leftovers: null, notes: [],
      };
      derived.kit = kitFor(outfit.drafts, makeIdx);
      derived.makeIdx = makeIdx;
      derived.fitReport = this.fitReportFor(outfit.drafts, measurements, bodyChangeCm);
      derived.noMeasure = this.noMadeToMeasure(modules, outfit.drafts, derived.fitReport, groups, measurements);
      derived.fitReport = withoutMeasureFor(derived.fitReport, derived.noMeasure);
    }
    return { ok: true, derived };
  }

  /**
   * Indexes of pieces drafted in the largest band whose copy offers made to measure, when
   * made to measure can't draft them for this body either (such as a hip beyond band F).
   */
  noMadeToMeasure(modules, drafts, report, groups, measurements) {
    const largest = BAND_IDS[BAND_IDS.length - 1];
    return modules.map((m, i) => i).filter((i) => {
      const g = groups[GROUP_OF[modules[i].kind]];
      if (!g || g.mode !== "band" || g.band !== largest) return false;
      const said = [report[i] ? report[i].message : "", ...((drafts[i] && drafts[i].warnings) || [])].join(" ");
      if (!OFFERS_MEASURE.test(said)) return false;
      const alt = draftOutfit([{ kind: modules[i].kind, options: modules[i].options, fit: { mode: "measure" } }], { measurements, fit: { mode: "measure" }, fabric: false });
      return !alt.ok;
    });
  }

  /** Plain-English fit per module, on the same body the 3D preview shows (the mannequin
   *  made from these measurements, changed by deltaCm), so page, agent and 3D agree. */
  fitReportFor(drafts, measurements, deltaCm) {
    const full = S.completeMeasurements(measurements).measurements;
    const base = { ...full, heightCm: full.height };
    let prof = mannequinProfile(base);
    if (deltaCm) {
      const g = changedGirths(prof.params, deltaCm);
      prof = mannequinProfile({ ...base, bust: g.bust, waist: g.waist, hip: g.hip, upperArm: g.upperArm, thigh: g.thigh });
    }
    return outfitFitReport(drafts, bodyGirths(prof, deltaCm), { profile: prof });
  }

  /** Commit a computed change. */
  commit(change, derived) {
    for (const [k, v] of Object.entries(change)) {
      if (k === "bodyChangeCm") continue;
      this[k] = v;
    }
    this.derived = derived;
    this.version += 1;
    this.emit();
    return { ok: true, ...this.getState() };
  }

  try(change) {
    const r = this.compute(change);
    if (!r.ok) return r;
    return this.commit(change, r.derived);
  }

  // ---------- reading ----------

  /** Plain-JSON copy of everything the page shows, for the assistant and the view. */
  getState() {
    const d = this.derived || { groups: {}, drafts: [], fitReport: [], fabric: null, kit: [], worn: [] };
    const outfit = d.outfit;
    // the bands of the groups the outfit uses (an empty outfit: every group, as the fit card shows)
    const usedGroups = new Set(this.modules.map((m) => GROUP_OF[m.kind]));
    const bandIds = [...new Set(Object.entries(d.groups).filter(([g]) => usedGroups.has(g) || !usedGroups.size).map(([, g]) => g.band || "made to measure"))];
    return clone({
      version: this.version,
      measurements: this.measurements,
      measurementSource: this.measurementSource,
      fit: {
        mode: this.fit.mode,
        chosenBand: this.fit.band,
        followsMeasurements: this.fit.mode === "band" && !this.fit.band,
        band: this.fit.mode === "measure" ? "made to measure" : bandIds.length === 1 ? bandIds[0] : bandIds.join(" and "),
        groups: this.groupsState(d.groups),
        adjustRangeCm: S.ADJUST_RANGE_CM,
      },
      outfit: {
        modules: this.modules.map((m, i) => this.moduleState(m, i)),
        joinChecks: outfit ? outfit.joinChecks.map((j) => ({ join: j.join, pieces: [j.a, j.b], ok: j.ok, says: j.reason })) : [],
        missing: outfit ? outfit.missing : [],
        notes: outfit ? outfit.notes : [],
        shownIn3D: d.worn,
        notShownIn3D: this.modules.map((m, i) => i).filter((i) => !d.worn.includes(i)),
        setAside: this.setAside.map((x) => ({ name: x.name, kind: x.module.kind, reason: x.reason })),
        empty: !this.modules.length,
      },
      faces: { studioCloth: { side1: faceSpec(this.faces.side1, "side1").name, side2: faceSpec(this.faces.side2, "side2").name, choice: this.faces } },
      fabric: this.fabricState(d.fabric),
      diyKit: d.kit,
      preview: { ...this.preview, bodySource: this.useScanBody && this.scanBody ? "your scan" : "mannequin from your measurements" },
      scan: {
        status: this.scan.status,
        confidence: this.scan.confidence,
        notes: this.scan.notes,
        measured: this.scan.measured,
        // figures the scan marks to check even when the main figures look good (such as the thigh)
        figuresToCheck: this.scan.status === "measured" ? scanFiguresToCheck(this.scan) : [],
        ...(this.scan.lastFailed ? { lastScanFailed: this.scan.lastFailed } : {}),
        previewUsesScan: this.useScanBody && !!this.scanBody,
      },
      collective: this.collectiveState(),
      options: {
        modules: Object.fromEntries(KINDS.map((k) => [k, { label: MODULES[k].label, role: MODULES[k].role, options: MODULES[k].options }])),
        bands: S.FIT_BANDS.map((b) => ({ band: b.id, uk: b.uk, bust: b.bust, waist: b.waist, hip: b.hip })),
        faceColours: FACE_COLOURS.map((c) => c.id),
        side1Prints: SIDE1_PRINTS,
        fabricWidthsCm: FABRIC_WIDTHS,
        motions: MOTIONS,
        bodyChangeCm: BODY_CHANGE_CM,
        presets: PRESETS.map((p) => ({ id: p.id, label: p.label })),
      },
      pageFacts: this.pageFacts(),
    });
  }

  /**
   * The fit of each garment group. A group whose pieces were all set aside drafts nothing,
   * so its note says so rather than how its pieces are drafted (draftsNothing: true).
   */
  groupsState(groups) {
    const out = clone(groups);
    for (const [id, g] of Object.entries(out)) {
      const aside = this.setAside.filter((x) => GROUP_OF[x.module.kind] === id).map((x) => x.name);
      if (!aside.length || this.modules.some((m) => GROUP_OF[m.kind] === id)) continue;
      g.draftsNothing = true;
      // a body beyond band F: say why no band fits, not "so these pieces are drafted made to measure"
      const why = g.mode === "measure" && this.fit.mode === "band" ? g.suggestionNote : g.note;
      g.note = `${why ? `${why} ` : ""}${listAnd(aside)} can't be drafted for you yet, so ${aside.length > 1 ? "they are" : "it is"} set aside.`;
    }
    return out;
  }

  moduleState(m, i) {
    const d = this.derived && this.derived.drafts[i];
    const fit = this.derived && this.derived.fitReport[i];
    const faces = this.facesOf(this.modules, this.faces, i);
    return {
      index: i,
      kind: m.kind,
      name: moduleName(m.kind, m.options),
      options: m.options,
      madeBy: m.source ? { designer: m.source.designer, designerName: m.source.designerName, pieceId: m.source.pieceId, pieceName: m.source.pieceName, url: m.source.url, offer: this.offerFor(m, d) } : "you, from the studio pattern",
      faces: { side1: faces.side1.name, side2: faces.side2.name, ownCloth: !!m.faces },
      band: d ? d.band : null,
      fitMode: d ? d.fitMode : null,
      finished: d ? d.summary : null,
      joins: d ? d.joins.map((j) => ({ join: j.join, side: j.side, circumferenceCm: j.circumferenceCm, zipLengthCm: j.zipLengthCm })) : [],
      adjusters: d ? d.adjusters.map((a) => ({ id: a.id, takesInCm: a.takesInCm, how: S.ADJUSTERS[a.id] ? S.ADJUSTERS[a.id].how : "" })) : [],
      fitNow: fit ? { status: fit.status, says: fit.message } : null,
      warnings: d ? (this.derived.noMeasure || []).includes(i) ? d.warnings.map(withoutMadeToMeasure) : d.warnings : [],
      shownIn3D: this.derived ? this.derived.worn.includes(i) : false,
      notShownBecause: this.derived && !this.derived.worn.includes(i) ? notWornWhy(this.modules, i) : null,
    };
  }

  /**
   * What the designer offers this collective piece as, in the fit the page drafts it at:
   * {band, stock, priceGBP, inStock, says} for a band, or {madeToMeasure, priceGBP, weeks, says}.
   * From the catalogue as it was when the piece was added (the designer's shop has the
   * final word on stock and price).
   */
  offerFor(m, d) {
    const src = m.source;
    const short = src.designerName.replace(/^SZUGAR × /, "");
    const mtm = src.madeToMeasure;
    const mtmText = mtm ? `made to measure at ${short} for £${mtm.priceGBP}${mtm.weeks ? `, about ${mtm.weeks} weeks` : ""}` : null;
    if (!d) return null;
    if (d.fitMode === "measure") {
      return mtm ? { madeToMeasure: true, priceGBP: mtm.priceGBP, weeks: mtm.weeks, says: `Made to measure for you: ${mtmText}.` }
        : { madeToMeasure: true, priceGBP: null, weeks: null, says: `${short} does not list a made-to-measure price for this piece; ask at its shop.` };
    }
    const b = src.bands && src.bands[d.band];
    if (b && b.stock > 0) return { band: d.band, stock: b.stock, priceGBP: b.priceGBP, inStock: true, says: `Band ${d.band} at ${short}: £${b.priceGBP}, ${b.stock} in stock.` };
    const none = b ? `${short} has none in band ${d.band} in stock right now` : `${short} does not make this piece in band ${d.band}`;
    return { band: d.band, stock: b ? b.stock : 0, priceGBP: b ? b.priceGBP : null, inStock: false, says: `${none}${mtmText ? `; it can be ${mtmText}` : ""}.` };
  }

  fabricState(fab) {
    if (!fab) return { widthCm: this.fabric.widthCm, directional: this.fabric.directional, estimate: null };
    if (fab.ok === false) {
      return {
        widthCm: this.fabric.widthCm, directional: this.fabric.directional, estimate: null, problem: fab.problem,
        madeByYou: (this.derived.makeIdx || []).map((i) => this.derived.drafts[i].label),
        fromTheCollective: this.modules.filter((m) => m.source).map((m) => `${moduleName(m.kind, m.options)} by ${m.source.designerName}`),
        side1Metres: null, side2Metres: null, totalMetres: null, leftovers: null, notes: [],
      };
    }
    return {
      widthCm: this.fabric.widthCm,
      directional: this.fabric.directional,
      madeByYou: (this.derived.makeIdx || []).map((i) => this.derived.drafts[i].label),
      fromTheCollective: this.modules.filter((m) => m.source).map((m) => `${moduleName(m.kind, m.options)} by ${m.source.designerName}`),
      perFace: fab.faces.map((f) => ({ side: f.side, cloth: f.name, metres: f.metres, pieces: f.pieces })),
      side1Metres: fab.side1Metres,
      side2Metres: fab.side2Metres,
      totalMetres: fab.totalMetres,
      leftovers: fab.leftovers,
      notes: fab.notes,
    };
  }

  collectiveState() {
    const groups = this.derived ? this.derived.groups : {};
    return COLLECTIVE.map((d) => {
      const c = this.collective[d.id];
      const pieces = c.pieces.map((p) => {
        const g = groups[GROUP_OF[p.kind]] || {};
        const band = g.mode === "band" ? g.band : null;
        const offer = band && p.bands[band] ? { band, stock: p.bands[band].stock, priceGBP: p.bands[band].priceGBP } : null;
        return {
          designer: d.id, pieceId: p.id, name: p.name, kind: p.kind, options: p.options,
          faces: { side1: p.faces.side1.name, side2: p.faces.side2.name },
          yourBand: offer, madeToMeasure: p.madeToMeasure,
          inYourFit: band ? !!(offer && offer.stock > 0) : !!p.madeToMeasure,
        };
      }).filter((p) => p.inYourFit);
      return {
        id: d.id, name: d.name, url: d.url, look: d.look, status: c.status, reason: c.reason, piecesInYourFit: pieces,
        ...(c.status === "idle" ? { note: `Not loaded: the page reads ${d.name}'s catalogue only when the visitor presses "Show pieces from the collective". You can also ask ${d.name} through its assistant.` } : {}),
      };
    });
  }

  pageFacts() {
    return {
      units: "All figures are centimetres.",
      privacy: "The studio uploads nothing: scan files are measured in the visitor's browser. The assistant sends the chat, and the page figures it reads, to the AI provider the visitor chose. The visitor's figures and outfit are kept in this browser tab only (sessionStorage), until the tab is closed or they press Start again. A scan file they use stays on this device (IndexedDB, never uploaded) so a reload can show it: Forget my scan or Start again deletes it, and so does the next visit after the tab is closed. The page contacts the collective designers' sites only when the visitor presses 'Show pieces from the collective' (it reads their public catalogues; nothing about the visitor is sent). A question to a designer or to The Remnant Room goes to that site's assistant only after the visitor allows it on a card.",
      standard: `SZUGAR Fit Standard ${S.STANDARD_VERSION}: bands A-F, each two UK sizes and 10 cm of bust, waist and hip. A band piece is drafted at the top of its band and its adjusters take it in by up to ${S.ADJUST_RANGE_CM} cm. Made to measure is drafted at your measurement + ${S.ADJUST_RANGE_CM / 2} cm and worn at the middle setting, so it lets out or takes in ${S.ADJUST_RANGE_CM / 2} cm.`,
      joins: Object.values(S.JOINS).map((j) => `${j.name}: ${j.where} Fastening: ${j.fastening}.`),
      adjusters: Object.values(S.ADJUSTERS).map((a) => `${a.name}: ${a.how}`),
      reversible: "Every piece is two full layers, side 1 (a print) and side 2 (a plain), sewn with the seams inside, so it can be worn either way out.",
      printing: "Print at 100% (actual size) and check the 5 cm test square before taping pages together. Paper: A4 or US Letter.",
      advice: TOILE_ADVICE,
      collective: COLLECTIVE.map((d) => ({ name: d.name, url: d.url, look: d.look, fictional: true })),
      fabricShop: SITE.fabricShopUrl ? { name: SITE.fabricShopName, url: SITE.fabricShopUrl, sells: "deadstock fabric, including reversible pairs (a print and a plain of the same weight)" } : null,
      patternShop: SITE.patternShopUrl ? { label: SITE.patternShopLabel, url: SITE.patternShopUrl } : null,
    };
  }

  /**
   * What-if: draft an outfit for measurements given in the request and work out both faces'
   * fabric, on the studio's own cloth. Reads and changes nothing on the page.
   */
  estimateOutfit(input) {
    const p = input;
    if (!isPlainObject(p)) return refuse("input", "Give measurements and modules.");
    for (const key of Object.keys(p)) {
      if (!["measurements", "modules", "fit", "fabricWidthCm"].includes(key)) return refuse(key, `"${key}" is not something this estimate uses.`);
    }
    const m = this.checkMeasurements(p.measurements, {}, { all: true });
    if (!m.ok) return m;
    if (!Array.isArray(p.modules) || !p.modules.length) return refuse("modules", "Give at least one module, such as {kind: \"skirt-base\"}.");
    if (p.modules.length > MAX_MODULES) return refuse("modules", `At most ${MAX_MODULES} modules.`);
    const modules = [];
    for (let i = 0; i < p.modules.length; i++) {
      const r = this.checkModule(p.modules[i], `modules[${i}]`);
      if (!r.ok) return r;
      modules.push({ kind: r.kind, options: r.options, source: null, faces: null });
    }
    const fit = p.fit == null ? { mode: "band", band: null } : this.checkFit(p.fit);
    if (fit.ok === false) return fit;
    let widthCm = DEFAULT_FABRIC_WIDTH;
    if (p.fabricWidthCm != null) {
      if (!isNum(p.fabricWidthCm) || p.fabricWidthCm < 70 || p.fabricWidthCm > 300) return refuse("fabricWidthCm", "Fabric width must be between 70 and 300 cm.");
      widthCm = p.fabricWidthCm;
    }
    const r = this.compute({ measurements: m.measurements, fit: fit.fit || fit, modules, faces: clone(STUDIO_FACES), fabric: { widthCm, directional: false }, bodyChangeCm: 0 });
    if (!r.ok) return r;
    const d = r.derived;
    return clone({
      ok: true,
      measurements: m.measurements,
      fit: { mode: (fit.fit || fit).mode, groups: Object.fromEntries(Object.entries(d.groups).filter(([g]) => modules.some((x) => GROUP_OF[x.kind] === g))) },
      modules: d.drafts.map((dr, i) => ({
        name: moduleName(modules[i].kind, modules[i].options), band: dr.band, fitMode: dr.fitMode, finished: dr.summary,
        joins: dr.joins.map((j) => ({ join: j.join, side: j.side, circumferenceCm: j.circumferenceCm })),
        fitNow: d.fitReport[i] ? d.fitReport[i].message : null,
      })),
      joinChecks: d.outfit.joinChecks.map((j) => ({ join: j.join, ok: j.ok, says: j.reason })),
      missing: d.outfit.missing,
      fabric: d.fabric.ok === false
        ? { widthCm, problem: d.fabric.problem }
        : { widthCm, side1Metres: d.fabric.side1Metres, side2Metres: d.fabric.side2Metres, totalMetres: d.fabric.totalMetres, leftovers: d.fabric.leftovers ? d.fabric.leftovers.charityIdea : null },
      advice: TOILE_ADVICE,
    });
  }

  // ---------- checking ----------

  /** Merge and check measurements. opts.all: every required one must be given. */
  checkMeasurements(partial, base, opts = {}) {
    if (!isPlainObject(partial)) return refuse("measurements", "Measurements must be given by name, in centimetres.");
    const next = { ...base };
    for (const [key, raw] of Object.entries(partial)) {
      if (!MEASUREMENT_KEYS.includes(key)) return refuse(key, `"${key}" is not a measurement this studio uses. Use: ${MEASUREMENT_KEYS.join(", ")}.`);
      if ((raw === null || raw === "") && OPTIONAL_MEASUREMENTS.includes(key)) { delete next[key]; continue; }
      const value = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
      if (!isNum(value)) return refuse(key, `${MEASUREMENT_LABELS[key]} needs a number in centimetres.`);
      const [lo, hi] = BODY_LIMITS[key];
      if (value < lo || value > hi) return refuse(key, `${MEASUREMENT_LABELS[key]} should be between ${lo} and ${hi} cm. Please check it.`);
      next[key] = round1(value);
    }
    for (const key of REQUIRED_MEASUREMENTS) {
      if (!isNum(next[key])) return refuse(key, `${MEASUREMENT_LABELS[key]} is needed, in centimetres.`);
    }
    if (next.hip < next.waist - 12) return refuse("hip", `Hip (${fmt(next.hip)}) is much smaller than waist (${fmt(next.waist)}). Measure the hip round the fullest part of the seat.`);
    return { ok: true, measurements: next };
  }

  checkFit(input) {
    if (!isPlainObject(input)) return refuse("fit", "Fit must be {mode: 'band', band} or {mode: 'measure'}.");
    for (const k of Object.keys(input)) if (k !== "mode" && k !== "band") return refuse(k, `"${k}" is not part of a fit choice.`);
    if (input.mode === "measure") {
      // made to measure has no band to choose (it is drafted from the measurements), so a band given with it is ignored
      return { ok: true, fit: { mode: "measure", band: null } };
    }
    if (input.mode !== "band") return refuse("mode", "Fit mode must be band or measure.");
    const band = input.band == null || input.band === "auto" ? null : input.band;
    if (band !== null && !BAND_IDS.includes(band)) return refuse("band", "Choose a band from A to F, or auto for the band your measurements suggest.");
    return { ok: true, fit: { mode: "band", band } };
  }

  checkModule(input, field = "") {
    const at = (k) => (field ? `${field}.${k}` : k);
    if (!isPlainObject(input)) return refuse(field || "kind", "A piece needs a kind, such as skirt-base.");
    for (const k of Object.keys(input)) if (k !== "kind" && k !== "options") return refuse(at(k), `"${k}" is not part of a piece. Give kind and options.`);
    if (!Object.hasOwn(MODULES, input.kind)) return refuse(at("kind"), `Kind must be one of: ${KINDS.join(", ")}.`);
    const spec = MODULES[input.kind];
    if (input.options != null && !isPlainObject(input.options)) return refuse(at("options"), "Options must be given by name.");
    const options = { ...spec.defaults };
    for (const [k, v] of Object.entries(input.options || {})) {
      if (!Object.hasOwn(spec.options, k)) return refuse(at(`options.${k}`), `A ${spec.label.toLowerCase()} has no "${k}" option${Object.keys(spec.options).length ? `; it has ${Object.keys(spec.options).join(" and ")}` : ""}.`);
      if (!spec.options[k].includes(v)) return refuse(at(`options.${k}`), `${spec.label}: ${k} must be one of ${spec.options[k].join(", ")}.`);
      options[k] = v;
    }
    return { ok: true, kind: input.kind, options };
  }

  checkIndex(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.modules.length) {
      return refuse("index", this.modules.length ? `There is no piece ${index}. The outfit has pieces 0 to ${this.modules.length - 1}.` : "The outfit is empty.");
    }
    return { ok: true };
  }

  // ---------- operations ----------

  /** Change one or more measurements (cm). Unlisted measurements stay as they are; null clears an optional one. */
  setMeasurements(partial, { source = "manual" } = {}) {
    const m = this.checkMeasurements(partial, this.measurements);
    if (!m.ok) return m;
    // Valid measurements are always saved. A piece that can't be drafted for this body
    // (such as a lower base beyond band F) is taken out of the outfit and kept aside, and the
    // result says which and why, rather than refusing the measurements and leaving the old
    // body in use. Pieces kept aside earlier go back in once they can be drafted again.
    // (Cloth too narrow for a piece never refuses a body: compute reports it in the fabric.)
    let { r, modules, setAside } = this.draftSettingAside({ measurements: m.measurements }, this.modules);
    if (!r.ok) return r;
    const put = this.putBackSetAside({ measurements: m.measurements }, modules, r);
    const { back, stillAside } = put;
    modules = put.modules;
    r = put.r;
    const scanDropped = source !== "scan" && this.useScanBody && !!this.scanBody;
    this.measurementSource = source;
    if (source !== "scan") this.useScanBody = false;
    this.setAside = [...stillAside, ...setAside];
    const change = { measurements: m.measurements };
    if (modules !== this.modules) change.modules = modules;
    const result = this.commit(change, r.derived);
    const notes = [];
    if (setAside.length) {
      result.setAside = setAside.map((x) => ({ name: x.name, reason: x.reason }));
      notes.push(setAsideNote(setAside, "Your measurements are saved.", "your measurements"));
    }
    if (back.length) {
      result.putBack = back;
      notes.push(putBackNote(back, "for these measurements", tightFor(r.derived.groups, put.backKinds)));
    }
    if (scanDropped) {
      result.scanBodyDropped = true;
      const kept = ["bodyRise", "shoulder"].filter((k) => isNum(m.measurements[k]) && !(k in partial)).map((k) => `${MEASUREMENT_LABELS[k].toLowerCase()} ${fmt(m.measurements[k])}`);
      notes.push(`These measurements now differ from your scan, so the 3D preview shows a mannequin built from them; "Use these measurements" under the scan brings your scan back.${kept.length ? ` Kept from your scan: ${kept.join(", ")}.` : ""}`);
    }
    if (notes.length) result.note = notes.join(" ");
    return result;
  }

  /**
   * Draft a change to the outfit's measurements or fit, taking out (and keeping aside) each
   * piece that can't be drafted with it. Returns the computed result, the pieces left in the
   * outfit and those taken out.
   */
  draftSettingAside(change, modules) {
    const setAside = [];
    let r = this.compute({ ...change, modules });
    while (!r.ok && Number.isInteger(r.module) && modules[r.module]) {
      const out = modules[r.module];
      setAside.push({ module: out, name: out.source ? out.source.pieceName : moduleName(out.kind, out.options), reason: r.reason });
      modules = modules.filter((_, j) => j !== r.module);
      r = this.compute({ ...change, modules });
    }
    return { r, modules, setAside };
  }

  /**
   * True when a fit is the one the measurements call for: the suggested bands, or made to
   * measure for a body no band fits (beyond band F, where the suggested fit is made to
   * measure too). Such a fit is never refused: as when measurements are saved, a piece it
   * can't draft is set aside instead, so the visitor can always get back to it.
   */
  followsBody(fit) {
    if (fit.mode === "band") return fit.band === null;
    const { groups } = resolveBands(this.measurements, { mode: "band", band: null });
    const used = new Set(this.modules.map((m) => GROUP_OF[m.kind]));
    return Object.entries(groups).some(([id, g]) => used.has(id) && !g.suggestedBand);
  }

  /**
   * Put back pieces set aside earlier that a change (new measurements or a new fit) lets be
   * drafted again. modules and r are the outfit and its computed result after the change.
   */
  putBackSetAside(change, modules, r) {
    const back = [];
    const backKinds = [];
    const stillAside = [];
    for (const x of this.setAside) {
      const again = modules.length < MAX_MODULES ? this.compute({ ...change, modules: [...modules, x.module] }) : null;
      if (again && again.ok) { modules = [...modules, x.module]; r = again; back.push(x.name); backKinds.push(x.module.kind); } else stillAside.push(again && again.reason ? { ...x, reason: again.reason } : x);
    }
    return { modules, r, back, backKinds, stillAside };
  }

  /**
   * {mode:'band', band:'A'..'F' | null (follow the measurements)} or {mode:'measure'}. A fit
   * the outfit can't be drafted in is refused (nothing changes), unless it is the fit the
   * measurements call for (followsBody): then a piece it can't draft is set aside, as when the
   * measurements are saved. Pieces set aside earlier come back when the new fit lets them be
   * drafted, such as band F for a body beyond band F.
   */
  setFitMode(input) {
    const f = this.checkFit(input);
    if (!f.ok) return f;
    let r = this.compute({ fit: f.fit });
    let modules = this.modules;
    let setAside = [];
    if (!r.ok) {
      if (!this.followsBody(f.fit)) return r;
      ({ r, modules, setAside } = this.draftSettingAside({ fit: f.fit }, this.modules));
      if (!r.ok) return r;
    }
    if (!this.setAside.length && !setAside.length) return this.commit({ fit: f.fit }, r.derived);
    const put = this.putBackSetAside({ fit: f.fit }, modules, r);
    const change = { fit: f.fit, setAside: [...put.stillAside, ...setAside] };
    if (put.modules !== this.modules) change.modules = put.modules;
    const result = this.commit(change, put.r.derived);
    const notes = [];
    if (setAside.length) {
      result.setAside = setAside.map((x) => ({ name: x.name, reason: x.reason }));
      notes.push(setAsideNote(setAside, f.fit.mode === "measure" ? "Made to measure is chosen." : "Your fit follows your measurements again.", "a fit or new measurements"));
    }
    if (put.back.length) { result.putBack = put.back; notes.push(putBackNote(put.back, f.fit.mode === "measure" ? "made to measure" : f.fit.band ? `in band ${f.fit.band}` : "in your suggested bands", tightFor(put.r.derived.groups, put.backKinds))); }
    if (notes.length) result.note = notes.join(" ");
    return result;
  }

  /** Add a piece. source = {designer, pieceId} adds a collective piece in its designer's cloth. */
  addModule(input) {
    if (!isPlainObject(input)) return refuse("module", "A piece needs a kind, or a designer and pieceId from the collective.");
    if (this.modules.length >= MAX_MODULES) return refuse("module", `An outfit holds at most ${MAX_MODULES} pieces here. Remove one first.`);
    const { source, ...rest } = input;
    let mod;
    if (source != null) {
      const s = this.findCollectivePiece(source);
      if (!s.ok) return s;
      if (rest.kind != null && rest.kind !== s.piece.kind) return refuse("kind", `${s.piece.name} is a ${MODULES[s.piece.kind].label.toLowerCase()}, not a ${rest.kind}.`);
      if (rest.options != null && JSON.stringify({ ...s.piece.options }) !== JSON.stringify({ ...s.piece.options, ...rest.options })) {
        return refuse("options", `${s.piece.name} comes as ${optionsText(s.piece.kind, s.piece.options) || "it is"}; its designer sets the options.`);
      }
      mod = {
        kind: s.piece.kind, options: { ...s.piece.options }, faces: null,
        source: {
          designer: s.designer.id, designerName: s.designer.name, url: s.designer.url, pieceId: s.piece.id, pieceName: s.piece.name, faces: clone(s.piece.faces),
          bands: clone(s.piece.bands), madeToMeasure: clone(s.piece.madeToMeasure),
        },
      };
    } else {
      const c = this.checkModule(rest);
      if (!c.ok) return c;
      mod = { kind: c.kind, options: c.options, source: null, faces: null };
    }
    return this.try({ modules: [...this.modules, mod] });
  }

  /** Change a studio piece's options (designer pieces come as their designer made them). */
  updateModule(index, options) {
    const i = this.checkIndex(index);
    if (!i.ok) return i;
    const m = this.modules[index];
    if (m.source) return refuse("index", `${m.source.pieceName} is ${m.source.designerName}'s design, so its options are fixed. Add a studio piece of that kind to choose your own.`);
    if (!isPlainObject(options)) return refuse("options", "Options must be given by name.");
    const c = this.checkModule({ kind: m.kind, options: { ...m.options, ...options } });
    if (!c.ok) return c;
    const modules = this.modules.map((x, j) => (j === index ? { ...x, options: c.options } : x));
    return this.try({ modules });
  }

  removeModule(index) {
    const i = this.checkIndex(index);
    if (!i.ok) return i;
    return this.try({ modules: this.modules.filter((_, j) => j !== index) });
  }

  /** Replace the outfit with one of the ready-made outfits. */
  usePreset(id) {
    const preset = PRESETS.find((p) => p.id === id);
    if (!preset) return refuse("preset", `Preset must be one of: ${PRESETS.map((p) => p.id).join(", ")}.`);
    const modules = preset.modules.map((m) => ({ kind: m.kind, options: { ...MODULES[m.kind].defaults, ...m.options }, source: null, faces: null }));
    // a ready-made outfit replaces the whole outfit, pieces set aside included; cleared in the
    // same commit, so nothing that listens to the page sees the old set-aside list
    return this.try({ modules, setAside: [] });
  }

  /** Cloth for the studio's pieces (index null) or for one studio piece (faces null resets it). */
  setFaces(index, faces) {
    if (index === null || index === undefined) {
      const c = checkFaceChoice(faces, this.faces);
      if (!c.ok) return c;
      return this.try({ faces: c.faces });
    }
    const i = this.checkIndex(index);
    if (!i.ok) return i;
    const m = this.modules[index];
    if (m.source) return refuse("index", `${m.source.pieceName} is made by ${m.source.designerName} in its own cloth (${m.source.faces.side1.name} / ${m.source.faces.side2.name}).`);
    let own = null;
    if (faces !== null) {
      const c = checkFaceChoice(faces, m.faces || this.faces);
      if (!c.ok) return c;
      own = c.faces;
    }
    const modules = this.modules.map((x, j) => (j === index ? { ...x, faces: own } : x));
    return this.try({ modules });
  }

  /** Fabric width and one-way print, used for the metres of both faces. */
  setFabric(partial) {
    if (!isPlainObject(partial)) return refuse("fabric", "Give widthCm and/or directional.");
    const next = { ...this.fabric };
    for (const k of Object.keys(partial)) if (k !== "widthCm" && k !== "directional") return refuse(k, `"${k}" is not a fabric setting. Use widthCm or directional.`);
    if ("widthCm" in partial) {
      const v = typeof partial.widthCm === "string" ? Number(partial.widthCm) : partial.widthCm;
      if (!isNum(v) || v < 70 || v > 300) return refuse("widthCm", "Fabric width must be between 70 and 300 cm.");
      next.widthCm = round1(v);
    }
    if ("directional" in partial) {
      if (typeof partial.directional !== "boolean") return refuse("directional", "directional must be true or false.");
      next.directional = partial.directional;
    }
    const r = this.compute({ fabric: next });
    if (!r.ok) return r;
    // a width chosen for the cloth must hold every piece (a body or outfit change only reports it)
    if (r.derived.fabric && r.derived.fabric.ok === false) return refuse("widthCm", r.derived.fabric.problem);
    return this.commit({ fabric: next }, r.derived);
  }

  /** Preview: movement, which face is out, the body change slider and slow turning. */
  setPreview(partial) {
    if (!isPlainObject(partial)) return refuse("preview", "Give motion, face, bodyChangeCm and/or autoRotate.");
    const next = { ...this.preview };
    for (const k of Object.keys(partial)) if (!["motion", "face", "bodyChangeCm", "autoRotate"].includes(k)) return refuse(k, `"${k}" is not a preview setting.`);
    if ("motion" in partial) {
      if (!MOTIONS.includes(partial.motion)) return refuse("motion", "Movement must be still, sway or walk.");
      next.motion = partial.motion;
    }
    if ("face" in partial) {
      if (partial.face !== "side1" && partial.face !== "side2") return refuse("face", "Face must be side1 (print out) or side2 (plain out).");
      next.face = partial.face;
    }
    if ("autoRotate" in partial) {
      if (typeof partial.autoRotate !== "boolean") return refuse("autoRotate", "autoRotate must be true or false.");
      next.autoRotate = partial.autoRotate;
    }
    let report = this.derived ? this.derived.fitReport : [];
    if ("bodyChangeCm" in partial) {
      const v = typeof partial.bodyChangeCm === "string" ? Number(partial.bodyChangeCm) : partial.bodyChangeCm;
      if (!isNum(v) || v < BODY_CHANGE_CM[0] || v > BODY_CHANGE_CM[1]) return refuse("bodyChangeCm", `Body change must be between ${BODY_CHANGE_CM[0]} and ${BODY_CHANGE_CM[1]} cm.`);
      next.bodyChangeCm = round1(v);
      if (this.derived && this.derived.drafts.length) report = withoutMeasureFor(this.fitReportFor(this.derived.drafts, this.measurements, next.bodyChangeCm), this.derived.noMeasure);
    }
    this.preview = next;
    if (this.derived) this.derived = { ...this.derived, fitReport: report };
    this.version += 1;
    this.emit();
    return { ok: true, ...this.getState() };
  }

  // ---------- the collective ----------

  findCollectivePiece(source) {
    if (!isPlainObject(source)) return refuse("source", "Name the designer and the pieceId.");
    const designer = COLLECTIVE.find((d) => d.id === source.designer);
    if (!designer) return refuse("source.designer", `Designer must be one of: ${COLLECTIVE.map((d) => d.id).join(", ")}.`);
    const c = this.collective[designer.id];
    if (c.status === "idle") return refuse("source.designer", `${designer.name}'s catalogue is not loaded on this page yet: the visitor can press "Show pieces from the collective" (the page contacts the designers only when asked), then try it on.`);
    if (c.status !== "ready") return refuse("source.designer", `${designer.name}'s catalogue has not loaded on this page${c.reason ? ` (${c.reason})` : ""}, so its pieces cannot be added here yet.`);
    const piece = c.pieces.find((p) => p.id === source.pieceId);
    if (!piece) return refuse("source.pieceId", `${designer.name} has no piece "${source.pieceId}". Its pieces: ${c.pieces.map((p) => p.id).join(", ")}.`);
    return { ok: true, designer, piece };
  }

  /** Keep a designer's catalogue (fetched by the view). */
  receiveCatalogue(designerId, data, via = "catalogue.json") {
    const designer = COLLECTIVE.find((d) => d.id === designerId);
    if (!designer) return refuse("designer", "Unknown designer.");
    const n = normaliseCatalogue(designer, data);
    this.collective[designerId] = n.ok
      ? { status: "ready", via, reason: null, pieces: n.pieces }
      : { status: "failed", via, reason: n.reason, pieces: [] };
    this.version += 1;
    this.emit();
    return { ok: n.ok, reason: n.reason };
  }

  collectiveLoading(designerId) {
    if (!this.collective[designerId]) return;
    this.collective[designerId] = { ...this.collective[designerId], status: "loading" };
    this.version += 1;
    this.emit();
  }

  collectiveFailed(designerId, reason) {
    if (!this.collective[designerId]) return;
    this.collective[designerId] = { status: "failed", via: null, reason, pieces: [] };
    this.version += 1;
    this.emit();
  }

  // ---------- scan ----------

  /**
   * Keep a measured scan (from measure-scan.js) so the visitor can review and use it. A
   * held scan never reaches the 3D preview until the visitor uses it. A failed scan changes
   * nothing else: a scan measured earlier stays held (with its figures, Use and Forget) and
   * the scan in use (scanBody) stays in use; only lastFailed says what went wrong.
   */
  holdScanResult(result) {
    if (!result || !result.ok) {
      const reason = result && result.reason ? result.reason : "The scan could not be read.";
      if (this.scan.status === "measured") this.scan = { ...this.scan, lastFailed: reason };
      else {
        this.scan = { status: "failed", confidence: null, notes: [reason], warnings: [], measured: null };
        this.scanMesh = null;
      }
    } else {
      this.scan = {
        status: "measured",
        confidence: result.confidence,
        figureConfidence: result.figureConfidence || {},
        notes: [...(result.notes || [])],
        warnings: [...(result.warnings || [])],
        measured: { ...result.measurements },
        waistY: result.measurements.waistHeight,
        hipY: result.measurements.hipHeight,
      };
      this.scanMesh = result.mesh || null;
    }
    this.version += 1;
    this.emit();
    return { ok: !!(result && result.ok), ...this.getState() };
  }

  /** Copy the scan's figures into the measurements and show the scan in the preview. */
  useScanMeasurements() {
    if (this.scan.status !== "measured" || !this.scan.measured) return refuse("scan", "There is no measured scan to use yet.");
    const m = this.scan.measured;
    const next = {};
    // An arm or leg figure the studio can't draft with (a scan can misread a limb) is left
    // out, and a typical proportion used instead, rather than refusing the whole scan.
    const leftOut = [];
    for (const k of MEASUREMENT_KEYS) {
      if (!isNum(m[k])) continue;
      const [lo, hi] = BODY_LIMITS[k];
      if (OPTIONAL_MEASUREMENTS.includes(k) && (m[k] < lo || m[k] > hi)) { leftOut.push({ key: k, value: m[k], lo, hi }); continue; }
      next[k] = m[k];
    }
    for (const k of OPTIONAL_MEASUREMENTS) if (!(k in next)) next[k] = null;
    const result = this.setMeasurements(next, { source: "scan" });
    if (!result.ok) return result;
    const notes = result.note ? [result.note] : [];
    if (leftOut.length) {
      result.leftOut = leftOut.map((x) => x.key);
      const words = leftOut.map((x) => `${MEASUREMENT_LABELS[x.key].toLowerCase()} (${fmt(x.value)}; the studio drafts for ${x.lo} to ${x.hi} cm)`);
      notes.push(`Left out of your scan: ${words.join(" and ")}. ${leftOut.length > 1 ? "Typical proportions are" : "A typical proportion is"} used instead; measure with a tape and type ${leftOut.length > 1 ? "them" : "it"} in if you can.`);
    }
    if (this.scanMesh) {
      this.scanBodyCount += 1;
      this.scanBody = { id: this.scanBodyCount, mesh: this.scanMesh, waistY: this.scan.waistY, hipY: this.scan.hipY, measured: { ...this.scan.measured } };
    }
    this.useScanBody = !!this.scanBody;
    this.version += 1;
    this.emit();
    return { ok: true, ...this.getState(), ...(notes.length ? { note: notes.join(" ") } : {}), ...(result.setAside ? { setAside: result.setAside } : {}), ...(result.leftOut ? { leftOut: result.leftOut } : {}) };
  }

  /** Forget the scan: its figures, its shape and the preview of it. The measurements stay as they are. */
  forgetScan() {
    this.scan = { status: "none", confidence: null, notes: [], warnings: [], measured: null };
    this.scanMesh = null;
    this.scanBody = null;
    this.useScanBody = false;
    this.version += 1;
    this.emit();
    return { ok: true, ...this.getState() };
  }

  /** Back to how the page opens: starter measurements, the first ready-made outfit and the studio's cloth, with no scan. */
  reset() {
    const change = {
      measurements: { ...STARTER_MEASUREMENTS },
      fit: { mode: "band", band: null },
      modules: PRESETS[0].modules.map((m) => ({ kind: m.kind, options: { ...MODULES[m.kind].defaults, ...m.options }, source: null, faces: null })),
      faces: clone(STUDIO_FACES),
      fabric: { widthCm: DEFAULT_FABRIC_WIDTH, directional: false },
      setAside: [],
    };
    const r = this.compute({ ...change, bodyChangeCm: 0 });
    if (!r.ok) return r;
    this.measurementSource = "starter";
    this.preview = { ...this.preview, face: "side1", bodyChangeCm: 0, autoRotate: false };
    this.scan = { status: "none", confidence: null, notes: [], warnings: [], measured: null };
    this.scanMesh = null;
    this.scanBody = null;
    this.useScanBody = false;
    return this.commit(change, r.derived);
  }

  // ---------- remembering the visitor's work (this tab only; the view does the storing) ----------

  /** Plain JSON of the visitor's work: measurements, fit, outfit, cloth and scan figures (never the scan mesh). */
  snapshot() {
    const sc = this.scan;
    return clone({
      v: SNAPSHOT_VERSION,
      measurements: this.measurements,
      measurementSource: this.measurementSource,
      fit: this.fit,
      modules: this.modules,
      setAside: this.setAside,
      faces: this.faces,
      fabric: this.fabric,
      preview: { face: this.preview.face, bodyChangeCm: this.preview.bodyChangeCm, autoRotate: this.preview.autoRotate },
      scan: sc.status === "measured" ? { status: sc.status, confidence: sc.confidence, figureConfidence: sc.figureConfidence, notes: sc.notes, warnings: sc.warnings, measured: sc.measured, waistY: sc.waistY, hipY: sc.hipY } : null,
      useScanBody: this.useScanBody && !!this.scanBody,
    });
  }

  /**
   * Bring back a snapshot (from this tab's storage). Every part is checked with the same
   * rules as the page's own controls; anything that doesn't pass is left at its default,
   * and an outfit that can't be drafted any more is dropped as a whole. Returns {ok, wantsScanBody}.
   */
  restore(snap) {
    if (!isPlainObject(snap) || snap.v !== SNAPSHOT_VERSION) return refuse("snapshot", "Nothing to restore.");
    const m = this.checkMeasurements(snap.measurements, {}, { all: true });
    if (!m.ok) return m;
    const change = { measurements: m.measurements };
    const f = snap.fit ? this.checkFit({ mode: snap.fit.mode, ...(snap.fit.mode === "band" ? { band: snap.fit.band } : {}) }) : null;
    if (f && f.ok) change.fit = f.fit;
    const modules = Array.isArray(snap.modules) ? snap.modules.slice(0, MAX_MODULES).map((x) => this.checkSavedModule(x)).filter(Boolean) : [];
    if (Array.isArray(snap.modules)) change.modules = modules;
    if (isPlainObject(snap.faces)) { const c = checkFaceChoice(snap.faces, this.faces); if (c.ok) change.faces = c.faces; }
    if (isPlainObject(snap.fabric) && isNum(snap.fabric.widthCm) && snap.fabric.widthCm >= 70 && snap.fabric.widthCm <= 300) {
      change.fabric = { widthCm: round1(snap.fabric.widthCm), directional: snap.fabric.directional === true };
    }
    let r = this.compute(change);
    if (!r.ok) { delete change.modules; r = this.compute(change); }
    if (!r.ok || (r.derived.fabric && r.derived.fabric.ok === false && change.fabric)) { delete change.fabric; r = this.compute(change); }
    if (!r.ok) return r;
    this.measurementSource = ["starter", "manual", "scan"].includes(snap.measurementSource) ? snap.measurementSource : "manual";
    this.setAside = Array.isArray(snap.setAside)
      ? snap.setAside.slice(0, MAX_MODULES).map((x) => (isPlainObject(x) && typeof x.name === "string" && typeof x.reason === "string" ? { module: this.checkSavedModule(x.module), name: x.name.slice(0, 120), reason: x.reason.slice(0, 600) } : null)).filter((x) => x && x.module)
      : [];
    const p = snap.preview;
    if (isPlainObject(p)) {
      if (p.face === "side1" || p.face === "side2") this.preview.face = p.face;
      if (typeof p.autoRotate === "boolean") this.preview.autoRotate = p.autoRotate;
      if (isNum(p.bodyChangeCm) && p.bodyChangeCm >= BODY_CHANGE_CM[0] && p.bodyChangeCm <= BODY_CHANGE_CM[1]) this.preview.bodyChangeCm = round1(p.bodyChangeCm);
    }
    const sc = snap.scan;
    if (isPlainObject(sc) && sc.status === "measured" && isPlainObject(sc.measured)) {
      const measured = {};
      for (const k of MEASUREMENT_KEYS.concat(["waistHeight", "hipHeight"])) if (isNum(sc.measured[k])) measured[k] = sc.measured[k];
      const strings = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === "string").slice(0, 20) : []);
      this.scan = {
        status: "measured", confidence: ["good", "check", "poor"].includes(sc.confidence) ? sc.confidence : null,
        figureConfidence: isPlainObject(sc.figureConfidence) ? Object.fromEntries(Object.entries(sc.figureConfidence).filter(([, v]) => typeof v === "string")) : {},
        notes: strings(sc.notes), warnings: strings(sc.warnings), measured,
        waistY: isNum(sc.waistY) ? sc.waistY : undefined, hipY: isNum(sc.hipY) ? sc.hipY : undefined,
      };
    }
    this.commit(change, r.derived);
    if (this.preview.bodyChangeCm) this.setPreview({ bodyChangeCm: this.preview.bodyChangeCm });
    return { ok: true, wantsScanBody: snap.useScanBody === true && this.measurementSource === "scan" && this.scan.status === "measured" };
  }

  /** A saved outfit piece, checked like a new one: a studio piece's options and cloth, or a collective piece's catalogue entry. */
  checkSavedModule(x) {
    if (!isPlainObject(x)) return null;
    if (x.source != null) {
      const src = x.source;
      const designer = isPlainObject(src) && COLLECTIVE.find((d) => d.id === src.designer);
      if (!designer || typeof src.pieceId !== "string") return null;
      const n = normaliseCatalogue(designer, { pieces: [{ id: src.pieceId, name: src.pieceName, kind: x.kind, options: x.options, faces: src.faces, bands: src.bands, madeToMeasure: src.madeToMeasure }] });
      const piece = n.ok && n.pieces[0];
      if (!piece) return null;
      return {
        kind: piece.kind, options: { ...piece.options }, faces: null,
        source: { designer: designer.id, designerName: designer.name, url: designer.url, pieceId: piece.id, pieceName: piece.name, faces: piece.faces, bands: piece.bands, madeToMeasure: piece.madeToMeasure },
      };
    }
    const c = this.checkModule({ kind: x.kind, options: x.options });
    if (!c.ok) return null;
    let faces = null;
    if (x.faces != null) { const f = checkFaceChoice(x.faces, this.faces); if (f.ok) faces = f.faces; }
    return { kind: c.kind, options: c.options, source: null, faces };
  }

  /** Show a re-measured scan (restored with the page) in the preview, as it was before, without touching the measurements. */
  restoreScanBody(result) {
    if (!result || !result.ok || this.measurementSource !== "scan") return false;
    this.holdScanResult(result);
    if (!this.scanMesh) return false;
    this.scanBodyCount += 1;
    this.scanBody = { id: this.scanBodyCount, mesh: this.scanMesh, waistY: this.scan.waistY, hipY: this.scan.hipY, measured: { ...this.scan.measured } };
    this.useScanBody = true;
    this.version += 1;
    this.emit();
    return true;
  }

  // ---------- files (the page's buttons only: files and printing are not agent actions) ----------

  /** Drafts the visitor makes: all of them, or the one at index. */
  makeDrafts(index = null) {
    const d = this.derived;
    if (!d || !d.drafts.length) return [];
    const idx = index == null ? d.makeIdx : d.makeIdx.filter((i) => i === index);
    return idx.map((i) => d.drafts[i]);
  }
  patternSVG(index = null, opts = {}) { const ds = this.makeDrafts(index); return ds.length ? patternToSVG({ drafts: ds }, { showSeamAllowance: true, ...opts }) : ""; }
  printTiles(paper, index = null) { const ds = this.makeDrafts(index); return ds.length ? patternToPrintTiles({ drafts: ds }, { paper }) : { pages: [] }; }
  layoutSVG(layoutIndex = 0) {
    const fab = this.derived && this.derived.fabric;
    const l = fab && fab.layouts && fab.layouts[layoutIndex];
    return l ? layoutToSVG({ drafts: l.idx.map((i) => this.derived.drafts[i]) }, l.est) : "";
  }
  /** Drafts as the 3D preview wants them: the worn ones, each with its faces. */
  previewDrafts() {
    const d = this.derived;
    if (!d) return [];
    return d.worn.map((i) => ({ ...d.drafts[i], faces: this.facesOf(this.modules, this.faces, i), index: i }));
  }

  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { for (const fn of this.listeners) { try { fn(this); } catch (e) { console.error(e); } } }
}

export const _internals = { GROUPS, GROUP_OF, MEASUREMENT_KEYS, REQUIRED_MEASUREMENTS, OPTIONAL_MEASUREMENTS, MEASUREMENT_LABELS, MAX_MODULES, fabricFor, kitFor, leftoverStats };

// The page view lives in its own module, loaded only in a real browser page.
/** Static access to the single page object, as site-actions.js and site.js expect. */
export class App {
  static page = new StudioPage();
  static view = null;
}

// Not awaited: view.js imports this module, so it loads once this one has finished.
if (typeof window !== "undefined" && typeof HTMLElement !== "undefined" && document.querySelector("#measure-form")) {
  App.viewReady = import("./view.js").then(({ PageView }) => {
    App.view = new PageView(App.page);
    App.view.init();
    return App.view;
  }).catch((error) => console.error("The studio page could not start", error));
}
