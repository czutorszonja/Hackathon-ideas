// The catalogue, the assistant's actual tool handlers and the Studio drafting engine.
// Run from the repository root with node --test studio/tests/collective.test.mjs.
import { buildOutfit } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { draftModule } from "../js/garments/index.js";
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolveCut } from "../js/design-spec.js";
import { StudioPage } from "../js/app.js";
import { SiteActions } from "../site-actions.js";
import { matchBrief, pieces, choices, tryPiece, forgetMatches } from "../js/collective.js";
import { alone } from "../js/collective-data.js";
import { recolour, wornCloth } from "../js/swatches.js";
import { ghost } from "../js/apart.js";
import { scriptedStep } from "../fallback/script-model.mjs";

function sample(wear) {
  const page = new StudioPage();
  assert.equal(page.loadSample("capsule", {wear}).ok, true);
  return page;
}

function ask(page,content) {
  const api=SiteActions.tools(page);
  const tools=["get_studio_state","restyle","change_outfit"].map(name=>({type:"function",function:{name:"website_"+name}}));
  const messages=[{role:"user",content}];
  for (let i=0;i<8;i++) {
    const step=scriptedStep({messages,tools});
    if (!step.toolCalls) return step.content;
    const {name,arguments:args}=step.toolCalls[0].function;
    const result=api[name.slice("website_".length)].execute(JSON.parse(args));
    messages.push({role:"tool",name,content:JSON.stringify(result)});
  }
  assert.fail("Unfinished fitting");
}

test("a style brief can cross labels, match a single garment type and flag unavailable trims", () => {
  const find = q => matchBrief(q).ranked.map(r => r.item.id);
  assert.deepEqual(find("Purple Gothic, modern metallic").slice(0,2), ["vesper","axis"]);
  assert.equal(find("1800s cosplay with silk bell sleeves")[0], "aria");
  assert.equal(find("Baroque dress")[0], "opera");
  assert.deepEqual(find("wide trousers"), ["halo","tide","folio","gantry","ray","orchard"]);
  assert.deepEqual(find("Nocturne Lane"), ["vesper","aria"]);
  assert.deepEqual(find("unobtainium"), []);
  assert.match(matchBrief("silver fringe").note, /no metallic fabric.*separate trim/);
});

test("all 60 additions carry a unique cut and an individual photograph on a local plate", () => {
  const tiles = new Set(), cuts = new Set();
  const added = pieces.filter(item=>item.sheet);
  assert.equal(added.length,60);
  assert.equal(new Set(pieces.map(p=>p.id)).size,pieces.length);
  assert.equal(new Set(pieces.map(p=>p.name)).size,pieces.length);
  for (const [group, designs, makers] of [["Independent",26,16],["Partner designer",24,10],["In-house",10,1]]) {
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
    assert.ok(!css.includes("media/collective/"+sheet+".webp"));
  }
  // every design is shown as a photograph of the garment itself; no AI-generated picture stands in for it
  for (const sheet of new Set(pieces.map(p=>p.sheet || "editions"))) {
    assert.ok(css.includes('.mk-image[data-sheet="'+sheet+'"] { background-image:url("../media/collective/'+sheet+'-fitted.webp")'));
    assert.ok(css.includes('.mk-image[data-sheet="'+sheet+'"][data-view="hung"] { background-image:url("../media/collective/'+sheet+'-hung.webp")'));
    assert.equal(readFileSync(new URL("../media/collective/"+sheet+"-fitted.webp",import.meta.url)).toString("ascii",8,12),"WEBP");
  }
  assert.doesNotMatch(readFileSync(new URL("../index.html",import.meta.url),"utf8")+readFileSync(new URL("../js/market.js",import.meta.url),"utf8"),/style idea|AI-generated/);
});

test("style, creator, maker type and garment type survive the trip from Marketplace to Ask", () => {
  const find = q => matchBrief(q).ranked.map(r=>r.item.id);
  assert.deepEqual(find("Hungarian poppy sleeves"),["meadow"]);
  assert.deepEqual(find("Browse the collective for Folk & western style · sleeves · from independent makers"),["meadow","rodeo"]);
  assert.deepEqual(find("shirts by Gridline"),["apex","slipstream"]);
  assert.deepEqual(find("by Flora Beke"),["meadow","clover"]);
  assert.deepEqual(find("Punk style · skirts"),["riot","checkmate"]);
  assert.deepEqual(find("shorts"),["atlas","orchard"]);
  const upload = {id:"own-test",name:"Picnic",maker:"Jade",tags:"cotton",parts:[{kind:"shorts-base"}]};
  assert.deepEqual(matchBrief("shorts",[upload,...pieces]).ranked.map(r=>r.item.id),["own-test","atlas","orchard"]);
  assert.deepEqual(find("In-house"),["noir","atlas","quill","plinth","leaf","meridian","sonnet","pillar","tide","vault","dusk","orb"]);
  assert.equal(find("silver technical sleeves")[0],"glacier");
  assert.equal(find("red motorsport top")[0],"apex");
});

test("what a piece should have on it, and its own colour, decide the first suggestion", () => {
  const first = brief => matchBrief(brief).ranked[0].item.id;
  assert.equal(first("I'm going to a summer wedding. Show me romantic sleeves with flowers"),"meadow");
  assert.equal(first("a red checked skirt to go with them"),"amarena");
  assert.equal(first("red sleeves"),"cherry");
  assert.equal(first("Gothic purple with a modern metallic edge"),"vesper");
});

test("Ask returns matches without changing the outfit, then uses this page’s last result, with undo", () => {
  const page = sample();
  const tools = SiteActions.tools(page);
  const start = page.version;
  const result = tools.get_studio_state.execute({browse:"Gothic purple with a modern metallic edge"});
  assert.equal(page.version, start);
  assert.deepEqual(result.matches.slice(0,2).map(m=>m.maker), ["Nocturne Lane","Plain Meridian"]);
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

test("a worn top is the base for sleeves only if it takes them, and the plan says why not", () => {
  const search=(page,browse)=>SiteActions.tools(page).get_studio_state.execute({browse});
  // the waistcoat has no sleeve zip: the plan is the page's reason, and nothing promises to keep it
  const vest=sample([{uid:"n-waistcoat"},{uid:"n-mini"}]);
  for (const brief of ["dramatic sleeves for my top","keep my top and give it dramatic sleeves"]) {
    const found=search(vest,brief);
    assert.equal(found.plan,"The waistcoat has no sleeve zip. The crew top does.",brief);
    assert.ok(found.matches.length && found.matches.every(m=>!m.fits && m.reason===found.plan),brief);
  }
  const crew=search(sample([{uid:"n-tee"},{uid:"n-mini"}]),"dramatic sleeves for my top");
  assert.equal(crew.plan,"I can keep your Crew top and change just the sleeves.");
  assert.ok(crew.matches.every(m=>m.fits));
  // the bases that take what zips on are still kept by name
  assert.equal(search(sample([{uid:"n-tee"},{uid:"n-shorts"}]),"dramatic trouser legs").plan,"I can keep your shorts and change just the trouser legs.");
  assert.equal(search(sample([{uid:"n-waistcoat"},{uid:"n-mini"}]),"gothic skirt panels").plan,"I can keep your mini and change just the skirt panel.");
});

test("the matcher reads the top kept with its own words, keeps a silhouette and quotes what was typed", () => {
  // up to two words describe the top kept; they say nothing about the sleeves
  const plain=matchBrief("romantic sleeves for my top").ranked.map(r=>r.item.id);
  for (const brief of ["keep my lovely fitted bodice but give it romantic sleeves","keep my fitted bodice but give it romantic sleeves","romantic sleeves for my lovely fitted top","romantic sleeves, the top stays"]) {
    const found=matchBrief(brief);
    assert.equal(found.zip,"sleeve",brief);
    assert.deepEqual(found.ranked.map(r=>r.item.id),plain,brief);
  }
  // the words between "keep" and a base further on are the search's own
  assert.equal(matchBrief("keep puff sleeves on my top").ranked[0].item.parts[0].cut.sleeve.profile,matchBrief("puff sleeves for my top").ranked[0].item.parts[0].cut.sleeve.profile);
  assert.deepEqual(matchBrief("keep my mini flared skirt panel").ranked.map(r=>r.item.id),matchBrief("Keep my mini and show me a flared skirt panel").ranked.map(r=>r.item.id));
  // the silhouette named beside a kept base is scored on the cut: palazzo legs for palazzo, flares for flares
  assert.ok(matchBrief("statement palazzo trouser legs").ranked.slice(0,3).some(r=>/Manta|Tide/.test(r.item.name)));
  assert.deepEqual(matchBrief("gothic flares trouser legs").ranked.map(r=>r.item.name).sort(),["Encore legs","Jukebox legs"]);
  // "dramatic" is filed under "baroque": a note quotes the word that was typed
  for (const brief of ["dramatic evening trouser legs","dramatic trouser legs"]) assert.equal(matchBrief(brief).note,"Nothing “dramatic” fits the rest of that, so these are the closest.",brief);
  assert.match(matchBrief("theatrical trouser legs").note,/^Nothing “theatrical” fits/);
  assert.match(matchBrief("art deco").note,/No design is tagged “art deco”/);
  assert.match(matchBrief("fairy tale trouser legs").note,/“fairy tale”/);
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

test("Opera and Ledger default to the exact cloth on the mini and allow a deliberate contrast", () => {
  const page=sample();
  const base=structuredClone(page.modules);
  const shade=()=>wornCloth(page,page.modules.at(-1)).key;
  for (const id of ["opera-zip","ledger-zip"]) {
    assert.ok(tryPiece(page,id).ok);
    assert.equal(shade(),"wool-crepe/ink");
    const before=structuredClone(page.modules);
    assert.match(ask(page,"Make just the panel purple"),/plum/);
    assert.equal(shade(),"ponte-roma/plum");
    assert.deepEqual(page.modules.slice(0,2),base);
    assert.deepEqual(page.modules.at(-1).cut,before.at(-1).cut);
    assert.deepEqual(page.modules.at(-1).faces.side2,before.at(-1).faces.side2);
    assert.match(ask(page,"Match the panel to my mini"),/ink/);
    assert.equal(shade(),"wool-crepe/ink");
    assert.ok(page.assemble({do:"undo"}).ok);
    assert.equal(shade(),"ponte-roma/plum");
    assert.ok(page.assemble({do:"undo"}).ok);
    assert.deepEqual(page.modules,before);
  }
});

test("swatches use the outward face on a reversed mini or shorts, preserving the other face", () => {
  for (const [uid,id] of [["n-mini","opera-zip"],["n-shorts","halo-zip"]]) {
    const page=sample([{uid:"n-tee"},{uid,face:"side2"}]);
    const original=structuredClone(page.modules);
    assert.ok(tryPiece(page,id).ok);
    assert.equal(wornCloth(page,page.modules[2]).key,"wool-crepe/camel");
    assert.ok(recolour(page,uid,"cotton-velvet/emerald").ok);
    assert.equal(wornCloth(page,page.modules[1]).key,"cotton-velvet/emerald");
    assert.deepEqual(page.modules[1].faces.side1,original[1].faces.side1);
    assert.equal(wornCloth(page,page.modules[2]).key,"wool-crepe/camel");
    const version=page.version;
    assert.equal(recolour(page,uid,"unknown/emerald").ok,false);
    assert.equal(page.version,version);
    assert.ok(page.assemble({do:"undo"}).ok);
    assert.deepEqual(page.modules.slice(0,2),original);
  }
});

test("a requested swatch wins over the base at search time or when trying a result", () => {
  const page=sample();
  const api=SiteActions.tools(page);
  const brief="Keep my mini and show me a purple flared skirt panel";
  const {matches}=api.get_studio_state.execute({browse:brief});
  assert.equal(matches[0].swatch,"ponte-roma/plum");
  assert.match(ask(page,"Try the first one in emerald"),/Emerald/);
  assert.equal(wornCloth(page,page.modules.at(-1)).key,"cotton-velvet/emerald");
  assert.equal(wornCloth(page,page.modules[1]).key,"wool-crepe/ink");
});

test("a panel matches the mini at fitting time even if it changed after the search", () => {
  const page=sample();
  assert.match(ask(page,"Show me a knee-length pencil panel"),/Ink wool crepe/);
  assert.match(ask(page,"Make the mini plum"),/plum/);
  assert.match(ask(page,"Try the first one"),/Ledger pencil panel.*Plum/);
  assert.deepEqual(page.modules.map(m=>wornCloth(page,m).key),
    ["wool-crepe/pearl","ponte-roma/plum","ponte-roma/plum"]);
});

test("there is one listing per pattern, also when a set is tried one part at a time", () => {
  const page=sample();
  for (const [brief,n] of [["Skirt panels",12],["Zip-on legs",13]]) {
    const {ranked}=matchBrief(brief);
    assert.equal(ranked.length,n);
    for (const {item} of ranked) {
      if (item.own) { assert.equal(item.parts.length,1); continue; } // an atelier leg is a pattern of its own, not half of a set
      assert.deepEqual(item.parts,[item.set.parts[1]]);
      assert.equal(item.price,alone(item.set.price)); // one piece costs less than the pair
      assert.ok(item.price<item.set.price && item.price*2>item.set.price,item.name);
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
  assert.equal(pieces.length,69);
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

test("the fitting has bare arms until a separately drafted, colourable pair is attached",async()=>{
  const { buildOutfit }=await import("../js/garment-mesh.js");
  const { mannequinProfile }=await import("../js/mannequin.js");
  const profile=mannequinProfile({heightCm:175,bust:87,waist:65,hip:93,hipDepth:20});
  let page=new StudioPage();
  assert.ok(page.loadSample("capsule",{fitting:true}).ok);
  const draw=()=>buildOutfit(page.derived.drafts,profile,{display:"luxe"}).modules;
  const colours=()=>page.modules.map(m=>wornCloth(page,m)?.key);
  const pair="fit-mini-sleeves";
  const start=["wool-crepe/pearl","wool-crepe/ink"];
  assert.deepEqual(colours(),start);
  assert.deepEqual(Object.values(draw()[0].design.bare),[true,true]);
  const top=page.derived.drafts[0].pieces;
  assert.ok(!top.some(p=>p.id==="cap-sleeve"));
  ask(page,"Add the mini sleeves");
  assert.equal(page.modules.at(-1).uid,pair);
  assert.match(page.getState().look.name,/Mini sleeves/);
  assert.deepEqual(page.derived.drafts[0].pieces,top);
  const cut=page.derived.drafts.at(-1).pieces;
  assert.deepEqual(cut.map(p=>[p.id,p.copies]),[["cap-sleeve",2]]);
  const meshes=draw();
  assert.equal(meshes[0].shrinkWrapped,true,"the detachable crown follows the same shoulder as the bodice");
  assert.deepEqual(Object.values(meshes[0].design.bare),[false,false]);
  assert.ok(meshes[2].mesh.positions.length>0 && meshes[2].mesh.positions.every(Number.isFinite));
  ask(page,"Make the mini sleeves blush");
  assert.deepEqual(colours(),[...start,"viscose-challis/blush"]);
  const snap=page.snapshot();
  page=new StudioPage();
  assert.ok(page.restore(snap).ok);
  assert.deepEqual(colours(),[...start,"viscose-challis/blush"]);
  ask(page,"Swap to long sleeves");
  assert.equal(page.modules.at(-1).uid,"n-sleeves");
  // (D38) a long sleeve is cut in one piece with its own head: no crown of its own beside it
  assert.deepEqual(page.derived.drafts.at(-1).pieces.map(p=>p.id).filter(id=>/sleeve/.test(id)),["sleeve"]);
  assert.ok("crown-back-upper" in page.derived.drafts.at(-1).pieces.find(p=>p.id==="sleeve").edges);
  ask(page,"Make it sleeveless");
  assert.deepEqual(colours(),start);
  assert.deepEqual(Object.values(draw()[0].design.bare),[true,true]);
  assert.deepEqual(page.derived.drafts[0].pieces,top);
});

test("the Create walkthrough keeps mini sleeves separate from a mini skirt and its panels",async()=>{
  const { sampleFor }=await import("../js/sample-walkthrough.js");
  const page=new StudioPage();
  assert.ok(page.loadSample("capsule",{fitting:true}).ok);
  const chat=sampleFor(page);
  const ids=()=>page.modules.map(m=>m.uid);
  chat.say("Add the mini sleeves");
  assert.deepEqual(ids(),["n-tee","n-mini","fit-mini-sleeves"]);
  chat.say("Swap to long sleeves");
  assert.deepEqual(ids(),["n-tee","n-mini","n-sleeves"]);
  chat.say("Make it sleeveless");
  assert.deepEqual(ids(),["n-tee","n-mini"]);
  assert.ok(tryPiece(page,"opera-zip").ok);
  ask(page,"Add the short sleeves");
  assert.deepEqual(ids(),["n-tee","n-mini","mk-opera-1","fit-mini-sleeves"]);
  assert.equal(wornCloth(page,page.modules[2]).key,"wool-crepe/ink");
  ask(page,"Remove the mini sleeves");
  assert.deepEqual(ids(),["n-tee","n-mini","mk-opera-1"]);
});

test("the assistant styles a whole fitting, including the next caps and zip-on panel, in a single undo",async()=>{
  const {sampleFor}=await import("../js/sample-walkthrough.js");
  const page=new StudioPage();
  assert.ok(page.loadSample("capsule",{fitting:true}).ok);
  const colours=()=>page.modules.map(m=>wornCloth(page,m).colour);
  const backs=()=>page.modules.map(m=>m.faces.side2);
  assert.equal(page.modules[0].cut.asym,undefined); // the sample bodice is symmetric
  assert.deepEqual(colours(),["pearl","ink"]);
  const reverse=backs();
  ask(page,"Try Espresso");
  assert.deepEqual(colours(),["vanilla","espresso"]);
  assert.deepEqual(backs(),reverse);
  assert.ok(tryPiece(page,"opera-zip").ok);
  assert.equal(page.modules.at(-1).cut.slits[0].at,"cf"); // levelled: the Opera's slit is centre front (collective-data LEVELLED)
  ask(page,"Add the mini sleeves");
  assert.deepEqual(colours(),["vanilla","espresso","espresso","champagne"]);
  const depth=page.assemblyUndo.length;
  const cuts=page.modules.map(m=>m.cut);
  ask(page,"Style me in orange, yellow and pink");
  assert.deepEqual(colours(),["hot-pink","tangerine","tangerine","lemon"]);
  assert.deepEqual(page.modules.map(m=>m.cut),cuts);
  ask(page,"Try Sunset");
  assert.equal(page.assemblyUndo.length,depth+1);
  assert.ok(page.assemble({do:"undo"}).ok);
  assert.deepEqual(colours(),["vanilla","espresso","espresso","champagne"]);
  const chat=sampleFor(page);
  assert.ok(chat.knows("Try Cherry"));
  assert.ok(chat.say("Try Cherry").handled);
  assert.deepEqual(colours(),Array(4).fill("cherry"));
  assert.ok(tryPiece(page,"ledger-zip").ok);
  assert.equal(page.modules.find(m=>m.kind==="skirt-length").cut.skirt.taper,.8);
  assert.deepEqual(colours(),Array(4).fill("cherry"));
  ask(page,"Make the mini sleeves pink");
  assert.equal(colours()[page.modules.findIndex(m=>m.kind==="sleeve")],"hot-pink");
  const tool=SiteActions.tools(page).restyle;
  assert.equal(tool.execute({palette:"sunset",index:1}).ok,false);
  assert.equal(tool.execute({palette:"missing"}).ok,false);
});

test("what is not for sale looks locked: the colour of the piece for sale, greyed, with a little of the figure behind it, under the squares of cutting paper", () => {
  // a picture of 176 by 176 (its squares are 4 px): linen (the figure), the garment not for sale in the middle, the piece for sale under it
  const N = 176, linen = [205, 186, 155], spread = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b), far = (a, b) => Math.hypot(...a.map((v, c) => v - b[c]));
  const part = (y, x) => (x < 44 || x >= 132 || y < 35 ? 0 : y < 105 ? 1 : y < 158 ? 2 : 0), light = (c) => (c[0] + c[1] + c[2]) / 3;
  for (const [name, dye] of Object.entries({ plum: [105, 40, 90], mustard: [225, 160, 25], red: [205, 20, 40], ivory: [240, 232, 214], black: [28, 25, 24], ice: [205, 232, 238] })) {
    const pic = new Uint8ClampedArray(4 * N * N), where = new Uint8ClampedArray(4 * N * N), behind = new Uint8ClampedArray(4 * N * N), lines = [];
    for (let i = 0; i < N * N; i++) { const at = part(Math.floor(i / N), i % N); pic.set([...(at ? dye : linen), 255], 4 * i); behind.set([...linen, 255], 4 * i); where.set(at === 1 ? [255, 255, 255, 255] : at === 2 ? [255, 0, 0, 255] : [0, 0, 0, 255], 4 * i); }
    const g = new Proxy({ getImageData: () => ({ data: pic }), putImageData() {}, stroke() { lines.push(this.strokeStyle); } }, { get: (t, k) => (k in t ? t[k] : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
    ghost(g, 0, N, N, where, behind, N);
    const px = (x, y) => [...pic.slice(4 * (y * N + x), 4 * (y * N + x) + 3)], locked = px(90, 66);
    for (const x of [88, 90]) assert.deepEqual(px(x, 132), dye, `${name}: the piece for sale keeps its colour, with no squares on it`);
    for (const x of [8, 10]) assert.deepEqual(px(x, 66), linen, `${name}: the figure keeps its own`);
    for (const [x, y] of [[88, 66], [92, 66], [90, 64], [90, 68]]) assert.ok(light(px(x, y)) > light(locked) + 20, `${name}: the squares show on it (${px(x, y)} on ${locked})`);
    assert.deepEqual(px(94, 70), locked, `${name}: and between the lines it is one colour`);
    assert.ok(far(locked, dye) > 40, `${name}: never taken for the piece for sale (${locked})`);
    assert.ok(far(locked, linen) > 25, `${name}: seen against the figure (${locked})`);
    if (spread(dye) > 60) assert.ok(spread(locked) > 25 && spread(locked) < 0.7 * spread(dye) && locked.indexOf(Math.max(...locked)) === dye.indexOf(Math.max(...dye)), `${name}: still that colour, but greyed (${locked})`);
    assert.ok(lines.length && lines.every((c) => c.match(/\d+/g).every((v, k) => +v < locked[k])), `${name}: a darker line of the same colour (${lines[0]})`);
  }
});

test("Pieces apart works on the marketplace's designs too: each piece knows its way out and where its label sits", () => {
  const M = { height:175, bust:87, waist:65, hip:93, hipDepth:20, upperArm:30 }, body = mannequinProfile({ heightCm:175, bust:87, waist:65, hip:93, hipDepth:20 });
  for (const id of ["overture","meadow","amarena","encore","daisy","glacier","riot"]) {
    const item = pieces.find(p=>p.id===id);
    const drafts = item.parts.map(p=>draftModule(p.kind,{fit:{mode:"measure"},measurements:M,cut:p.cut||{},drape:p.drape||"medium"}).draft);
    for (const m of buildOutfit(drafts,body,{display:"luxe"}).modules) {
      assert.ok(m.explode && Math.abs(Math.hypot(...m.explode.axis)-1)<1e-6 && Number.isFinite(m.explode.distCm), `${id} ${m.kind}: the way out`);
      assert.equal(m.explode.distCm>0, !/-base$/.test(m.kind), `${id} ${m.kind}: the bases stay, the rest comes away`);
      assert.ok(m.labelAnchor.every(Number.isFinite), `${id} ${m.kind}: the label`);
    }
  }
});

test("a top and sleeves that were not made for each other are redrawn to one armhole, and the answer says so", () => {
  const says = / I redrew the patterns so the top and the sleeves fit each other, with one ([\d.]+) cm zip at each armhole\./;
  const page = sample("tee-mini"), one = kind => pieces.filter(p=>p.parts[0].kind===kind);
  assert.doesNotMatch(tryPiece(page,"vow").message, says, "a top alone: nothing to fit it to");
  const zips = new Set();
  for (const id of ["souffle","sonnet"]) {
    zips.add(says.exec(tryPiece(page,id).message)?.[1]);
    for (const top of one("bodice")) zips.add(says.exec(tryPiece(page,top.id).message)?.[1]); // the sleeves stay on
  }
  assert.deepEqual([...zips], ["41.5"], "the sample figure's one armhole, whoever designed the two");
  // skirt lengths and legs say what stays in place instead
  assert.doesNotMatch(tryPiece(page,one("skirt-length")[0].id).message, says);
});
