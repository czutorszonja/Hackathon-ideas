/**
 * Join facts: what the studio may say about a piece's join, and about a base and an extension
 * together, earned from the pattern rather than assumed.
 *
 * The Fit Standard (js/standard.js, JOIN_INTERFACE) says how both sides of a join are cut and
 * finished. The drafters (js/garments) cut their join edges to it. This module measures the join
 * edge back on the stitching line of the finished pattern pieces and compares it with the standard,
 * so that each piece earns one of the JOIN_CLAIMS:
 *
 *   measured   the pattern is drafted here and its join edge measures the band's standard length
 *              within the interface tolerance (the pieces, as cut, fit the zip);
 *   drafted    the pattern is drafted here to the standard, but the join edge could not be measured
 *              back (or measured off: then `warning` says by how much);
 *   simulated  the preview shows the piece joined, and that is all: its pattern is a 3D concept.
 *
 * The standard also names things a pattern may or may not have: a lip on the base over the zip, a
 * plain band below the join, a designed ease in a set-in crown. Those are read from each draft (what
 * its own pattern cuts), never repeated from the standard as if every piece had them.
 *
 * No claim here says a join has been sewn and worn. That is the maker's toile, and the wording
 * says so (NOT_SEWN). Pure functions, no DOM; the app, the marketplace and the agents read them.
 *
 * It also reads every fastening of an outfit from its drafts (fasteningsIn): the one list that the
 * page's shopping list and the tech pack's bill of materials are both worded from.
 */
import * as S from "./standard.js";

export const NOT_SEWN = "Not sewn and tested: a toile (a test garment) does that.";

export const CLAIM_WORDS = Object.freeze({
  measured: "pattern measured",
  drafted: "pattern drafted",
  simulated: "3D concept",
});

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const fmt = (v) => String(r1(v)).replace(/\.0$/, "");
const SLIT_AT = { cf: "centre-front", cb: "centre-back", right: "right side" };

/**
 * Length in cm of the piece's edge named `edge`, on the stitching line (the net outline, not the
 * cut line). Two drafters' conventions are read: a tag per outline segment (`edgeTags`, the skirts and
 * the shorts) and a map of named index ranges into the outline (`edges`, the bodices and the sleeves).
 * 0 when the piece has no such edge.
 */
export function edgeCm(piece, edge) {
  if (!piece || !Array.isArray(piece.outline) || piece.outline.length < 2) return 0;
  const o = piece.outline, n = o.length;
  let L = 0;
  if (Array.isArray(piece.edgeTags)) {
    for (let i = 0; i < n; i++) if (piece.edgeTags[i] === edge) L += dist(o[i], o[(i + 1) % n]);
    return L;
  }
  const range = piece.edges && !Array.isArray(piece.edges) ? piece.edges[edge] : null;
  if (!Array.isArray(range) || range.length < 2) return 0;
  let [a, b] = range;
  if (b < a) b += n;
  for (let i = a; i < b; i++) L += dist(o[i % n], o[(i + 1) % n]);
  return L;
}

/** Pleat and dart intake on the edge, closed: cloth the edge gives up before it meets the zip. */
function intakeCm(piece, edge) {
  let L = 0;
  for (const d of piece.darts || []) if (d.edge === edge) L += d.cap ? dist(d.legs[0], d.cap) + dist(d.cap, d.legs[1]) : d.intakeCm || 0;
  for (const p of piece.pleats || []) if (Array.isArray(p.edges) && p.edges.includes(edge)) L += p.intakeCm || 0;
  return L;
}

/**
 * The pattern's join edge as it meets the zip, in cm: the finished 'join' edge of every piece that
 * has one, doubled for a piece cut on the fold, times its copies, divided by the join's count (the
 * two sleeves, the two legs). null when no piece carries a join edge (a 3D concept, or a piece whose
 * drafter does not tag it).
 */
export function patternJoinCm(draft, join) {
  const j = (draft && draft.joins || []).find((x) => x.join === join);
  if (!j || !Array.isArray(draft.pieces)) return null;
  // a gathered top (skirt.js folds 'gathered') is cut gatherRatio times the join and drawn up into it;
  // a drafter that gathers another edge (the balloon leg's hem into its band) says so in gatheredEdge
  const sm = draft.summary || {};
  const g = sm.gatherRatio > 1 && sm.gatheredEdge === "join" ? sm.gatherRatio : 1;
  let total = 0, found = false;
  for (const pc of draft.pieces) {
    if (pc.head) continue; // a sleeve with its own head is measured round its crown (headCrownCm)
    const L = edgeCm(pc, "join");
    if (L <= 0) continue;
    found = true;
    total += (L / g - intakeCm(pc, "join")) * (pc.onFold ? 2 : 1) * (pc.copies || 1);
  }
  return found ? total / (j.count || 1) : null;
}

/**
 * Where the seams fall round a join. The pattern's join edge as it meets the zip, split by the pieces
 * that carry it: `frontCm` is the edge from the zip start round the front to the opposite seam,
 * `backCm` the way back, for one join (one leg). null where the pieces do not split into a front and
 * a back (a one-piece sleeve, a 3D concept), and then nothing is said about the seams.
 */
export function joinSharesCm(draft, join) {
  const j = (draft && draft.joins || []).find((x) => x.join === join);
  if (!j || !Array.isArray(draft.pieces)) return null;
  const sm = draft.summary || {};
  const g = sm.gatherRatio > 1 && sm.gatheredEdge === "join" ? sm.gatherRatio : 1;
  const out = { front: 0, back: 0 };
  for (const pc of draft.pieces) {
    const L = edgeCm(pc, "join");
    if (L <= 0) continue;
    const id = String(pc.id || pc.name || "").toLowerCase();
    const role = /(^|[^a-z])front/.test(id) ? "front" : /(^|[^a-z])back/.test(id) ? "back" : null;
    if (!role) return null; // a piece that is neither: no seam to place
    out[role] += (L / g - intakeCm(pc, "join")) * (pc.onFold ? 2 : 1) * (pc.copies || 1);
  }
  if (!(out.front > 0 && out.back > 0)) return null;
  const n = j.count || 1;
  return { frontCm: r2(out.front / n), backCm: r2(out.back / n) };
}

/** The interface contract for one join in one band: the numbers and finishes both sides are cut to. */
export function joinContract(join, band) {
  const J = S.JOINS[join];
  if (!J) return null;
  const I = S.JOIN_INTERFACE[join] || {};
  const Cm = S.JOIN_INTERFACE.common;
  const circ = band && S.FIT_BANDS.some((b) => b.id === band) ? S.joinCircumference(join, band) : null;
  // lipStandardCm and plainCm are what the standard offers and recommends; what a piece's own pattern
  // cuts is on its side facts (lapCm, gatheredIntoJoin)
  return {
    join, name: J.name, band: band || null, circumferenceCm: circ, zipLengthCm: circ, fastening: J.fastening,
    start: I.start || null, opposite: I.opposite || null, lipStandardCm: I.lapCm || null, lap: I.lap || null, plainCm: Cm.plainCm, plain: "recommended",
    toleranceCm: Cm.toleranceCm, seamToleranceCm: Cm.seamToleranceCm, seamAllowanceCm: Cm.seamAllowanceCm, notches: Cm.notches.slice(), tape: Cm.tape,
  };
}

/**
 * One side of a join on a drafted piece: the contract for its band, the claim it earns, the measured
 * edge and a plain statement. null when the draft has no such join.
 */
export function joinSideFacts(draft, join) {
  const j = (draft && draft.joins || []).find((x) => x.join === join);
  if (!j) return null;
  const band = j.band || draft.band || null;
  const contract = joinContract(join, band);
  if (!contract) return null;
  const target = j.circumferenceCm ?? contract.circumferenceCm;
  const sm = draft.summary || {};
  const armhole = join === "sleeve" ? armholeFacts(draft) : null;
  if (armhole) return armholeSide(draft, j, contract, armhole);
  const simulated = draft.patternStatus === "concept";
  const measuredCm = simulated ? null : patternJoinCm(draft, join);
  // what this pattern cuts at the join: a lip on the base over the zip (a skirt or shorts base cut with a
  // lip hem has one), and whether an extension's top is gathered straight into the join
  const lapCm = j.side === "provides" && sm.hemLipCm > 0 ? sm.hemLipCm : null;
  const gatheredIntoJoin = sm.gatherRatio > 1 && sm.gatheredEdge === "join";
  // where the seam opposite the zip start falls on this pattern (null: a one-piece sleeve, a concept)
  const shares = simulated || !contract.opposite ? null : joinSharesCm(draft, join);
  const offCm = measuredCm == null || target == null ? null : measuredCm - target;
  // a slit in a base's hem, anywhere but at the seam where the zip opens, cuts across the zip: the edge may
  // measure the standard and the zip still cannot run round it (a vent in a lip hem stops at the zip: garments/skirt.js)
  const cutAcross = j.side === "provides" && !simulated ? (sm.slits || []).find((x) => x && !x.inLip && !String(contract.start || "").startsWith(`${x.at} `)) : null;
  const within = offCm != null && Math.abs(offCm) <= contract.toleranceCm + 1e-9 && !cutAcross;
  const claim = simulated ? "simulated" : within ? "measured" : "drafted";
  const warning = cutAcross
    ? `its ${SLIT_AT[cutAcross.at] || cutAcross.at} slit cuts across the hem zip, which opens at the ${contract.start}: a length cannot zip on all the way round`
    : !simulated && offCm != null && !within
    ? `the join edge measures ${fmt(measuredCm)} cm, ${fmt(Math.abs(offCm))} cm ${offCm > 0 ? "over" : "under"} the standard` : null;
  const bandWords = band ? `band-${band} ` : "";
  const statement = simulated
    ? `Shown joined in the preview only: this piece’s pattern is a 3D concept, so nothing about its ${contract.name.toLowerCase()} is validated.`
    : within
      ? `Pattern drafted here: its ${contract.name.toLowerCase()} edge measures ${fmt(measuredCm)} cm on the stitching line, the ${bandWords}standard (${fmt(target)} cm) within ${fmt(contract.toleranceCm)} cm.`
      : `Pattern drafted here to the ${bandWords}${contract.name.toLowerCase()}, ${fmt(target)} cm${warning ? `; ${warning}` : "; its join edge is not measured back"}.`;
  const gatherWords = gatheredIntoJoin && !simulated ? " Its top is gathered straight into the join, so there is no plain band below the zip." : "";
  return {
    ...contract, circumferenceCm: target, zipLengthCm: target, side: j.side, claim, claimWords: CLAIM_WORDS[claim],
    measuredCm: measuredCm == null ? null : r1(measuredCm), offCm: offCm == null ? null : r2(offCm), warning,
    lapCm, ...(gatheredIntoJoin ? { gatheredIntoJoin: true } : {}), ...(cutAcross ? { cutAcross: cutAcross.at } : {}),
    ...(shares ? { toOppositeCm: shares.frontCm, backCm: shares.backCm } : {}),
    statement: statement + gatherWords,
  };
}

/**
 * One side of a sleeve that comes off at the armhole (garments/mini.js): the top is measured round its armhole, the
 * sleeve round the crown of its own head. There is no other edge between the two.
 */
function armholeSide(draft, j, contract, a) {
  const top = draft.kind === "bodice", mini = !top && !!draft.shape3d.mini, tol = contract.toleranceCm;
  const simulated = draft.patternStatus === "concept" && !mini; // (a mini sleeve is the top's own head: a drafted piece, whatever its design rules say)
  const measuredCm = simulated ? null : top ? a.armholeCm : a.crownCm;
  // a top: against the one armhole of its size; a sleeve: its crown against the armhole and the designed ease
  const offCm = simulated ? null : top ? (a.standardCm ? a.armholeCm - a.standardCm : null) : a.crownOffCm ?? (a.setIn ? null : 0);
  const within = offCm != null && Math.abs(offCm) <= tol + 1e-9;
  const claim = simulated ? "simulated" : within || (top && !a.standardCm) ? "measured" : "drafted";
  const upper = a.setIn ? "" : "upper ", ease = a.setIn ? ` (${fmt(a.easeCm)} cm of ease, as designed for a set-in sleeve head)` : ", the underarm open";
  const crownOff = a.crownOffCm != null && Math.abs(a.crownOffCm) > tol ? `; the crown measures ${fmt(Math.abs(a.crownOffCm))} cm ${a.crownOffCm > 0 ? "over" : "under"} that` : "";
  const warning = simulated || within ? null
    : top ? (a.standardCm ? `the armhole is ${fmt(Math.abs(offCm))} cm ${offCm > 0 ? "over" : "under"} the ${fmt(a.standardCm)} cm of its size` : null) : crownOff.slice(2) || null;
  const toile = " A fitting prototype: whoever sews it checks the armhole, the ease and the fastening on a toile.";
  const statement = simulated ? "Shown joined in the preview only: this piece’s pattern is a 3D concept, so nothing about its armhole is validated."
    : top ? `Pattern drafted here: its ${upper}armhole measures ${fmt(a.armholeCm)} cm on the stitching line${within ? ", the one armhole all tops of this size are cut to, so the crown of a sleeve of this size is the right length for any of them"
      : `, its own${a.standardCm ? ` (${warning})` : a.setIn && draft.cut?.body?.fit === "oversized" ? " (an oversized top’s shoulder drops)" : ""}: a sleeve is cut with this top to fit it`}. A sleeve zips in there with its own head${a.crownCm == null ? "" : `: crown ${fmt(a.crownCm)} cm${ease}${crownOff}`}.${toile}`
      : `${mini ? "Pattern drafted here: the sleeve head alone, finished at its lower edge" : /^sleeve-head/.test(headOf(draft)?.id) ? "Pattern drafted here: the puff is gathered into its own sleeve head" : "Pattern drafted here: a sleeve cut in one piece with its own head"}. Its crown measures ${fmt(a.crownCm)} cm on the stitching line${a.armholeCm ? `, for the ${fmt(a.armholeCm)} cm ${upper}armhole${ease}${crownOff}` : ""}, and zips in at the armhole.`;
  return {
    ...contract, circumferenceCm: a.armholeCm, zipLengthCm: a.armholeCm, start: contract.start, side: j.side, claim, claimWords: CLAIM_WORDS[claim],
    measuredCm: measuredCm == null ? null : r1(measuredCm), offCm: offCm == null ? null : r2(offCm), warning, lapCm: null,
    armhole: a, fastenedAt: "armhole", armholeZipCm: a.armholeCm ?? null, statement,
  };
}

/**
 * The armhole of a top whose sleeves come off, and the crown that zips into it. From a top: its armhole as sewn, the
 * one armhole of its size (standardCm; null where the top keeps its own) and the crown with its designed ease; from a
 * sleeve: the crown as measured on its own head. null where the sleeve join is a line round the arm (a cap sleeve).
 */
export function armholeFacts(draft) {
  if (!draft || !draft.shape3d) return null;
  if (!draft.shape3d.detachable && !(draft.kind === "sleeve" && draft.shape3d.mini)) return null;
  const sm = draft.summary || {};
  // setIn: the crown goes all round the armhole with a designed ease (bodice.js DESIGN.set.crownEaseCm),
  // so crown - armhole - ease can be checked. Otherwise (a cap crown) the crown is sewn into the
  // upper armhole only: crown - armhole is open underarm edge, and no ease is claimed.
  const shape = (armholeCm, crownCm, mode, designedEaseCm, more) => {
    const setIn = mode === "set" && designedEaseCm != null;
    const both = armholeCm > 0 && crownCm != null;
    return {
      armholeCm: armholeCm ?? null, crownCm, mode: mode || null, setIn,
      easeCm: setIn ? designedEaseCm : null,
      ...(setIn && both ? { crownOffCm: r2(crownCm - armholeCm - designedEaseCm) } : {}),
      ...(!setIn && both ? { openCm: r1(crownCm - armholeCm) } : {}),
      ...more,
    };
  };
  if (draft.kind === "bodice") {
    if (!(sm.armholeSewnCm > 0)) return null;
    return shape(sm.armholeSewnCm, sm.capCrownMeasuredCm ?? sm.capCrownCm ?? null, sm.capMode, sm.capCrownEaseCm ?? null, { standardCm: sm.armholeStandardCm ?? null, measured: sm.capCrownMeasuredCm != null });
  }
  const head = (draft.pieces || []).find((pc) => pc.head && pc.edges && !Array.isArray(pc.edges));
  if (!head) return null;
  return shape(sm.armholeCm ?? null, r1(crownCm(head)), sm.capMode, sm.crownEaseCm ?? null, { designedCrownCm: sm.crownCm ?? sm.capCrownCm ?? null, measured: true });
}
/** Round the crown of a sleeve head, on the stitching line. */
export const crownCm = (piece) => Object.keys(piece.edges || {}).filter((n) => /^crown/.test(n)).reduce((t, n) => t + edgeCm(piece, n), 0);
/** The piece of a sleeve that carries its head (the sleeve itself, the head a puff is gathered into, or a mini sleeve); null for a sleeve cut to a line round the arm. */
export const headOf = (draft) => (draft.pieces || []).find((p) => p.head) || null;

const RANK = { measured: 0, drafted: 1, simulated: 2 };

/**
 * A base and an extension together: do their join edges meet? `ok` says whether the two standard
 * circumferences agree within the interface tolerance (a made-to-measure piece can sit in another
 * band than the base, and then they do not). The pair's claim is the weaker of the two sides'.
 */
export function pairFacts(baseDraft, extDraft) {
  const ext = (extDraft && extDraft.joins || []).find((x) => x.side === "attaches");
  if (!ext) return { ok: false, reason: "The second piece attaches to nothing: it has no join of its own." };
  const B = joinSideFacts(baseDraft, ext.join);
  if (!B || B.side !== "provides") return { ok: false, join: ext.join, reason: `The base has no ${S.JOINS[ext.join].name.toLowerCase()}.` };
  const E = joinSideFacts(extDraft, ext.join);
  const gapCm = r2(E.circumferenceCm - B.circumferenceCm);
  // a sleeve with its own head: the crown as measured on the sleeve
  // must meet the top's armhole plus the ease the top was designed with (not an ease read back from the crown)
  const crownGapCm = B.armhole && E.armhole && B.armhole.setIn && B.armhole.armholeCm && E.armhole.crownCm != null
    ? r2(E.armhole.crownCm - B.armhole.armholeCm - B.armhole.easeCm) : null;
  const ok = (crownGapCm != null || Math.abs(gapCm) <= B.toleranceCm + 1e-9) && (crownGapCm == null || Math.abs(crownGapCm) <= B.toleranceCm + 1e-9);
  // do the seams meet? From the zip start round the front to the opposite seam, on both patterns. Two
  // edges of one length can still put that seam in different places; the zip closes and the far seam of
  // the extension sits off the base's. null where either side has no such seam to measure.
  const seamGapCm = ok && B.toOppositeCm != null && E.toOppositeCm != null ? r2(E.toOppositeCm - B.toOppositeCm) : null;
  const seamsMeet = seamGapCm == null ? null : Math.abs(seamGapCm) <= B.seamToleranceCm + 1e-9;
  const sides = [B.claim, E.claim].sort((a, b) => RANK[b] - RANK[a])[0];
  // a pair whose seams are measured apart has not earned "measured", whatever its two edges say
  const claim = seamsMeet === false && sides === "measured" ? "drafted" : sides;
  const bands = B.band === E.band ? `band ${B.band}` : `bands ${B.band} and ${E.band}`;
  const reason = ok ? null
    : crownGapCm == null
      ? `The ${B.name.toLowerCase()} edges differ by ${fmt(Math.abs(gapCm))} cm (${bands}: ${fmt(B.circumferenceCm)} and ${fmt(E.circumferenceCm)} cm): the zip halves would not meet.`
      : `The sleeve head’s crown (${fmt(E.armhole.crownCm)} cm) is ${fmt(Math.abs(crownGapCm))} cm ${crownGapCm > 0 ? "more" : "less"} than the armhole and its designed ease (${fmt(B.armhole.armholeCm)} + ${fmt(B.armhole.easeCm)} cm).`;
  // a sleeve with its own head: the one zip between the two is at the armhole
  const atArmhole = ok && B.armhole && E.armhole;
  const armholeWords = !atArmhole ? ""
    : B.armhole.setIn && E.armhole.crownCm != null
      ? ` Armhole ${fmt(B.armhole.armholeCm)} cm, crown ${fmt(E.armhole.crownCm)} cm, ${fmt(B.armhole.easeCm)} cm of ease.`
      : ` Upper armhole ${fmt(B.armhole.armholeCm)} cm, the underarm open.`;
  const lead = atArmhole
    ? `${B.name}, ${bands}: one ${fmt(B.armhole.armholeCm)} cm ${B.fastening}, round the armhole. The sleeve has its own head.`
    : `${B.name}, ${bands}: one ${fmt(B.zipLengthCm)} cm ${B.fastening}.`;
  const lipWords = atArmhole ? "" : B.lapCm ? `The base’s ${fmt(B.lapCm)} cm lip laps the zip. ` : "The zip tape lies between the two layers at the base’s hem; this pattern cuts no lip. ";
  const seamWords = seamsMeet == null ? ""
    : seamsMeet ? ` The seams meet: from the ${B.start} to the ${B.opposite} is ${fmt(B.toOppositeCm)} cm on both.`
      : ` The zip closes, but the seams do not meet: from the ${B.start} to the ${B.opposite} is ${fmt(B.toOppositeCm)} cm on the base and ${fmt(E.toOppositeCm)} cm on the piece, so that seam would sit ${fmt(Math.abs(seamGapCm))} cm off.`;
  const statement = ok
    ? `${lead} ${seamsMeet === false ? "Both patterns are drafted here and their join edges are the standard's length."
      : claim === "measured" ? atArmhole ? "Both patterns are drafted here and measured back on the stitching line." : `Both patterns are drafted here and their join edges measure the standard within ${fmt(B.toleranceCm)} cm.`
      : B.cutAcross ? `Both patterns are drafted here, but on the base ${B.warning}.`
      : claim === "drafted" ? atArmhole ? "Both patterns are drafted here, the sleeve to this top’s own armhole." : "Both patterns are drafted here to the standard; one join edge is not measured back."
        : "One of the two is a 3D concept, so the pair is shown joined in the preview only."}${seamWords}${armholeWords} ${lipWords}${NOT_SEWN}`
    : `${reason} ${NOT_SEWN}`;
  return { ok, join: ext.join, name: B.name, bands: [B.band, E.band], baseCm: B.circumferenceCm, extCm: E.circumferenceCm, gapCm, ...(crownGapCm != null ? { crownGapCm } : {}), ...(seamsMeet != null ? { seamsMeet, seamGapCm } : {}), toleranceCm: B.toleranceCm, claim, claimWords: CLAIM_WORDS[claim], base: B, ext: E, reason, statement };
}

/** The claims a listing may carry, as words for a row: "pattern measured · zips onto band-B shorts". */
export function claimLine(facts) {
  if (!facts) return "";
  // a sleeve with its own head, and the top it zips into
  if (facts.fastenedAt === "armhole" && facts.armholeZipCm) return `${facts.claimWords} · ${facts.side === "provides" ? "sleeves zip in at the armhole" : "zips in at the armhole"}, ${fmt(facts.armholeZipCm)} cm`;
  const what = facts.side === "provides" ? `${facts.name.toLowerCase()} provided` : `zips onto a band-${facts.band} ${facts.name.toLowerCase()}`;
  return `${facts.claimWords} · ${what}, ${fmt(facts.zipLengthCm)} cm`;
}

// ---------- the fastenings of an outfit ----------

/** A piece by its plain name: "skirt-base/front" and "front-left" are both a front. */
export const partOf = (id) => String(id).split("/").pop().replace(/-(left|right)$/, "");
/** The first piece of a draft with one of these plain names. */
export const piece = (d, ...names) => (d.pieces || []).find((p) => names.includes(partOf(p.id)));
export const adjuster = (d, id) => (d.adjusters || []).find((a) => a.id === id);

/** The zip a top opens with: at the front or the back, as long as the edge it is set into, its collar with it. */
export function openingOf(draft) {
  const p = draft.kind === "bodice" && (draft.pieces || []).find((q) => (q.guides || []).some((g) => g.kind === "zip"));
  if (!p) return null;
  const collar = draft.pieces.find((q) => q.edges && !Array.isArray(q.edges) && q.edges.opening);
  return { at: partOf(p.id) === "back" ? "centre back" : "centre front", piece: p, cm: edgeCm(p, "centre") + (collar ? edgeCm(collar, "opening") : 0) };
}

/**
 * How many zips a join of a draft takes. A one-sided sleeve (sleeve.sides left or right) is one
 * sleeve, so one zip (critique 13); a one-shoulder bodice without armlets carries one sleeve join,
 * and a bare-shouldered bodice without armlets carries none.
 */
export function joinCount(d, j) {
  const c = d.cut;
  if (c && d.kind === "sleeve" && j.join === "sleeve" && c.sleeve && (c.sleeve.sides === "left" || c.sleeve.sides === "right")) return 1;
  if (c && d.kind === "bodice" && j.join === "sleeve" && j.side === "provides" && c.shoulder && !c.shoulder.armlets) {
    const bare = c.shoulder.style === "none" || (c.neck && ["halter", "strapless"].includes(c.neck.style));
    if (bare) return 0;
    if (c.asym && c.asym.side !== "none" && c.asym.strapless) return 1;
  }
  return j.count || 1;
}

const marksOf = (p, type) => (p.marks || []).filter((m) => m.type === type);
/** The eyelets marked along each laced edge of these pieces; a piece cut whole is laced at both its sides. */
function lacedEdges(pieces) {
  return pieces.flatMap((p) => {
    const xs = marksOf(p, "eyelet").map((m) => m.at[0]), n = xs.length;
    if (!n || !p.cutSingle) return n ? Array(p.onFold ? 2 : p.copies || 1).fill(n) : [];
    const left = edgeCm(p, "side-left") > 0 ? xs.filter((x) => 2 * x < Math.min(...xs) + Math.max(...xs)).length : 0;
    return left ? [left, n - left] : [n];
  });
}
const sum = (xs) => xs.reduce((t, x) => t + x, 0);
const isCap = (p) => partOf(p.id) === "cap-sleeve";
/** All the eyelets marked on a draft, and those of a sleeve head's underarm edges (on the top, or on the sleeve that has it), laced with the sides. */
export const eyeletsOf = (d) => sum(lacedEdges(d.pieces || []));
export const capEyelets = (d) => sum(lacedEdges((d.pieces || []).filter((p) => isCap(p) || p.head)));

/** The side lacing of a top: its eyelets, how many on each edge (null where the two sides differ) and the two laces. */
function lacingOf(d, drafts) {
  const a = adjuster(d, "side-lacing");
  if (!a) return null;
  const edges = lacedEdges(d.pieces.filter((p) => !isCap(p))), most = Math.max(...edges);
  const underarm = capEyelets(d) || sum(drafts.filter((q) => q.kind === "sleeve").map(capEyelets));
  // zigzag through the eyelets of the longer side at the widest gap, and enough to tie (the drafter's own rule, rounded up to 10 cm)
  const laceCm = Math.ceil((2 * most * Math.hypot(a.spacingCm, a.maxGapPerSideCm + 2.4) + 60) / 10) * 10;
  return { sides: sum(edges), perEdge: edges.every((n) => n === most) ? most : null, underarm, spacingCm: a.spacingCm, laces: 2, laceCm };
}

/**
 * Every fastening of an outfit, read from its drafts, one draft after another. The page's shopping list (js/app.js
 * kitFor) and the tech pack's bill of materials (js/tech-pack.js fasteningsOf) are both worded from this list, so the
 * two cannot disagree. [{what, at, count, draft, ...}]: `count` is how many to buy, `cm` how long one is.
 *
 *   zip      at "opening" (side: centre front or back), "armhole" (a sleeve zips in there with its own head),
 *            "join" (the standard join: join, name, side), "seat" (centre back of a base), "ankle";
 *            `no` is its size, `mate` the draft with its other half, null when that piece is not in the outfit
 *   eyelets  at "sides", with their laces (lacingOf)
 *   buttons  at "tabs", "waistband" or "band" (mm across); a link button is two, one on each face
 *   snaps    at "wrap", "hem", "armlet" or "lap"; ring at "wrap"; hook at "neck"; boning at "top edge"
 */
export function fasteningsIn(drafts) {
  const out = [], joinsOf = (q) => q.joins || [];
  const headed = drafts.find((q) => q.kind === "sleeve" && headOf(q)) || null;
  for (const d of drafts) {
    if (!(d.pieces || []).length) continue;
    const s = d.summary || {}, open = openingOf(d), lace = lacingOf(d, drafts), band = piece(d, "band");
    const add = (what, at, count, more = {}) => { if (count > 0) out.push({ what, at, count, draft: d, ...more }); };
    if (open) add("zip", "opening", 1, { side: open.at, cm: open.cm });
    for (const j of joinsOf(d)) {
      const n = joinCount(d, j), no = (/no\. \d+/.exec(j.fastening || "") || [j.join === "sleeve" ? "no. 3" : ""])[0], cm = j.zipLengthCm;
      const mate = drafts.find((q) => q !== d && joinsOf(q).some((k) => k.join === j.join && k.side !== j.side && joinCount(q, k) > 0)) || null;
      // sleeves that come off at the armhole: one zip there, listed with the top, or with the sleeves on their own
      if (j.join === "sleeve" && d.shape3d && (d.shape3d.detachable || d === headed)) { if (j.side === "provides" || !mate) add("zip", "armhole", n, { side: j.side, cm: s.armholeSewnCm || s.armholeCm, no, mate: j.side === "provides" ? headed : null }); }
      else if (j.side === "provides" || !mate) add("zip", "join", n, { join: j.join, name: S.JOINS[j.join].name, side: j.side, cm, no, mate });
    }
    if (s.cbZipCm > 0) { add("zip", "seat", 1, { cm: s.cbZipCm }); add("buttons", "waistband", 2, { mm: 18 }); }
    if (s.ankleZipCm > 0) add("zip", "ankle", 2, { cm: s.ankleZipCm });
    if (lace) add("eyelets", "sides", lace.sides + lace.underarm, lace);
    if (adjuster(d, "waist-tabs")) add("buttons", "tabs", 4, { mm: 18 });
    if (band) add("buttons", "band", 2 * marksOf(band, "button").length * (band.copies || 1), { mm: 15 });
    const bones = d.pieces.flatMap((p) => (p.guides || []).filter((g) => g.kind === "boning").map((g) => sum(g.points.slice(1).map((q, i) => dist(q, g.points[i]))) * (p.cutSingle ? 1 : 2)));
    if (bones.length) add("boning", "top edge", 1, { cm: sum(bones) });
    if (s.wrap && s.wrap.fasten === "snaps") add("snaps", "wrap", 2);
    if (s.wrap && piece(d, "ring-tab")) add("ring", "wrap", 1, { cm: 3 });
    // both halves of a snap are marked on a piece that closes on itself
    if (!s.wrap && d.kind !== "bodice") add("snaps", "hem", sum(d.pieces.map((p) => Math.ceil(marksOf(p, "snap").length / 2) * (p.copies || 1))));
    add("snaps", "armlet", sum(d.pieces.filter((p) => partOf(p.id) === "armlet").map((p) => p.copies || 1)));
    if (d.shape3d && d.shape3d.lap && drafts.some((q) => /-base$/.test(q.kind))) add("snaps", "lap", d.shape3d.lap.snaps, { no: "no. 2" });
    if ((d.notes || []).some((n) => /close it at the neck with a hook/.test(n))) add("hook", "neck", 1);
  }
  return out;
}
