// The catalogue, the assistant's actual tool handlers and the Studio drafting engine.
// Run from the repository root with node --test studio/tests/collective.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { SiteActions } from "../site-actions.js";
import { matchBrief, pieces, choices, tryPiece, forgetMatches } from "../js/collective.js";

function sample(wear) {
  const page = new StudioPage();
  assert.equal(page.loadSample("capsule", {wear}).ok, true);
  return page;
}

test("a style brief can cross labels, match a single garment type and flag unavailable trims", () => {
  const find = q => matchBrief(q).ranked.map(r => r.item.id);
  assert.deepEqual(find("Purple Gothic, modern metallic").slice(0,2), ["vesper","axis"]);
  assert.equal(find("1800s cosplay with silk bell sleeves")[0], "aria");
  assert.equal(find("Baroque dress")[0], "opera");
  assert.deepEqual(find("wide trousers"), ["halo"]);
  assert.deepEqual(find("Pipacs"), ["vesper","aria"]);
  assert.deepEqual(find("unobtainium"), []);
  assert.match(matchBrief("silver fringe").note, /no metallic cloth.*separate trim/);
});

test("Ask returns matches without changing the outfit, then uses this page’s last result, with undo", () => {
  const page = sample();
  const tools = SiteActions.tools(page);
  const start = page.version;
  const result = tools.get_studio_state.execute({browse:"Gothic purple with a modern metallic edge"});
  assert.equal(page.version, start);
  assert.deepEqual(result.matches.slice(0,2).map(m=>m.maker), ["Pipacs","Kavics"]);
  assert.match(result.matches[0].cloth,/Plum/);
  assert.doesNotMatch(JSON.stringify(result),/measurements|data:image|apiKey/);
  const wear = piece => tools.change_outfit.execute({do:"try",piece});
  assert.ok(wear("1").ok);
  assert.ok(wear("2").ok);
  assert.deepEqual(page.modules.map(m=>m.name),["Mini","Axis high neck","Vesper sleeves"]);
  assert.equal(page.derived.drafts.length, 3);
  assert.ok(page.derived.drafts[1].pieces.some(p=>p.name==="Stand collar"));
  assert.deepEqual(page.derived.outfit.missing,[]);
  assert.ok(page.derived.drafts.every(d => d.pieces.length));
  assert.equal(tools.change_outfit.execute({do:"undo"}).ok,true);
  assert.deepEqual(page.modules.map(m=>m.name),["Crew top","Mini","Vesper sleeves"]);
  forgetMatches(page);
  assert.equal(wear("1").ok,false);
});

test("a missing sleeve zip or unavailable colour never discards the current look", () => {
  const page = sample([{uid:"n-waistcoat"},{uid:"n-mini"}]);
  const before = page.version;
  assert.match(tryPiece(page,"vesper").reason,/no sleeve zip/);
  assert.equal(tryPiece(page,"axis","silk/chrome").ok, false);
  assert.equal(page.version,before);
  assert.equal(tryPiece(page,"axis").ok,true);
  assert.equal(tryPiece(page,"vesper","silk-crepe-de-chine/ivory").ok,true);
  assert.equal(page.modules.find(m=>m.kind==="sleeve").faces.side1.colour, "ivory");
});

test("each plate has a supplier swatch and drafts into a pattern on the buyer’s Studio page", () => {
  const page = sample();
  assert.equal(pieces.length,9);
  for (const item of pieces) {
    assert.equal(choices(item)[0]?.key, item.fabric, item.name);
    assert.equal(tryPiece(page,item.id).ok,true,item.name);
    assert.ok(page.derived.drafts.every(d=>d.pieces?.length),item.name);
    assert.equal(page.modules.filter(m=>m.uid.startsWith("mk-"+item.id+"-")).length,item.parts.length);
    const uids = [...page.modules,...page.available].map(m=>m.uid);
    assert.equal(new Set(uids).size,uids.length,item.name);
  }
});

test("a made-to-order request keeps the silhouette and carries the suggested swatch into the fitting", () => {
  const page=sample();
  const tools=SiteActions.tools(page);
  const {matches} = tools.get_studio_state.execute({browse:"purple puff sleeves"});
  assert.equal(matches[0].id,"rose");
  assert.equal(matches[0].swatch,"ponte-roma/plum");
  assert.ok(tools.change_outfit.execute({do:"try",piece:"Rose puff sleeves"}).ok);
  const part=page.modules.find(m=>m.kind==="sleeve");
  assert.equal(part.faces.side1.colour,"plum");
  assert.equal(part.cut.sleeve.profile,"puff");
});
