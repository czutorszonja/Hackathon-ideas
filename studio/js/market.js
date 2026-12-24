// One marketplace inside Studio. The same cuts are used by the catalogue, Ask and the stage.
import { catalogue, choices, compatibility, fabrics, familyOf, forgetMatches, inStyle, joinText, constructionOf,
  kindNames, listingKey, listings, lookup, makerGroups, matchBrief, matchingCloth, moduleId, replacedBy, royalty, styles,
  suggestion, suggestedCloth, tryPiece, zipOn } from "./collective.js";
import { zipSketch } from "./zip-sketch.js";
import { drawSamples, linkFittingColours } from "./colour-picker.js";
import { asFace, wornCloth } from "./swatches.js";
import { fabricWhy } from "./stylist.js";
import { HOURLY, INSIDE, madeToOrder } from "./prices.js";
import { baseOf } from "./assembly.js";
import { App, StudioPage } from "./app.js";

const $ = id => document.getElementById(id);
const node = (tag, cls, text) => {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text != null) el.textContent = text;
  return el;
};
const money = pennies => "£"+(pennies/100).toFixed(2);
const saleKey = "szugar.licences.v1";
const partOf = item => item.parts[0].kind;
let slot = "all", selected, stage, featured = [], featuredBrief = "";
let model = null;
async function studio() {
  if (!model) model = import("./app.js").then(async ({App}) => {
    const view = await App.viewReady;
    view.openFirst();
    linkFittingColours(App.page);
    App.page.onChange(() => { markWorn(App.page); followFigure(App.page); });
    // the 3D stage draws the personalised previews, so it starts here too (it would otherwise wait
    // for the studio to scroll into view)
    if (!App.page.previewController && typeof view.startPreview === "function") {
      view.startPreview();
      try { await view.previewLoading; await App.page.previewController?.whenReady?.(); } catch { /* the photographs stay */ }
      if (location.hash==="#market") refresh();
    }
    return App.page;
  });
  return model;
}
function sales() {
  try {
    const saved = JSON.parse(localStorage.getItem(saleKey) || "[]");
    return saved.filter(s=>typeof s?.id === "string" && typeof s.name === "string" && Number.isSafeInteger(s.cents));
  } catch { return []; }
}
function persist(key, rows) {
  try { localStorage.setItem(key,JSON.stringify(rows)); return true; }
  catch { return false; }
}
// Personalised previews: a design in another cloth than its maker's is photographed again in that cloth, on
// hangers like its own photograph (preview3d renderHung, off the stage), one at a time, cached per design
// and cloth. Never a flat colour filter, never a change to the listing's own photograph. Where the 3D stage cannot draw, the maker's photograph stays.
// Once the visitor has described or measured themselves, every design is drawn on their own figure instead, in its maker's cloth too, as its card comes into view; the photographs are one click away.
const previews = new Map();
const queue = [];
let drawing = false;
let photographs = false; // the visitor asked for the makers' photographs back
/** The figure the previews are drawn on: "" is none, the photographs on hangers. */
const figureOf = (page) => (!page || page.measurementSource === "starter" ? "" : JSON.stringify([page.measurements, page.figure, page.useScanBody && page.scanBody ? page.scanBody.id : 0]));
const onVisitor = () => !!stage && !photographs && figureOf(stage) !== "" && canPreview();
let drawnOn = "";
/** The figure has changed: earlier drawings are of someone else, so they go, and what is open is drawn again. */
function followFigure(page) {
  const now = figureOf(page);
  if (now === drawnOn) return;
  drawnOn = now;
  previews.clear();
  queue.length = 0;
  photographs = false;
  stage = stage || page;
  sayFigure();
  renderMatches();
  if (location.hash !== "#market") return;
  refresh();
  if ($("mk-piece")?.open && selected) swatch();
}
/** Someone who described or measured themselves on another page finds the grid on that figure already. */
function knownFigure() {
  if (App.page && figureOf(App.page) && figureOf(App.page) !== drawnOn) studio().then(followFigure);
}
/** The line over the grid: whose figure this is, and the way back. */
function sayFigure() {
  const st = stage && figureOf(stage) ? stage.getState() : null;
  $("mk-body-line").textContent = !st ? "See every piece on your own figure" : photographs ? "Shown as photographed, on hangers" : st.figure ? `Shown on your figure: ${st.figure.said}` : "Shown on your measurements";
  $("mk-body-photos").hidden = !st;
  $("mk-body-photos").textContent = photographs ? "Show them on my figure" : "Show the photographs";
  $("mk-body-go").textContent = st ? "Change" : "Show me";
  $("mk-key").textContent = st && !photographs ? "Each piece is drawn on your figure, in its maker's cloth." : "Every piece hangs on its own, as it is sold, cut from its own pattern.";
}
const nearby = typeof IntersectionObserver === "function" ? new IntersectionObserver((seen) => {
  for (const x of seen) {
    if (!x.isIntersecting) continue;
    nearby.unobserve(x.target);
    const job = waiting.get(x.target);
    if (job) enqueue(job);
  }
}, { rootMargin: "300px 0px" }) : null;
const waiting = new WeakMap();
const SHOT = { yawDeg: 22, framing: { preset: "full" }, light: "studio", motion: "still", phase: 0 };
function canPreview() {
  const ctl = stage?.previewController;
  return !!ctl && ctl.isWebGLAvailable !== false && typeof ctl.renderHung === "function";
}
// On a visitor's figure with nothing on yet, a design is worn with the studio's sample pieces in plain pearl,
// never alone on a bare torso.
const PLAIN = { side1: { fabric: "wool-crepe", colour: "pearl" }, side2: { fabric: "wool-crepe", colour: "pearl" } };
let plainSample = null;
function sampleAround(item) {
  if (!plainSample) {
    const ghost = new StudioPage();
    if (!ghost.loadSample("capsule", { fitting: true }).ok) return [];
    for (let i = 0; i < ghost.modules.length; i++) ghost.setCloth(i, PLAIN);
    plainSample = ghost;
  }
  const replaced = replacedBy(plainSample, item);
  return plainSample.modules.filter(x=>!replaced.includes(x.uid));
}
// the part of a 720 × 1200 shot on the visitor's figure that shows each kind of garment
function frameOf(item) {
  const kind = item.parts[0].kind;
  if (kind === "bodice") return [170, 205, 550, 585];
  if (kind === "sleeve") return [30, 190, 690, 850];
  const length = item.parts.map(p=>p.cut?.skirt?.length || p.cut?.leg?.length).find(Boolean) || "";
  if (!length) return [150, 440, 570, 860];
  return length === "knee" ? [110, 440, 610, 940] : [20, 440, 700, 1120];
}
const PREVIEW_W = 720, PREVIEW_H = 1200, TILE = 600;
function cropped(url, item) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const [x0, y0, x1, y1] = frameOf(item);
        const canvas = node("canvas");
        canvas.width = TILE; canvas.height = TILE;
        canvas.getContext("2d").drawImage(img, x0, y0, x1 - x0, y1 - y0, 0, 0, TILE, TILE);
        resolve(canvas.toDataURL("image/webp", 0.86));
      } catch { resolve(url); }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}
// the design's pieces in the cloth, on what the figure keeps (try-on would give the same look); hung: only what
// they are drafted with, whatever is worn
function previewDrafts(item, key, hung = false) {
  const f = fabrics.find(x=>x.key===key);
  if (!f) return [];
  const replaced = replacedBy(stage, item);
  const kept = stage.modules.length && !hung ? stage.modules.filter(x=>!replaced.includes(x.uid)) : sampleAround(item);
  const parts = [];
  const kind = item.parts[0].kind;
  // a lone part needs what it attaches to, as try-on would bring it: the shelf's base (the sample tee
  // under sleeves, the mini under a panel), or the Atlas shorts under a leg
  const need = item.parts.length===1 ? baseOf(kind) : null;
  if (need && !kept.some(x=>x.kind===need)) {
    const shelf = !hung && stage.modules.length && typeof stage.baseFor==="function" ? stage.baseFor(kind) : null;
    const atlas = !shelf && kind==="trouser-leg" ? lookup("atlas") : null;
    if (shelf) kept.push(shelf);
    else if (atlas) parts.push(...atlas.parts.map((p,i)=>[atlas,p,i]));
  }
  parts.push(...item.parts.map((p,i)=>[item,p,i]));
  const made = parts.map(([it,p,i]) => {
    const outward = p.faceOut==="side2" ? "side2" : "side1";
    const faces = {...(p.faces || {side2:{colour:"black"}})};
    faces[outward] = asFace(f);
    // the uid names the design, as try-on does ("mk-<design>-<part>"): the decoration (decor.js recipeFor)
    // and the cloth rendering hang on it, so the preview is the garment the figure would wear
    return stage.checkSavedModule({kind:p.kind, cut:p.cut || {}, drape:p.drape, faces, faceOut:outward, name:it.name,
      uid:"mk-"+it.id+"-"+i, pieceId:"mk-"+it.id+"-"+i, look:stage.lookId, origin:"studio", reversible:p.reversible});
  });
  if (made.some(x=>!x || !x.faces)) return [];
  // the page's own draft builder: uids, faces and face out as the stage gets them
  return stage.previewDrafts([...kept, ...made]);
}
function showPreview(box, url) {
  const img = node("img");
  img.alt = "";
  img.src = url;
  const tag = node("span");
  tag.className = "mk-tag";
  tag.textContent = onVisitor() ? "On your figure" : box.closest("#mk-picture") ? "Styled for you" : "Styled";
  box.replaceChildren(img, tag);
  box.classList.add("is-styled");
}
function drawPreview(box, item, key) {
  const k = item.id+"|"+key;
  if (previews.get(k)) { showPreview(box, previews.get(k)); return; }
  if (previews.has(k)) return;
  // sixty designs on a new figure: only what is in or near the window is drawn
  if (nearby && onVisitor()) { waiting.set(box, {box,item,key,k}); nearby.observe(box); }
  else enqueue({box,item,key,k});
}
function enqueue(asked) {
  queue.push(asked);
  if (drawing) return;
  drawing = true;
  const step = () => {
    const job = queue.shift();
    if (!job) { drawing = false; return; }
    const done = () => {
      for (const j of [job, ...queue.filter(x=>x.k===job.k)]) if (previews.get(j.k) && j.box.isConnected) showPreview(j.box, previews.get(j.k));
      for (let i=queue.length-1; i>=0; i--) if (queue[i].k===job.k) queue.splice(i,1);
      setTimeout(step, 30);
    };
    if (previews.has(job.k)) { done(); return; }
    // (the card has gone: another filter, another figure)
    if (!job.box.isConnected && !queue.some(x=>x.k===job.k && x.box.isConnected)) { setTimeout(step, 0); return; }
    const who = drawnOn;
    let url = null;
    try {
      if (canPreview()) {
        const hung = !onVisitor(), ctl = stage.previewController, drafts = previewDrafts(job.item, job.key, hung);
        if (hung) {
          const tile = drafts.length ? ctl.renderHung(drafts, job.item.parts.map((_,i)=>"mk-"+job.item.id+"-"+i), {size:TILE}) : null;
          previews.set(job.k, tile || null); done(); return;
        }
        const out = drafts.length ? ctl.renderLookShots(drafts, [SHOT], {w:PREVIEW_W, h:PREVIEW_H, type:"image/webp", keepUids:true}) : [];
        url = (Array.isArray(out) && out[0]) || null;
      }
    } catch (err) { console.error(err); }
    if (!url) { previews.set(job.k, null); done(); return; }
    cropped(url, job.item).then((tile) => { if (who === drawnOn) previews.set(job.k, tile); done(); });
  };
  setTimeout(step, 0);
}
// The picture is the garment itself with its maker's finish (js/decor.js), each piece on a hanger of its own.
// In another cloth than the maker's, the same garment is drawn in that cloth (drawPreview).
function picture(item,choice=item.fabric) {
  const box = node("span","mk-image");
  if (item.set) {
    box.append(zipSketch(item.parts[0],fabrics.find(f=>f.key===choice)?.hex,matchingCloth(stage,partOf(item))?.hex));
  } else if (item.photo) {
    const img = node("img");
    img.alt = "";
    img.src = item.photo;
    box.append(img);
  } else {
    const cols = item.grid || 3;
    const step = 100/(cols-1);
    box.dataset.sheet = item.sheet || "editions";
    box.style.backgroundSize = cols*100+"% "+cols*100+"%";
    box.style.backgroundPosition = (item.image%cols)*step+"% "+Math.floor(item.image/cols)*step+"%";
    if (choice && stage && (choice!==item.fabric || onVisitor())) drawPreview(box,item,choice);
  }
  box.setAttribute("aria-hidden","true");
  return box;
}
function filterOptions() {
  const picker = $("mk-filter"), old = picker.value;
  const items = catalogue();
  const makers = [...new Set(items.map(i=>i.maker))].sort((a,b)=>a.localeCompare(b));
  const types = Object.entries(makerGroups).map(([id,name])=>new Option(name, "group:"+id));
  const names = node("optgroup");
  names.label="By name";
  names.append(...makers.map(m=>new Option(m,"name:"+m)));
  picker.replaceChildren(new Option("All makers",""), ...types, names);
  if ([...picker.options].some(o=>o.value===old)) picker.value=old;
  const style = $("mk-style");
  if (!style.options.length) style.replaceChildren(new Option("All styles",""),...styles.map(s=>new Option(s,s)));
}
function showSales() {
  const records = sales(), box = $("mk-sales");
  box.hidden = records.length===0;
  box.replaceChildren(node("h2",null,"Demo licences"));
  for (const s of records) box.append(node("p",null,s.name+" · "+s.maker+" earns "+money(s.cents)+" · Studio "+money(s.fee)));
}
// what a design comes to made to order, in the cloth it is shown in
const madeOf = (item,f) => madeToOrder(item,f,fabrics.find(x=>x.key===item.fabric));
// how much of the cloth outside, in words, and whether that is more than the shop lists
const blackToo = f => f.key===INSIDE;
const metresSaid = (f,m) => blackToo(f) ? Math.round((m.metres+m.inside)*10)/10+" m, both sides" : m.metres+" m, and "+m.inside+" m of black wool crepe inside";
const short = (f,m) => { const need=m && Math.round((m.metres+(blackToo(f) ? m.inside : 0))*10)/10; return f.stock>0 && need>f.stock ? ", and this needs "+need+" m" : ""; };
function refresh() {
  const maker = $("mk-filter").value;
  const items = catalogue()
    .filter(i=>!maker || maker==="name:"+i.maker || maker==="group:"+i.group)
    .filter(i=>inStyle(i,$("mk-style").value))
    .filter(i=>slot==="all" || slot===familyOf(i));
  const {ranked,note,zip} = matchBrief($("mk-query").value, items);
  const picks = new Map(ranked.map(({item})=>[item.id, suggestion(item,$("mk-query").value,stage)]));
  // a zip-on part is sketched on the figure's base; a design shown in other colours is drawn on the figure
  if ((zip || [...picks.values()].some(p=>p.by!=="maker")) && !stage) studio().then(page=>{stage=page;refresh();});
  // Keep the visitor’s own uploads first and open with the new edition.
  if (!$("mk-query").value.trim()) {
    const order = item=>item.photo ? 0 : item.sheet ? 1 : 2;
    ranked.sort((a,b)=>order(a.item)-order(b.item));
  }
  $("mk-total").textContent = ranked.length+" "+(ranked.length===1?"design":"designs");
  const tip = !zip || !ranked.length ? "" : zip==="skirt-length" ?
    "Keep your mini. Match its colour or pick a new shade for the panel." :
    "Keep your shorts. Match their colour or pick a new shade for the legs.";
  // what The Remnant Room has not got, said once
  const honest = [...new Set([...picks.values()].map(p=>p.note).filter(Boolean))].join(" ");
  $("mk-note").textContent = [tip,note,honest].filter(Boolean).join(" ");
  $("mk-note").hidden = !note && !tip && !honest;
  $("mk-empty").hidden = ranked.length>0;
  const cards = ranked.map(({item,hits})=>{
    const card=node("button","mk-card");
    card.type="button";
    const head=node("span","mk-photo");
    const pick=picks.get(item.id);
    const choice=pick.key;
    head.append(picture(item,choice),node("span","mk-ticket",item.maker));
    const name=node("span","mk-name");
    const tags=item.tags.split(/[ ,]+/).filter(Boolean).slice(0,3);
    const cloth=fabrics.find(f=>f.key===choice);
    const made=madeOf(item,cloth), cost=node("span","mk-cost");
    if (made) cost.append(node("b",null,"£"+made.total+" made"));
    cost.append(node("span",null,"£"+item.price+" pattern"));
    name.append(node("strong",null,item.name),cost);
    const detail=node("span","mk-desc",item.set ? joinText(item) : item.description);
    card.append(head,name,node("span","mk-attr",item.group+" · "+(cloth ? (choice===item.fabric?"":"Styled: ")+cloth.name : kindNames[partOf(item)])));
    // why the stylist shows it so, and what the shop has not got
    if (cloth && choice!==item.fabric) card.append(node("span","mk-why",[pick.why ? pick.why[0].toUpperCase()+pick.why.slice(1)+"." : "", pick.note || ""].filter(Boolean).join(" ")));
    card.append(detail,node("span","mk-tags",item.set ? (item.set.name===item.name ? "" : "From "+item.set.name) : item.parts.length>1 ? joinText(item) : (hits.length ? hits.slice(0,4) : tags).join("  /  ")));
    card.addEventListener("click",()=>openPiece(item));
    return card;
  });
  $("mk-grid").replaceChildren(...cards);
  showSales();
}
function setSlot(s) {
  slot=s;
  for (const btn of $("mk-tabs").children) btn.setAttribute("aria-pressed",String(btn.dataset.slot===slot));
  refresh();
}
function propose(brief) {
  $("mk-filter").value="";
  $("mk-style").value="";
  $("mk-query").value=brief;
  setSlot("all");
}

let picked=false, styled=null; // the stylist's pick for the open design, given the figure
function setMode(which) {
  $("mk-original").setAttribute("aria-pressed",String(which==="original"));
  $("mk-styled").setAttribute("aria-pressed",String(which==="styled"));
}
// what the open design is shown in, and why: the maker's own, the stylist's reasons, or the visitor's choice
function explain() {
  const key=$("mk-fabric").value, f=fabrics.find(x=>x.key===key);
  if (!f) { $("mk-why").textContent=""; return; }
  const own=key===selected.fabric;
  const mine=styled && styled.key===key && styled.by!=="maker";
  const lead=own ? "As "+selected.maker+" made it: "+f.name+"." : mine ? f.name+": "+styled.why+"." : "Your choice: "+f.name+". The maker made it in "+(fabrics.find(x=>x.key===selected.fabric)?.name.toLowerCase() || "its own cloth")+".";
  const honest=styled && styled.key===key && styled.note ? " "+styled.note : "";
  const stock=!own && f.stock<=0 ? " On request at The Remnant Room (none listed)." : "";
  $("mk-why").textContent=lead+honest+stock+" "+fabricWhy(selected,key);
  setMode(own && !picked ? "original" : "styled");
}
function swatch() {
  const f=fabrics.find(f=>f.key===$("mk-fabric").value);
  if (selected.set || !selected.photo) $("mk-picture").replaceChildren(picture(selected,f?.key));
  $("mk-swatch").style.background=f?.hex || "transparent";
  drawSamples($("mk-swatches"),partOf(selected),f?.key,selected.fabric,stage,key=>{
    $("mk-fabric").value=key;
    picked=true;
    swatch();
  });
  const made=madeOf(selected,f);
  $("mk-stock").textContent=f ? "£"+f.price+"/m · "+f.width+" cm wide · "+(f.stock>0?f.stock+" m listed"+short(f,made):"On request")+"." : "Use the maker’s original colours.";
  $("mk-made").hidden=!made;
  if (made) $("mk-made").replaceChildren(node("b",null,"About £"+made.total+" made to order"),node("span",null,"£"+selected.price+" pattern, £"+Math.round(made.cloth)+" cloth ("+metresSaid(f,made)+"), £"+made.making+" making ("+made.hours+" h)"));
  explain();
  $("mk-request").hidden=true;
}
// The request summary: the design as the visitor has it, with the maker's pattern fee, the cloth and
// its availability kept apart, and the demo said plainly. Nothing is ordered.
function requestSummary() {
  const f=fabrics.find(x=>x.key===$("mk-fabric").value);
  const pattern=selected.set || selected;
  const own=!f || f.key===selected.fabric;
  const made=fabrics.find(x=>x.key===selected.fabric);
  const box=$("mk-request");
  box.replaceChildren(node("h3",null,"Request summary · made to order"));
  box.append(node("p",null,selected.name+" by "+selected.maker+(selected.set ? ", from "+selected.set.name : "")+". "+(own ? "The original version"+(made ? " in "+made.name.toLowerCase() : "")+"." : "Your version in "+f.name.toLowerCase()+(made ? "; the maker made it in "+made.name.toLowerCase() : "")+".")));
  const cost=madeOf(selected,f);
  if (f) box.append(node("p",null,"Cloth: "+f.name+", £"+f.price+"/m, "+f.width+" cm wide, "+(f.stock>0 ? f.stock+" m listed at The Remnant Room"+short(f,cost) : "on request at The Remnant Room, none listed")+". "+(cost ? "It takes about "+metresSaid(f,cost)+": "+money(cost.cloth*100)+"." : "The fitted pattern says how many metres.")));
  if (styled && f && styled.key===f.key && styled.note) box.append(node("p",null,styled.note));
  if (f && !own) box.append(node("p",null,fabricWhy(selected,f.key)));
  box.append(node("p",null,"Pattern licence: £"+pattern.price+", of which "+selected.maker+" receives "+money(Math.round(pattern.price*100*royalty))+". The maker’s listing and pattern stay as they are; this version is cut from the same pattern, to your fit."));
  if (cost) box.append(node("p",null,"Making: about "+cost.hours+" hours at £"+HOURLY+" an hour, £"+cost.making+"."),node("p","mk-sum","Made to order: about £"+cost.total+"."));
  box.append(node("p","mk-demo","Demo: this is a summary to take to the studio, not an order. Nothing is bought and no payment is taken."));
  box.hidden=false;
}
function price() {
  const sold=sales().find(s=>s.id===(selected.set || selected).id);
  const pay=Math.round(selected.price*100*royalty);
  $("mk-share").textContent=(sold?"Demo licence recorded. ":"Demo only. ")+selected.maker+" receives "+money(pay)+" of the £"+selected.price+" pattern fee. "+
    (selected.set ? "The fee covers both pieces. " : "")+"Cloth and making are separate.";
  $("mk-buy").textContent=sold?"Licensed":"Demo licence · £"+selected.price;
  $("mk-buy").disabled=!!sold;
  $("mk-confirm").hidden=true;
}
// the photographs on the home page open their own design here
document.addEventListener("click",e=>{
  if (e.ctrlKey||e.metaKey||e.shiftKey) return; // it opens in another tab or window
  const id=e.target.closest?.("a[data-design]")?.dataset.design;
  if (id && lookup(id)) openPiece(lookup(id));
});
async function openPiece(item,choice,manual=false) {
  selected=item;
  picked=manual;
  stage=await studio();
  if (selected!==item) return;
  styled=suggestion(item,$("mk-query").value,stage);
  choice ??= styled.key;
  const set=item.set || item;
  const skirt=partOf(set)==="skirt-base";
  $("mk-scope").hidden=set.parts.length<2;
  $("mk-whole").textContent=skirt?"Whole skirt":"Whole trousers";
  $("mk-only").textContent=skirt?"Panel only":"Legs only";
  $("mk-whole").setAttribute("aria-pressed",String(!item.set));
  $("mk-only").setAttribute("aria-pressed",String(!!item.set));
  $("mk-wear").textContent=item.set ? (skirt ? "Zip onto my mini" : "Zip onto my shorts") : "Try on";
  if (!item.set) $("mk-picture").replaceChildren(picture(item,choice));
  $("mk-by").textContent=item.maker+" · "+item.group;
  $("mk-title").textContent=item.name;
  $("mk-copy").textContent=item.set ? (skirt ? "Keep your mini and swap just the panel below it." :
    "Keep your shorts and swap just the legs.") : item.description;
  const how=onVisitor() && !item.photo ? "on your figure" : item.parts?.length>1 ? "as two pieces, each on its own hanger" : "on a hanger";
  $("mk-styling").textContent=item.finishing ?
    `Shown ${how}, with ${item.finishing}. The pattern gives you the cut; you add the finish after sewing.` :
    `Shown ${how}. The pattern gives you the cut.`;
  // what the pattern earns about the join (js/join-facts.js), for the wearer's own fit once the studio is up
  const built = stage ? constructionOf(item,stage) : "";
  $("mk-join").textContent=(item.set ? "From "+set.name+" by "+set.maker : joinText(item))+(built ? " · "+built : "");
  $("mk-msg").textContent="";
  $("mk-remove").hidden=!item.photo;
  $("mk-remove").textContent="Remove my listing";
  const select=$("mk-fabric"), first=choices(item);
  const preferred=fabrics.find(f=>f.key===choice);
  if (preferred && !first.includes(preferred)) first.unshift(preferred);
  const favourites=node("optgroup"); favourites.label="Suggested for this cut";
  const rest=node("optgroup"); rest.label="All other cloth";
  for (const f of [...first,...fabrics.filter(x=>!first.includes(x))]) {
    (first.includes(f)?favourites:rest).append(new Option(f.name+(f.stock?"":" · on request"),f.key));
  }
  select.replaceChildren(favourites,rest);
  if (!item.fabric) select.prepend(new Option("Original colours",""));
  select.value=choice;
  swatch();
  price();
  const modal=$("mk-piece");
  if (!modal.open) { modal.showModal(); modal.scrollTop=0; }
  $("mk-wear").disabled=true;
  const check=compatibility(stage,item);
  if (item.set && check.ok) {
    // (nothing on the figure to zip onto yet: the visitor's own mini or shorts go on with it)
    const base=stage.modules.find(m=>m.kind===partOf(set)) || stage.baseFor?.(item.parts[0].kind);
    if (base) $("mk-join").textContent=stage.nameOf(base)+" + "+item.name;
  }
  $("mk-wear").disabled=!check.ok;
  if (!check.ok) $(item.set ? "mk-join" : "mk-msg").textContent=check.reason;
}

$("mk-only").addEventListener("click",()=>{
  if (!selected.set) openPiece(zipOn(selected),picked ? $("mk-fabric").value : undefined,picked);
});
$("mk-whole").addEventListener("click",()=>{
  if (selected.set) openPiece(selected.set,picked ? $("mk-fabric").value : undefined,picked);
});
$("mk-fabric").addEventListener("change",()=>{picked=true;swatch();});
$("mk-original").addEventListener("click",()=>{
  if (!selected.fabric) return;
  $("mk-fabric").value=selected.fabric;
  picked=false;
  swatch();
});
$("mk-styled").addEventListener("click",()=>{
  if (!styled) return;
  $("mk-fabric").value=styled.key;
  picked=false;
  swatch();
  if (styled.key===selected.fabric) $("mk-msg").textContent="The stylist keeps the maker’s cloth here: "+styled.why+".";
});
$("mk-order").addEventListener("click",()=>{
  requestSummary();
  $("mk-request").scrollIntoView({block:"nearest",behavior:"smooth"});
});
$("mk-wear").addEventListener("click",()=>{
  const result=tryPiece(stage,selected.id,$("mk-fabric").value);
  if (!result.ok) { $("mk-msg").textContent=result.reason; return; }
  $("mk-piece").close();
  location.hash="#create"; // the fitting is on the studio's mannequin
  markWorn(stage);
});
$("mk-buy").addEventListener("click",()=>{
  $("mk-confirm").hidden=false;
  $("mk-pay").focus();
});
$("mk-cancel").addEventListener("click",()=>{ $("mk-confirm").hidden=true; $("mk-buy").focus(); });
$("mk-pay").addEventListener("click",()=>{
  const previous=sales();
  const pattern=selected.set || selected;
  if (previous.some(s=>s.id===pattern.id)) return price();
  const cents=Math.round(selected.price*100*royalty);
  if (!persist(saleKey,[...previous,{id:pattern.id,name:pattern.name,maker:pattern.maker,cents,fee:pattern.price*100-cents}])) {
    $("mk-msg").textContent="This browser could not save the demo licence."; return;
  }
  price();
  showSales();
  $("mk-msg").textContent="No charge. Try the piece on, then choose Pattern PDF for your own fit.";
});
$("mk-remove").addEventListener("click",()=>{
  const button=$("mk-remove");
  if (button.textContent!=="Confirm removal") { button.textContent="Confirm removal"; return; }
  if (!persist(listingKey,listings().filter(i=>i.id!==selected.id))) {
    $("mk-msg").textContent="Could not remove this listing."; return;
  }
  $("mk-piece").close();
  clearMatches();
  filterOptions();
  refresh();
});

// Save a small re-encoded image. The browser discards file names and camera metadata.
// No body scan or reference image is ever picked from the workspace automatically.
async function uploadImage(file) {
  if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size>8000000) throw Error("Choose a JPEG, PNG or WebP under 8 MB.");
  const bitmap=await createImageBitmap(file);
  try {
    const canvas=node("canvas");
    const ratio=Math.min(1,720/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*ratio));
    canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#f5e9d9";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas.toDataURL("image/jpeg",.86);
  } finally { bitmap.close(); }
}
const form=$("mk-upload"), fields=form.elements;
function payout() { $("mk-cut").textContent="Your 80% share · "+money(Math.round((fields.price.valueAsNumber || 0)*100*royalty)); }
fields.price.addEventListener("input",payout);
$("mk-publish").addEventListener("click",async()=>{
  stage=await studio();
  form.reset();
  fields.part.replaceChildren(...stage.modules.map(m=>new Option(stage.nameOf(m),m.uid)));
  $("mk-form-msg").textContent=stage.modules.length?"":"Create a look first, then list a piece.";
  form.querySelector("[type=submit]").disabled=!stage.modules.length;
  payout();
  $("mk-create").showModal();
});
form.addEventListener("submit",async e=>{
  e.preventDefault();
  const submit=form.querySelector("[type=submit]");
  submit.disabled=true;
  const formMsg=$("mk-form-msg");
  formMsg.textContent="";
  try {
    const m=stage.modules.find(m=>m.uid===fields.part.value);
    if (!m) throw Error("Pick a piece on your current mannequin.");
    const strings=["maker","title","tags","description"].map(key=>fields.namedItem(key).value.trim());
    if (strings.some(s=>!s)) throw Error("Fill in the name, title, description and tags.");
    const [maker,name,tags,description]=strings;
    const price=fields.price.valueAsNumber;
    const {cutFromOptions}=await import("./design-spec.js");
    const part={kind:m.kind,cut:m.cut || cutFromOptions(m.kind,m.options),faces:m.faces || stage.faces,
      faceOut:m.faceOut,drape:m.drape,reversible:m.reversible};
    const photo=await uploadImage(fields.photo.files[0]);
    if (!$("mk-create").open) return;
    const id="own-"+crypto.randomUUID().slice(0,20);
    const face=part.faces[part.faceOut || "side1"];
    const fabric=fabrics.find(f=>f.fabric===face?.fabric && f.colour===face?.colour)?.key || "";
    const entry={id,name,maker,price,group:"Independent",description,tags,photo,parts:[part],fabric};
    if (!persist(listingKey,[entry,...listings()])) throw Error("Browser storage is full or unavailable. Remove a listing or try a smaller photo.");
    $("mk-create").close();
    form.reset();
    filterOptions(); propose("");
    $("mk-total").textContent="Published in this browser · "+name;
    $("mk-grid").firstElementChild?.focus();
  } catch (err) { formMsg.textContent=err.name==="Error"?err.message:"The picture couldn’t be read. Try another file."; }
  finally { submit.disabled=false; }
});

for (const btn of document.querySelectorAll(".mk-close")) btn.addEventListener("click",()=>btn.closest("dialog").close());
$("mk-search").addEventListener("submit",e=>{e.preventDefault();refresh();$("mk-total").scrollIntoView({block:"nearest"});});
$("mk-query").addEventListener("input",refresh);
$("mk-filter").addEventListener("change",refresh);
$("mk-style").addEventListener("change",refresh);
$("mk-tabs").addEventListener("click",e=>{if(e.target.dataset.slot)setSlot(e.target.dataset.slot);});
for (const b of document.querySelectorAll(".mk-examples button")) b.addEventListener("click",()=>propose(b.textContent));
$("mk-empty").querySelector("button").addEventListener("click",()=>propose(""));
$("mk-ask").addEventListener("click",async()=>{
  window.UX.ask.go();
  await window.SZUGAR_ASK.ready();
  const input=$("ns-input");
  if (input && !input.value) {
    const maker=$("mk-filter").value;
    const style=$("mk-style").value;
    const kind={bodice:"tops",sleeves:"sleeves",skirt:"skirts",trousers:"trousers"}[slot];
    const by=maker.startsWith("group:") ? "from "+makerGroups[maker.slice(6)] : maker ? "by "+maker.slice(5) : "";
    const brief=[style && style+" style",kind,by,$("mk-query").value.trim()].filter(Boolean).join(" · ");
    const request = /^(keep|browse|show|find|suggest|what|recommend)\b/i.test(brief) ? brief :
      "Browse the collective for "+(brief || "purple Gothic pieces with a modern metallic edge");
    input.value=request.slice(0,500);
    input.dispatchEvent(new Event("input",{bubbles:true}));
  }
  input?.focus({preventScroll:true});
});

function markWorn(page) {
  const worn=new Set(page.modules.map(m=>m.uid));
  const items=catalogue();
  for (const b of document.querySelectorAll("[data-match]")) {
    const item=lookup(b.dataset.match,items);
    const on=!!item && item.parts.every((_,i)=>worn.has(moduleId(item,i)));
    b.classList.toggle("is-worn",on);
    if (item?.set) {
      const current=on && wornCloth(page,page.modules.find(m=>m.uid===moduleId(item)));
      b.querySelector(".mk-image").replaceWith(picture(item,current?.key || suggestedCloth(item,featuredBrief,page)));
    }
  }
}
function clearMatches(reset=true) {
  if (reset && stage) forgetMatches(stage);
  featured=[];
  featuredBrief="";
  $("mk-strip")?.remove();
}
function renderMatches() {
  if (!featured.length) return;
  const originals=catalogue();
  const id="mk-strip", anchor=document.querySelector("#agent-app .ask-try");
  if (anchor) {
    $(id)?.remove();
    const row=node("div","mk-hits");
    row.id=id;
    for (const hit of featured) {
      const item=lookup(hit.id,originals);
      if (!item) continue;
      const b=node("button","mk-hit");
      b.type="button"; b.dataset.match=item.id;
      b.setAttribute("aria-label","View "+item.name+" by "+item.maker);
      b.append(picture(item,hit.swatch),node("span",null,item.name));
      b.addEventListener("click",()=>{
        const current=stage && wornCloth(stage,stage.modules.find(m=>m.uid===moduleId(item)));
        openPiece(item,current?.key || suggestedCloth(item,featuredBrief,stage));
      });
      row.append(b);
    }
    const clear=node("button","mk-clear","×");
    clear.setAttribute("aria-label","Dismiss matches");
    clear.addEventListener("click",clearMatches);
    row.append(clear);
    anchor.after(row);
  }
}
window.addEventListener("szugar:matches",async e=>{
  clearMatches(false);
  featured=e.detail.matches;
  featuredBrief=e.detail.query;
  propose(e.detail.query.replace(/^browse the collective for /i,""));
  renderMatches();
  markWorn(await studio());
});
document.addEventListener("click",e=>{if(e.target.closest("#ns-newchat")) clearMatches();});
// When the answer lists the designs as cards, each card gets its picture and the row of pictures
// under the chat would only repeat them, so it goes. It stays when the answer is plain text.
new MutationObserver(()=>{
  let shown=false;
  for (const b of document.querySelectorAll("#agent-app .ns-w-choice:not([data-pictured])")) {
    const name=b.querySelector(".ns-w-ctitle")?.textContent.trim();
    const item=name && catalogue().find(i=>i.name===name);
    if (!item) continue;
    b.dataset.pictured="";
    const pic=picture(item,featured.find(f=>f.id===item.id)?.swatch);
    pic.setAttribute("aria-hidden","true");
    b.prepend(pic);
    shown=true;
  }
  if (shown) $("mk-strip")?.remove();
}).observe(document.getElementById("agent-app"),{childList:true,subtree:true});
window.addEventListener("szugar:view",({detail})=>{
  if (detail.view==="market") { filterOptions(); refresh(); knownFigure(); }
});
document.addEventListener("ux:ask",async e=>{
  if (!e.detail.open || stage) return;
  stage=await studio();
  markWorn(stage);
});
$("mk-body").addEventListener("submit",async e=>{
  e.preventDefault();
  const input=$("mk-body-say");
  if (!input.value.trim()) { input.focus(); return; }
  const page=await studio();
  stage=stage || page;
  const r=page.describeBody(input.value);
  $("mk-note").textContent=r.ok ? r.note : r.reason;
  $("mk-note").hidden=false;
  if (r.ok) input.value="";
});
$("mk-body-photos").addEventListener("click",()=>{ photographs=!photographs; sayFigure(); refresh(); });
if (location.hash==="#market") { filterOptions(); refresh(); knownFigure(); }
