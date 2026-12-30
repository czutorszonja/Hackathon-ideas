// SZUGAR Fit Standard v0.2 — the shared rules that let modules from any maker who
// cuts to the standard join and fit. SZUGAR Studio ships an identical copy of this
// file (studio/js/standard.js). Change it here, then copy it there.
// Pure data + small helpers; no DOM; runs in browsers and Node.
//
// Principles (from the SZUGAR concept: "sizable", "grows with your body"):
// 1. FIT BANDS, NOT SIZES. A band spans two UK sizes (10 cm of bust/waist/hip).
//    Garments are drafted for the TOP of their band and carry adjusters that take
//    them in by up to ADJUST_RANGE_CM, so one garment fits the whole band and keeps
//    fitting when the wearer's body changes within it.
// 2. MADE TO MEASURE keeps the same adjusters, centred on the wearer: drafted at
//    (your measurement + ADJUST_RANGE_CM / 2), worn at the middle setting, so it can
//    be let out or taken in by half the range.
// 3. STANDARD JOINS. Detachable modules (skirt lengths, trouser legs, sleeve
//    extensions) attach at fixed join lines with a fixed circumference per band, so
//    any designer's band-C sleeve fits any band-C bodice.
// 4. PROVEN HARDWARE. Joins use reversible separating (open-end) zips, as on
//    zip-off travel trousers. Waists adjust with side button-tab adjusters (as on
//    tailored trousers); bodices adjust with side lacing over an underlay.
// 5. ONE JOIN INTERFACE. Both sides of every join are cut and finished to the same
//    contract (JOIN_INTERFACE): zip halves of one length, a tolerance, the zip
//    starting at a seam with the opposite point marked, the tape between the layers.
//    A lip over the zip is cut only where a pattern says so (a skirt base's lip hem);
//    a plain band below the join is a recommendation to makers, not a check. A piece
//    says of its join only what its pattern has earned (JOIN_CLAIMS); nothing says
//    "sewn".

export const STANDARD_VERSION = "0.2";

export const ADJUST_RANGE_CM = 10; // total take-in available on bust, waist and hip girths

// UK size reference (cm) used to set the bands. +5 cm per UK size.
export const UK_SIZES = [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26].map((uk, i) => ({
  uk, bust: 78 + 5 * i, waist: 60 + 5 * i, hip: 86 + 5 * i,
}));

// Each band: (min, max] cm on body girths, the top included: a girth exactly at a
// band's max is in that band (bandFor uses <=); its min is the max of the band
// below, so it belongs there (girths under band A's min still get band A).
// Garments are drafted at max.
export const FIT_BANDS = [
  { id: "A", uk: "4–6",   bust: [76, 86],   waist: [58, 68],   hip: [84, 94] },
  { id: "B", uk: "8–10",  bust: [86, 96],   waist: [68, 78],   hip: [94, 104] },
  { id: "C", uk: "12–14", bust: [96, 106],  waist: [78, 88],   hip: [104, 114] },
  { id: "D", uk: "16–18", bust: [106, 116], waist: [88, 98],   hip: [114, 124] },
  { id: "E", uk: "20–22", bust: [116, 126], waist: [98, 108],  hip: [124, 134] },
  { id: "F", uk: "24–26", bust: [126, 136], waist: [108, 118], hip: [134, 144] },
];

// Proportions used when a measurement is not given (typical, from size-chart
// averages; a scan or a tape measurement always wins). Girths in cm.
export const DERIVED = {
  upperArm: (m) => 0.31 * m.bust + 1,        // bicep girth
  thigh: (m) => 0.60 * m.hip + 0.5,          // upper thigh girth, 5 cm below crotch
  neck: (m) => 0.36 * m.bust + 3.5,
  backLength: (m) => 0.245 * m.height,       // nape to waist
  shoulder: (m) => 0.0115 * m.bust + 11,     // one shoulder, neck point to shoulder point
  armLength: (m) => 0.355 * m.height,        // shoulder point to wrist
  bodyRise: (m) => 0.17 * m.height + 0.06 * m.hip, // waist to seat when sitting
};

// Girth of the arm where the sleeve join crosses it (10 cm below the shoulder point,
// over the deltoid), as a share of the upper arm (bicep) girth.
export const ARM_AT_SLEEVE_JOIN = 1.05;

// Join lines. circumferenceForBand gives the finished join circumference (cm) that
// every module at that join must have for a band. Distances are along the body.
export const JOINS = {
  "skirt-length": {
    name: "Skirt length join",
    where: "Horizontal, 36 cm below the waistline (the skirt base is a mini).",
    distanceBelowWaistCm: 36,
    circumferenceForBand: (b) => b.hip[1] + 10, // top of band hip + 6 ease + 4 swing
    fastening: "reversible separating zip, no. 5, starting at the left side seam",
  },
  "trouser-leg": {
    name: "Trouser leg join",
    where: "Horizontal, 6 cm below the crotch (the trouser base is a short).",
    distanceBelowCrotchCm: 6,
    circumferenceForBand: (b) => Math.round(DERIVED.thigh({ hip: b.hip[1] }) + 12),
    fastening: "reversible separating zip, no. 5, starting at the inside leg seam",
  },
  "sleeve": {
    name: "Sleeve join",
    where: "Round the armhole: the sleeve has its own head. On a bodice with a cap sleeve, round the arm 10 cm below the shoulder point.",
    distanceBelowShoulderCm: 10,
    // The join crosses the arm at the deltoid, where it is about 5% fuller than the
    // bicep (upperArm); 4.5 cm of ease on top lets the arm move at the top of every
    // band, the largest included (A 34, B 37, C 40, D 43, E 47, F 50 cm).
    circumferenceForBand: (b) => Math.round(ARM_AT_SLEEVE_JOIN * DERIVED.upperArm({ bust: b.bust[1] }) + 4.5),
    fastening: "reversible separating zip, no. 3, starting at the underarm seam",
  },
};

// The join interface (v0.2, engine round): what both sides of a join are cut and finished to, so
// that a piece from one maker zips onto a base from another. Pure data. The drafters in
// studio/js/garments cut their join edges to it and measure them back; the studio then says of
// each piece only the claim it has earned (JOIN_CLAIMS).
export const JOIN_INTERFACE = {
  common: {
    // both halves of the separating zip are one length: the join circumference for the band
    zipLength: "circumferenceForBand(band)",
    toleranceCm: 0.5,     // a join edge may be eased to the zip by at most this much in all, measured on the stitching line
    seamAllowanceCm: 1.5, // at the join edge, both sides: the allowance every drafter cuts
    // the zip starts at a seam, and the point opposite it round the join is marked on both sides by
    // a seam, a fold or a notch, so that pieces cut by different makers line up round the body.
    // Where that opposite point is a seam (each join's `opposite` below), its place is checked: the
    // join edge from the zip start round the front to that seam is the same on both pieces within
    // seamToleranceCm (js/join-facts.js). Two edges of one length whose seams fall in different
    // places zip together and then twist: the far seam of one piece sits off the other's.
    notches: ["zip start at a seam", "opposite point at a seam, a fold or a notch"],
    seamToleranceCm: 0.5,
    // the zip tape is caught between the two layers of a reversible piece, never in a visible band
    tape: "between the layers, both sides",
    // a recommendation to makers, not a measured fact: keep the extension's first centimetres below
    // the join plain, so pleats, trims and pockets start clear of the zip. The drafters here do not
    // check it, and a gathered length is gathered straight into the join.
    plainCm: 2.5,
  },
  // lapCm is the depth of the base's lip over the zip where a pattern cuts one, and 0 where none is
  // drafted; a piece's facts say what its own pattern cuts (js/join-facts.js), never this number alone
  "skirt-length": { start: "left side seam", opposite: "right side seam", lapCm: 4,
    lap: "optional: a skirt base may run on past the hem zip as a lip hem (hemLipCm) and lap the length; without it the zip tape lies between the two layers at the base's hem" },
  "trouser-leg":  { start: "inside leg seam", opposite: "outside leg seam", lapCm: 4,
    lap: "optional: a shorts base may run on past each leg zip as a lap hem (hemLipCm), so the shorts are finished on their own and the hem covers the zip; without it the zip tape lies between the two layers at the shorts' hem" },
  // a sleeve is cut in one piece, so the point opposite its underarm seam is a notch, not a seam:
  // nothing is measured there (opposite: null)
  "sleeve":       { start: "underarm seam", opposite: null, lapCm: 0,
    lap: "no lip is drafted: the zip tape lies between the two layers at the armhole (on a cap sleeve, at its hem)" },
};

// One armhole (30 Dec 2026): a sleeve is cut in one piece with its own head, so it fits a top only where the armhole
// is the length its crown was drafted for. Every top with a set-in or square shoulder that takes sleeves is therefore
// cut to one armhole, whatever its fit: that of the fitted block for the same measurements (or the same band), to the
// half centimetre above (garments/bodice.js standardArmhole). So the crown of a sleeve drafted for
// a wearer is the right length for any of their tops (its balance notches fall within about 1 cm).
// An oversized top, whose shoulder drops, keeps its own armhole, and says so.
export const ARMHOLE = { fit: "fitted", stepCm: 0.5, crownEaseCm: 1.5 };

// What the studio may say of a piece's join, from the strongest claim down; each is earned, never assumed.
//   measured:  the pattern is drafted here and its join edge, measured back on the stitching line, is the
//              standard's length for the band within JOIN_INTERFACE.common.toleranceCm
//   drafted:   the pattern is drafted here to the standard's length, without a measure back
//   simulated: the preview shows the piece joined; its pattern is not drafted here (a 3D concept), so
//              nothing about its join is validated
// No claim says a join has been sewn and worn: that stays with the maker's toile.
export const JOIN_CLAIMS = ["measured", "drafted", "simulated"];

// v0.2: the waist join of a bodice that laps a skirt or shorts base (optional; a look may use it).
// The bodice hem runs past the base's waistband by 1 cm and is held by four hidden snaps.
export const WAIST_LAP = {
  name: "Waist lap",
  lapCm: "waistband + 1", snaps: 4, at: ["CF", "CB", "front princess ×2"], depthCm: 1.5,
  how: "The bodice hem laps the base's waistband by 1 cm; four hidden no. 2 snaps (balls on the bodice facing, sockets 1.5 cm below the waistband's top edge) at CF, CB and both front princess lines hold it.",
};

// How each base garment adjusts (all reversible-friendly: finished on both faces).
export const ADJUSTERS = {
  "waist-tabs": {
    name: "Side button-tab adjusters",
    how: "A tab at each side of the waistband buttons at one of three positions, 2.5 cm apart; each side takes in up to 5 cm.",
    takesInCm: 10, positions: 3, spacingCm: 2.5,
  },
  "side-lacing": {
    name: "Side lacing",
    how: "Each side seam is an eyelet strip laced with a ribbon over a fabric underlay; each side closes from a 5 cm gap to edge-to-edge.",
    takesInCm: 10, eyeletSpacingCm: 2.5,
  },
};

// Module kinds in the standard. A module either is a BASE (fits the body) or an
// EXTENSION (attaches at a join). Bases carry adjusters; extensions carry joins only.
export const MODULE_KINDS = {
  // v0.2: a skirt or shorts base may be cut with a finished lip hem: both layers run hemLipCm past
  // the hem zip and are bagged separately (range in cm).
  "skirt-base":   { role: "base", joins: ["skirt-length"], adjusters: ["waist-tabs"], hemLipCm: [0, 4] },
  "skirt-length": { role: "extension", attachesAt: "skirt-length", lengths: ["knee", "midi", "maxi"], shapes: ["straight", "a-line", "flared"] },
  "shorts-base":  { role: "base", joins: ["trouser-leg"], adjusters: ["waist-tabs"], hemLipCm: [0, 4] },
  "trouser-leg":  { role: "extension", attachesAt: "trouser-leg", lengths: ["knee", "ankle"], shapes: ["straight", "wide", "flared", "balloon"] },
  "bodice":       { role: "base", joins: ["sleeve"], adjusters: ["side-lacing"], necklines: ["square", "boat", "high", "v"] },
  "sleeve":       { role: "extension", attachesAt: "sleeve", lengths: ["elbow", "wrist"], shapes: ["straight", "bell", "bishop", "puff"] },
};

/** The band that fits a body: the smallest band whose top is >= every given girth.
 *  The garment is then taken in by (band top - girth) on each girth, which must stay
 *  within ADJUST_RANGE_CM; if one girth needs more, say so (made to measure fits). */
export function bandFor(m) {
  const keys = ["bust", "waist", "hip"].filter((k) => typeof m[k] === "number");
  if (!keys.length) return { ok: false, reason: "Give at least one of bust, waist or hip." };
  const band = FIT_BANDS.find((b) => keys.every((k) => m[k] <= b[k][1]));
  if (!band) return { ok: false, reason: "These measurements are larger than band F. Choose made to measure." };
  const fit = bandFit(band, m);
  const tooLoose = keys.filter((k) => fit.takeInCm[k] > ADJUST_RANGE_CM);
  return {
    ok: true, band: band.id, uk: band.uk, ...fit,
    note: tooLoose.length
      ? `Band ${band.id} fits your ${keys.filter((k) => !tooLoose.includes(k)).join(" and ")}, but would stay loose on your ${tooLoose.join(" and ")} even fully taken in. Made to measure will fit better.`
      : null,
  };
}

/** How a band's garment sits on a body: take-in needed per girth and room left. */
export function bandFit(band, m) {
  const out = { takeInCm: {}, roomToGrowCm: {}, roomToShrinkCm: {} };
  for (const k of ["bust", "waist", "hip"]) {
    if (typeof m[k] !== "number") continue;
    const takeIn = band[k][1] - m[k];
    out.takeInCm[k] = round1(takeIn);
    out.roomToGrowCm[k] = round1(Math.max(0, takeIn));
    out.roomToShrinkCm[k] = round1(Math.max(0, ADJUST_RANGE_CM - takeIn));
  }
  return out;
}

/** Drafting girths for made to measure: your measurement + half the adjust range. */
export function madeToMeasureGirths(m) {
  const half = ADJUST_RANGE_CM / 2;
  const out = {};
  for (const k of ["bust", "waist", "hip"]) if (typeof m[k] === "number") out[k] = m[k] + half;
  return out;
}

/** Two modules can join when they name the same join and the same band. a, b = { join, band }.
 *  A refusal carries a canonical code: "place" (different joins) or "band". */
export function canJoin(a, b) {
  if (!a || !b) return { ok: false, reason: "Two modules are needed." };
  const join = a.join || b.join;
  if (!join || a.join !== b.join) return { ok: false, code: "place", reason: "These pieces attach at different places." };
  if (a.band !== b.band) return { ok: false, code: "band", reason: `Band ${a.band} and band ${b.band} join circumferences differ (${joinCircumference(join, a.band)} vs ${joinCircumference(join, b.band)} cm).` };
  return { ok: true, circumferenceCm: joinCircumference(join, a.band) };
}

/** Does a module of this kind carry this join (a base provides it, an extension attaches at it)? */
export function carriesJoin(kind, join) {
  const spec = MODULE_KINDS[kind];
  if (!spec) return false;
  return (spec.joins || []).includes(join) || spec.attachesAt === join;
}

export function joinCircumference(joinId, bandId) {
  const band = FIT_BANDS.find((b) => b.id === bandId);
  const join = JOINS[joinId];
  return band && join ? join.circumferenceForBand(band) : null;
}

/** Fill in measurements that were not given, from DERIVED proportions. */
export function completeMeasurements(m) {
  const out = { ...m };
  const derivedKeys = [];
  for (const [k, f] of Object.entries(DERIVED)) {
    if (typeof out[k] !== "number") {
      const needs = f.toString();
      if ((needs.includes("m.bust") && typeof out.bust !== "number") || (needs.includes("m.hip") && typeof out.hip !== "number") || (needs.includes("m.height") && typeof out.height !== "number")) continue;
      out[k] = round1(f(out));
      derivedKeys.push(k);
    }
  }
  return { measurements: out, derived: derivedKeys };
}

function round1(n) { return Math.round(n * 10) / 10; }
