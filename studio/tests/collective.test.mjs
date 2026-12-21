// The catalogue, the assistant's actual tool handlers and the Studio drafting engine.
// Run from the repository root with node --test studio/tests/collective.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolveCut } from "../js/design-spec.js";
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
  assert.deepEqual(find("wide trousers"), ["halo","folio","gantry","ray","orchard"]);
  assert.deepEqual(find("Pipacs"), ["vesper","aria"]);
  assert.deepEqual(find("unobtainium"), []);
  assert.match(matchBrief("silver fringe").note, /no metallic cloth.*separate trim/);
});

test("all 50 additions carry a unique cut and an individual photograph on a local plate", () => {
  const tiles = new Set(), cuts = new Set();
  const added = pieces.filter(item=>item.sheet);
  assert.equal(added.length,50);
  assert.equal(new Set(pieces.map(p=>p.id)).size,pieces.length);
  assert.equal(new Set(pieces.map(p=>p.name)).size,pieces.length);
  for (const [group, designs, makers] of [["Independent",26,16],["Partner designer",24,10]]) {
    const all=added.filter(p=>p.group===group);
    assert.equal(all.length,designs);
    assert.equal(new Set(all.map(p=>p.maker)).size,makers);
  }
  for(const item of pieces) {
    const {sheet="editions",image,grid=3}=item;
    assert.ok(Number.isInteger(image) && image >= 0 && image < grid*grid);
    tiles.add(sheet+"/"+image);
    cuts.add(JSON.stringify(item.parts.map(p=>[p.kind,resolveCut(p.kind,p.cut)])));
    assert.ok(item.price>0 && item.name && item.maker && item.tags && item.description && item.style);
  }
  assert.equal(tiles.size,pieces.length);
  assert.equal(cuts.size,pieces.length);
  const css = readFileSync(new URL("../css/market.css",import.meta.url),"utf8");
  for (const sheet of new Set(added.map(p=>p.sheet))) {
    assert.ok(css.includes("media/collective/"+sheet+".webp"));
    const bytes=readFileSync(new URL("../media/collective/"+sheet+".webp",import.meta.url));
    assert.equal(bytes.toString("ascii",8,12),"WEBP");
  }
});

test("style, creator, maker type and garment type survive the trip from Marketplace to Ask", () => {
  const find = q => matchBrief(q).ranked.map(r=>r.item.id);
  assert.deepEqual(find("Hungarian poppy sleeves"),["meadow"]);
  assert.deepEqual(find("Browse the collective for Folk & western style · sleeves · from independent makers"),["meadow","rodeo"]);
  assert.deepEqual(find("shirts by Gridline"),["apex","slipstream"]);
  assert.deepEqual(find("by Flora Beke"),["meadow","clover"]);
  assert.deepEqual(find("Punk style · skirts"),["riot","checkmate"]);
  assert.deepEqual(find("shorts"),["orchard"]);
  const upload = {id:"own-test",name:"Picnic",maker:"Jade",tags:"cotton",parts:[{kind:"shorts-base"}]};
  assert.deepEqual(matchBrief("shorts",[upload,...pieces]).ranked.map(r=>r.item.id),["own-test","orchard"]);
  assert.deepEqual(find("In-house"),["noir","leaf"]);
  assert.equal(find("silver technical sleeves")[0],"glacier");
  assert.equal(find("red motorsport top")[0],"apex");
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

test("Ask fits and swaps the panel or both legs without substituting a new base", () => {
  for (const [base,query,first,second,wrong] of [
    ["n-mini","Keep my mini and show me a flared skirt panel","opera","ledger","Show me wide trouser legs"],
    ["n-shorts","Keep my shorts and show me wide trouser legs","halo","jukebox","Show me a velvet skirt length"]
  ]) {
    const page=sample([{uid:"n-tee"},{uid:base,face:"side2"}]);
    const tools=SiteActions.tools(page);
    const search=browse=>tools.get_studio_state.execute({browse});
    const fit=piece=>tools.change_outfit.execute({do:"try",piece});
    const original=structuredClone(page.modules);
    assert.equal(search("What can I zip onto my base?").matches[0].partOnly,base==="n-mini"?"skirt-length":"trouser-leg");
    const found=search(query);
    assert.equal(found.matches[0].id,first+"-zip");
    assert.equal(found.matches[0].fits,true);
    assert.deepEqual(page.modules,original);
    assert.deepEqual(fit("1").changed,["mk-"+first+"-1"]);
    assert.deepEqual(page.modules.slice(0,2),original);
    const after=structuredClone(page.modules);
    const other=search(base==="n-mini" ? "Find a knee-length pencil panel" : "Find denim flared legs");
    assert.equal(other.matches[0].id,second+"-zip");
    assert.deepEqual(fit(other.matches[0].id).changed,["mk-"+second+"-1"]);
    assert.deepEqual(page.modules.slice(0,2),original);
    assert.ok(page.derived.drafts.every(d=>d.patternStatus==="drafted"));
    const version=page.version;
    assert.equal(search(wrong).matches[0].fits,false);
    assert.equal(fit("1").ok,false);
    assert.equal(page.version,version);
    assert.ok(tools.change_outfit.execute({do:"undo"}).ok);
    assert.deepEqual(page.modules,after);
  }
});

test("there is one listing per pattern, also when a set is tried one part at a time", () => {
  const page=sample();
  for (const brief of ["Skirt panels","Zip-on legs"]) {
    const {ranked}=matchBrief(brief);
    assert.equal(ranked.length,10);
    for (const {item} of ranked) {
      assert.deepEqual(item.parts,[item.set.parts[1]]);
      assert.equal(item.price,item.set.price);
    }
  }
  assert.ok(tryPiece(page,"opera").ok);
  assert.ok(tryPiece(page,"ledger-zip").ok);
  assert.deepEqual(page.modules.map(m=>m.uid),["n-tee","mk-opera-0","mk-ledger-1"]);
  assert.ok(tryPiece(page,"opera-zip").ok);
  assert.ok(tryPiece(page,"ledger").ok);
  const ids=[...page.modules,...page.available].map(m=>m.uid);
  assert.equal(new Set(ids).size,ids.length);
  assert.deepEqual(page.modules.map(m=>m.uid),["n-tee","mk-ledger-0","mk-ledger-1"]);
});

test("each plate has a supplier swatch and drafts into a pattern on the buyer’s Studio page", () => {
  const page = sample();
  assert.equal(pieces.length,59);
  for (const item of pieces) {
    assert.equal(choices(item)[0]?.key, item.fabric, item.name);
    assert.equal(tryPiece(page,item.id).ok,true,item.name);
    assert.ok(page.derived.drafts.every(d=>d.pieces?.length && d.patternStatus==="drafted"),item.name);
    assert.deepEqual(page.derived.outfit.missing,[],item.name);
    assert.ok(page.derived.fabric.ok,item.name);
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
