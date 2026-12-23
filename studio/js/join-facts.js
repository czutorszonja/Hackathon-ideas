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
 * No claim here says a join has been sewn and worn. That is the maker's toile, and the wording
 * says so (NOT_SEWN). Pure functions, no DOM; the app, the marketplace and the agents read them.
 */
import * as S from "./standard.js";

export const NOT_SEWN = "Not sewn and tested: the maker’s toile does that.";

export const CLAIM_WORDS = Object.freeze({
  measured: "pattern measured",
  drafted: "pattern drafted",
  simulated: "3D concept",
});

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r1 = (v) => Math.round(v * 10) / 10;
const r2 = (v) => Math.round(v * 100) / 100;
const fmt = (v) => String(r1(v)).replace(/\.0$/, "");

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
    if (pc.carried) continue; // another module's piece travelling with this one (a top's sleeve head)
    const L = edgeCm(pc, "join");
    if (L <= 0) continue;
    found = true;
    total += (L / g - intakeCm(pc, "join")) * (pc.onFold ? 2 : 1) * (pc.copies || 1);
  }
  return found ? total / (j.count || 1) : null;
}

/** The interface contract for one join in one band: the numbers and finishes both sides are cut to. */
export function joinContract(join, band) {
  const J = S.JOINS[join];
  if (!J) return null;
  const I = S.JOIN_INTERFACE[join] || {};
  const Cm = S.JOIN_INTERFACE.common;
  const circ = band && S.FIT_BANDS.some((b) => b.id === band) ? S.joinCircumference(join, band) : null;
  return {
    join, name: J.name, band: band || null, circumferenceCm: circ, zipLengthCm: circ, fastening: J.fastening,
    start: I.start || null, lapCm: I.lapCm ?? null, lap: I.lap || null, plainCm: Cm.plainCm,
    toleranceCm: Cm.toleranceCm, seamAllowanceCm: Cm.seamAllowanceCm, notches: Cm.notches.slice(), tape: Cm.tape,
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
  const simulated = draft.patternStatus === "concept";
  const armhole = join === "sleeve" ? armholeFacts(draft) : null;
  // a detachable top's sleeve join is its own cap's lower edge, measured before the cap went to the sleeves
  const own = patternJoinCm(draft, join);
  const measuredCm = simulated ? null : own != null ? own : armhole && draft.kind === "bodice" && draft.summary.capJoinMeasuredCm != null ? draft.summary.capJoinMeasuredCm : null;
  const offCm = measuredCm == null || target == null ? null : measuredCm - target;
  const within = offCm != null && Math.abs(offCm) <= contract.toleranceCm + 1e-9;
  const claim = simulated ? "simulated" : within ? "measured" : "drafted";
  const warning = !simulated && offCm != null && !within
    ? `the join edge measures ${fmt(measuredCm)} cm, ${fmt(Math.abs(offCm))} cm ${offCm > 0 ? "over" : "under"} the standard` : null;
  const bandWords = band ? `band-${band} ` : "";
  const statement = simulated
    ? `Shown joined in the preview only: this piece’s pattern is a 3D concept, so nothing about its ${contract.name.toLowerCase()} is validated.`
    : within
      ? `Pattern drafted here: its ${contract.name.toLowerCase()} edge measures ${fmt(measuredCm)} cm on the stitching line, the ${bandWords}standard (${fmt(target)} cm) within ${fmt(contract.toleranceCm)} cm.`
      : `Pattern drafted here to the ${bandWords}${contract.name.toLowerCase()}, ${fmt(target)} cm${warning ? `; ${warning}` : "; its join edge is not measured back"}.`;
  const armholeWords = !armhole ? "" : draft.kind === "bodice"
    ? ` On this top the sleeve head zips off at the armhole with the sleeve: armhole ${fmt(armhole.armholeCm)} cm${armhole.crownCm != null ? `, crown ${fmt(armhole.crownCm)} cm (${fmt(armhole.easeCm)} cm of ease, as a set-in sleeve head has)` : ""}. A fitting prototype: the maker checks the armhole, the ease and the fastening on a toile.`
    : ` It carries the top’s sleeve head: crown ${fmt(armhole.crownCm)} cm${armhole.armholeCm ? ` onto the ${fmt(armhole.armholeCm)} cm armhole (${fmt(armhole.easeCm)} cm of ease)` : ""}, zipped at the armhole.`;
  return {
    ...contract, circumferenceCm: target, zipLengthCm: target, side: j.side, claim, claimWords: CLAIM_WORDS[claim],
    measuredCm: measuredCm == null ? null : r1(measuredCm), offCm: offCm == null ? null : r2(offCm), warning,
    ...(armhole ? { armhole } : {}), statement: statement + armholeWords,
  };
}

/**
 * The armhole zip of a detachable top (garments/mini.js separateCrown): the top's own sleeve head
 * travels with the sleeve and zips to the armhole, so the pair has a second edge to meet. From a top:
 * its armhole as sewn and the crown's designed ease over it; from a sleeve carrying a head: the crown
 * as measured on the carried piece. null where the join is the standard line alone.
 */
export function armholeFacts(draft) {
  if (!draft || !draft.shape3d || !draft.shape3d.detachable) return null;
  const sm = draft.summary || {};
  if (draft.kind === "bodice") {
    if (!(sm.armholeSewnCm > 0)) return null;
    const crownCm = sm.capCrownMeasuredCm ?? sm.capCrownCm ?? null;
    return { armholeCm: sm.armholeSewnCm, crownCm, easeCm: crownCm == null ? null : r1(crownCm - sm.armholeSewnCm), measured: sm.capCrownMeasuredCm != null };
  }
  const cap = (draft.pieces || []).find((pc) => pc.carried && pc.edges && !Array.isArray(pc.edges));
  if (!cap) return null;
  const crownCm = Object.keys(cap.edges).filter((n) => /^crown/.test(n)).reduce((t, n) => t + edgeCm(cap, n), 0);
  return { armholeCm: sm.armholeCm ?? null, crownCm: r1(crownCm), designedCrownCm: sm.crownCm ?? null, easeCm: sm.armholeCm ? r1(crownCm - sm.armholeCm) : null, measured: true };
}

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
  // a sleeve head carried to the armhole: the crown must meet the armhole with the designed ease
  const crownGapCm = B.armhole && E.armhole && B.armhole.armholeCm && E.armhole.crownCm != null && B.armhole.easeCm != null
    ? r2(E.armhole.crownCm - B.armhole.armholeCm - B.armhole.easeCm) : null;
  const ok = Math.abs(gapCm) <= B.toleranceCm + 1e-9 && (crownGapCm == null || Math.abs(crownGapCm) <= B.toleranceCm + 1e-9);
  const claim = [B.claim, E.claim].sort((a, b) => RANK[b] - RANK[a])[0];
  const bands = B.band === E.band ? `band ${B.band}` : `bands ${B.band} and ${E.band}`;
  const reason = ok ? null
    : Math.abs(gapCm) > B.toleranceCm
      ? `The ${B.name.toLowerCase()} edges differ by ${fmt(Math.abs(gapCm))} cm (${bands}: ${fmt(B.circumferenceCm)} and ${fmt(E.circumferenceCm)} cm): the zip halves would not meet.`
      : `The sleeve head’s crown (${fmt(E.armhole.crownCm)} cm) is ${fmt(Math.abs(crownGapCm))} cm ${crownGapCm > 0 ? "more" : "less"} than the armhole and its ease (${fmt(B.armhole.armholeCm)} + ${fmt(B.armhole.easeCm)} cm).`;
  const armholeWords = ok && crownGapCm != null ? ` The sleeve head zips off at the armhole with the sleeve: armhole ${fmt(B.armhole.armholeCm)} cm, crown ${fmt(E.armhole.crownCm)} cm, ${fmt(B.armhole.easeCm)} cm of ease.` : "";
  const statement = ok
    ? `${B.name}, ${bands}: one ${fmt(B.zipLengthCm)} cm ${B.fastening}. ${claim === "measured"
      ? `Both patterns are drafted here and their join edges measure the standard within ${fmt(B.toleranceCm)} cm.`
      : claim === "drafted" ? "Both patterns are drafted here to the standard; one join edge is not measured back."
        : "One of the two is a 3D concept, so the pair is shown joined in the preview only."}${armholeWords} ${B.lapCm && !armholeWords ? `The base’s ${fmt(B.lapCm)} cm lip laps the zip. ` : ""}${NOT_SEWN}`
    : `${reason} ${NOT_SEWN}`;
  return { ok, join: ext.join, name: B.name, bands: [B.band, E.band], baseCm: B.circumferenceCm, extCm: E.circumferenceCm, gapCm, ...(crownGapCm != null ? { crownGapCm } : {}), toleranceCm: B.toleranceCm, claim, claimWords: CLAIM_WORDS[claim], base: B, ext: E, reason, statement };
}

/** The claims a listing may carry, as words for a row: "pattern measured · zips onto band-B shorts". */
export function claimLine(facts) {
  if (!facts) return "";
  const what = facts.side === "provides" ? `${facts.name.toLowerCase()} provided` : `zips onto a band-${facts.band} ${facts.name.toLowerCase()}`;
  return `${facts.claimWords} · ${what}, ${fmt(facts.zipLengthCm)} cm`;
}
