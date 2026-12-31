// One marketplace inside Studio. The same cuts are used by the catalogue, Ask and the stage.
import { basePart, catalogue, choices, compatibility, everyFabric as fabrics, familyOf, forgetMatches, inStyle, joinText, constructionOf,
  kindNames, listingKey, listings, lookup, makerGroups, matchBrief, matchingCloth, moduleId, replacedBy, styles,
  suggestion, suggestedCloth, tryPiece, inReview, zipOn, zipsOn } from "./collective.js";
import { zipSketch } from "./zip-sketch.js";
import { drawSamples } from "./colour-picker.js";
import { asFace, wornCloth } from "./swatches.js";
import { fabricWhy } from "./stylist.js";
import { HOURLY, INSIDE, madeToOrder } from "./prices.js";
import { baseOf } from "./assembly.js";
import { App, StudioPage } from "./app.js";
import { MARKS } from "./piece-marks.js";
import { SIZE_MARKS } from "./size-marks.js";
import { shownSize, isShaped, sizeOption, CHART } from "./shown-size.js";
import { leftoversOf } from "./ordered-leftovers.js";
import { cutPictures, many } from "./small-makes.js";
import { uploadImage } from "./small-photo.js";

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
let slot = "all", selected, stage, featured = [], featuredBrief = "", fromChat = ""; // (fromChat: the search the chat wrote)
let model = null;
async function studio() {
  if (!model) model = import("./app.js").then(async ({App}) => {
    const view = await App.viewReady;
    view.openFirst();
    App.page.onChange(() => { markWorn(App.page); followFigure(App.page); });
    watched = App.page;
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
// Every design has two pictures: on the mannequin, with what zips off coming off (preview3d renderPieces, js/apart.js),
// and each piece on a hanger of its own (renderHung, js/hanger.js). In another cloth than its maker's a design is drawn again
// in that cloth, off the stage, one at a time, cached per design, cloth and picture. Never a flat colour filter, never a
// change to the listing's own photographs. Where the 3D stage cannot draw, the maker's photograph stays.
// "Shown on": one size for the whole page. Every design was photographed on each UK size too (media/collective/uk<size>/), so
// all the pictures change together and none waits to be drawn. The size is the page's own figure (shown-size.js): said in the
// chat or chosen here, it is the same everywhere. Only an opened design is drawn on the visitor's exact shape.
const VIEWS = { worn:"On the mannequin", hung:"On the hanger" };
const otherView = v => v==="worn" ? "hung" : "worn";
const viewKey = "szugar.market.view.v1";
let shownAs = ""; // the visitor's preference: "worn", "hung", or "" for the picture that suits each design
try { const kept=localStorage.getItem(viewKey); if (Object.hasOwn(VIEWS,kept)) shownAs=kept; } catch { /* no storage: mixed */ }
const turned = new Map(); // a design whose picture the visitor has turned to the other one
const wholeOf = item => item.set || item;
// A top, a mini or a pair of shorts reads best on its hanger; what zips onto something is shown zipping on.
const viewOf = item => turned.get(wholeOf(item).id) || shownAs || (wholeOf(item).parts.length<2 && !baseOf(partOf(item)) ? "hung" : "worn");
const previews = new Map();
const queue = [];
let drawing = false;
const sizeKey = "szugar.market.size.v1";
/** The UK size every picture is on, or null for the studio's own mannequin. */
const sizeShown = () => shownSize(App.page);
/** The figure the previews are drawn on: "" is the studio's own mannequin. */
const figureOf = (page) => (!page || page.measurementSource === "starter" ? "" : JSON.stringify([page.measurements, page.figure, page.useScanBody && page.scanBody ? page.scanBody.id : 0]));
/** Whether an opened design is drawn on the visitor's own figure: when it is more than a dress size (a shape, their measurements). */
const onVisitor = () => !!stage && isShaped(stage) && canPreview();
let drawnOn = "";
/** The figure has changed: earlier drawings are of someone else, so they go, and what is open is drawn again. */
function followFigure(page) {
  const now = figureOf(page);
  if (now === drawnOn) return;
  drawnOn = now;
  previews.clear();
  queue.length = 0;
  sayFigure();
  if (location.hash !== "#market") return;
  if (stage) renderMatches();
  refresh();
  if ($("mk-piece")?.open && selected) swatch();
}
let watched = null;
/** Someone who gave their size on another page, or chose one here before, finds every picture on it already. */
function knownFigure() {
  if (!App.page) return;
  if (watched !== App.page) { watched = App.page; App.page.onChange(() => followFigure(App.page)); }
  let kept = "";
  try { kept = localStorage.getItem(sizeKey) || ""; } catch { /* no storage: the studio's mannequin */ }
  if (App.page.measurementSource === "starter" && CHART.includes(Number(kept))) size(kept); else { followFigure(App.page); sayFigure(); }
}
/** That size on the figure. The visitor's own first look comes first: a size alone must not leave the site's sample on it. */
async function size(uk) {
  const view=await App.viewReady;
  view.openFirst();
  if (uk) App.page.describeBody("UK "+uk); else App.page.sampleFigure();
  followFigure(App.page);
  sayFigure();
}
function showFigureForm(on) {
  $("mk-body").hidden=!on;
  $("mk-body-open").setAttribute("aria-expanded",String(on));
}
$("mk-body-open").addEventListener("click",()=>{ showFigureForm($("mk-body").hidden); if (!$("mk-body").hidden) $("mk-body-say").focus(); });
$("mk-size").append(new Option("Studio mannequin",""), ...CHART.map(uk=>new Option(sizeOption(uk),String(uk))));
$("mk-size").addEventListener("change",()=>{
  const uk=$("mk-size").value;
  try { if (uk) localStorage.setItem(sizeKey,uk); else localStorage.removeItem(sizeKey); } catch { /* it holds for this visit */ }
  $("mk-note").hidden=true;
  size(uk);
});
/** The size over the grid, and the visitor's shape when they gave one. */
function sayFigure() {
  const page=App.page, uk=sizeShown(), shape=page && isShaped(page) && page.getState().figure;
  $("mk-size").value=uk ? String(uk) : "";
  $("mk-body-open").textContent=shape ? "Your shape: "+shape.said.replace(/^UK \d+(?:,\s*)?/,"") : page && isShaped(page) ? "Your measurements" : "Add my shape";
}
const nearby = typeof IntersectionObserver === "function" ? new IntersectionObserver((seen) => {
  for (const x of seen) {
    if (!x.isIntersecting) continue;
    nearby.unobserve(x.target);
    const job = waiting.get(x.target);
    if (job) enqueue(job);
  }
}, { rootMargin: "60px 0px" }) : null;
const waiting = new WeakMap();
const inWindow = (box) => { const r = box.getBoundingClientRect(); return r.width > 0 && r.bottom >= -60 && r.top <= innerHeight + 60; };
function canPreview() {
  const ctl = stage?.previewController;
  return !!ctl && ctl.isWebGLAvailable !== false && typeof ctl.renderPieces === "function";
}
// What a design is drafted with when it does not bring it itself (a sleeve needs an armhole, a panel a mini): the studio's sample.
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
const TILE = 600;
// the design's pieces in the cloth, and what they are drafted with, whatever is worn
function previewDrafts(item, key) {
  const f = fabrics.find(x=>x.key===key);
  if (!f) return [];
  const kept = sampleAround(item);
  const parts = [];
  const kind = item.parts[0].kind;
  // a lone part needs what it attaches to, as try-on would bring it: the sample tee under sleeves, the mini under
  // a panel, or the Atlas shorts under a leg
  const need = item.parts.length===1 ? baseOf(kind) : null;
  if (need && !kept.some(x=>x.kind===need)) {
    const atlas = kind==="trouser-leg" ? lookup("atlas") : null;
    if (atlas) parts.push(...atlas.parts.map((p,i)=>[atlas,p,i]));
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
function showPreview(box, drawn) {
  const img = node("img");
  img.alt = "";
  img.src = drawn.url;
  const tag = node("span","mk-tag", box.dataset.view==="worn" && onVisitor() ? "On your figure" : box.closest("#mk-picture") ? "Styled for you" : "Styled");
  box.replaceChildren(img, ...pieceMarks(box,drawn), tag);
  box.classList.add("is-styled");
}
function drawPreview(box, item, key, view) {
  const k = [item.id,key,view].join("|");
  if (previews.get(k)) { showPreview(box, previews.get(k)); return; }
  if (previews.has(k)) return;
  // (a picture takes a moment of the page's time: only what is in the window is drawn, and the open design first)
  if (nearby && !box.closest("#mk-picture")) { waiting.set(box, {box,item,key,view,k}); nearby.observe(box); }
  else enqueue({box,item,key,view,k});
}
let lastTouch = -Infinity;
for (const type of ["pointerdown","pointerup","keydown","wheel","touchmove","scroll"]) window.addEventListener(type,()=>{ lastTouch=performance.now(); },{passive:true,capture:true});
function enqueue(asked) {
  queue.push(asked);
  if (drawing) return;
  drawing = true;
  const step = () => {
    // a visitor who is clicking, typing or scrolling comes before the next picture
    if (queue.length && performance.now()-lastTouch < 350) { setTimeout(step, 120); return; }
    const open = queue.findIndex(j=>j.box.closest("#mk-picture")), job = queue.splice(Math.max(0,open),1)[0];
    if (!job) { drawing = false; return; }
    const done = () => {
      for (const j of [job, ...queue.filter(x=>x.k===job.k)]) if (previews.get(j.k) && j.box.isConnected) showPreview(j.box, previews.get(j.k));
      for (let i=queue.length-1; i>=0; i--) if (queue[i].k===job.k) queue.splice(i,1);
      setTimeout(step, 30);
    };
    if (previews.has(job.k)) { done(); return; }
    // (the card has gone: another filter, another figure)
    const cards = [job, ...queue.filter(x=>x.k===job.k)].filter(x=>x.box.isConnected);
    if (!cards.length) { setTimeout(step, 0); return; }
    // scrolled past, or another page is open: it waits until it is in the window again, and the page stays quick
    if (nearby && !cards.some(x=>x.box.closest("#mk-picture") || inWindow(x.box))) {
      for (let i=queue.length-1; i>=0; i--) if (queue[i].k===job.k) queue.splice(i,1);
      for (const x of cards) { waiting.set(x.box, x); nearby.unobserve(x.box); nearby.observe(x.box); }
      setTimeout(step, 0); return;
    }
    let drawn = null;
    try {
      const drafts = canPreview() ? previewDrafts(job.item, job.key) : [], ctl = stage?.previewController;
      if (drafts.length) drawn = ctl[job.view==="hung" ? "renderHung" : "renderPieces"](drafts, job.item.parts.map((_,i)=>"mk-"+job.item.id+"-"+i), {size:TILE, supersample:1});
    } catch (err) { console.error(err); }
    previews.set(job.k, drawn?.url ? drawn : null);
    done();
  };
  setTimeout(step, 0);
}
// The pieces of a two-piece design are numbered in both its pictures. When only one of them is chosen, the rest of the
// picture steps back: beside each other on hangers, above and below the open zip on the mannequin (its left half is the two together).
function pieceMarks(box, at) {
  if (!at?.marks || at.marks.length<2) return [];
  const only = box.dataset.only, off = only==="" || only===undefined ? null : 1-Number(only);
  const veil = (l,t,r2,b) => { const v=node("i","mk-veil"); v.style.inset=[t,1-r2,1-b,l].map(x=>(x*100).toFixed(2)+"%").join(" "); return v; };
  const veils = off===null ? [] : box.dataset.view==="hung" ? [off ? veil(at.cut,0,1,1) : veil(0,0,at.cut,1)] :
    [veil(0,0,.5,1), off ? veil(.5,at.cut,1,1) : veil(.5,0,1,at.cut)];
  return [...veils, ...at.marks.map(([x,y],i) => {
    const n=node("i","mk-num"+(i===off ? " is-off" : ""),String(i+1));
    n.style.left=x*100+"%"; n.style.top=y*100+"%";
    return n;
  })];
}
// The picture is the garment itself with its maker's finish (js/decor.js). In another cloth than the maker's, the same
// garment is drawn in that cloth (drawPreview). A found panel or pair of legs is a small sketch in the chat (view "").
function picture(item,choice=item.fabric,view="",open=false) {
  const box = node("span","mk-image"), whole = wholeOf(item);
  if (item.set && !view) {
    box.append(zipSketch(item.parts[0],fabrics.find(f=>f.key===choice)?.hex,matchingCloth(stage,partOf(item))?.hex));
  } else if (item.photo) {
    const img = node("img");
    img.alt = "";
    img.src = item.photo;
    box.append(img);
  } else {
    view ||= viewOf(item);
    const cols = item.grid || 3;
    const step = 100/(cols-1);
    box.dataset.sheet = item.sheet || "editions";
    box.dataset.view = view;
    if (item.set) box.dataset.only = String(whole.parts.indexOf(item.parts[0]));
    box.style.backgroundSize = cols*100+"% "+cols*100+"%";
    box.style.backgroundPosition = (item.image%cols)*step+"% "+Math.floor(item.image/cols)*step+"%";
    const uk = view==="worn" ? sizeShown() : null;
    if (uk) { box.dataset.uk=uk; box.style.backgroundImage="url(media/collective/uk"+uk+"/"+(item.sheet || "editions")+".webp)"; }
    box.append(...pieceMarks(box,uk ? SIZE_MARKS[uk]?.[whole.id] : MARKS[whole.id]?.[view]));
    if (choice && stage && (choice!==item.fabric || (open && view==="worn" && onVisitor()))) drawPreview(box,whole,choice,view);
  }
  box.setAttribute("aria-hidden","true");
  return box;
}
const twoViews = item => !item.photo;
/** The photograph on a card, and the arrow that turns it to the other one. */
function photo(item,choice) {
  const head=node("span","mk-photo");
  const draw=() => {
    const view=viewOf(item), parts=[picture(item,choice,item.photo ? "" : view)];
    if (twoViews(item)) {
      const turn=node("button","mk-turn"), dots=node("span","mk-dots");
      turn.type="button";
      turn.dataset.to=otherView(view);
      turn.setAttribute("aria-label",item.name+": see it "+VIEWS[otherView(view)].toLowerCase());
      turn.title=VIEWS[otherView(view)];
      turn.addEventListener("click",()=>{ turned.set(wholeOf(item).id,otherView(view)); draw(); head.querySelector(".mk-turn").focus({preventScroll:true}); });
      dots.append(...Object.keys(VIEWS).map(v=>node("i",v===view ? "is-on" : "")));
      parts.push(turn,dots);
    }
    head.replaceChildren(...parts,node("span","mk-ticket",item.maker));
  };
  draw();
  return head;
}
/** What a two-piece design is sold as: either piece by itself, or both. */
const offers = set => {
  const skirt=partOf(set)==="skirt-base";
  return [{of:basePart(set), nums:[1], name:skirt ? "Mini" : "Shorts"}, {of:zipOn(set), nums:[2], name:skirt ? "Panel" : "Legs"},
    {of:set, nums:[1,2], name:"Both"}].filter(o=>o.of);
};
function offerFace(o) {
  const nums=node("span","mk-nums");
  nums.append(...o.nums.map(n=>node("i","mk-num",String(n))));
  return [nums,node("span","mk-offer-name",o.name),node("b",null,"£"+o.of.price)];
}
function filterOptions() {
  const picker = $("mk-filter"), old = picker.value;
  const items = catalogue();
  const makers = [...new Set(items.map(i=>i.maker))].sort((a,b)=>a.localeCompare(b));
  const types = Object.entries(makerGroups).map(([id,name])=>new Option(name, "group:"+id));
  const names = node("optgroup");
  names.label="By name";
  names.append(...makers.map(m=>new Option(m,"name:"+m)));
  picker.replaceChildren(new Option("All designers",""), ...types, names);
  if ([...picker.options].some(o=>o.value===old)) picker.value=old;
  const style = $("mk-style");
  if (!style.options.length) style.replaceChildren(new Option("All styles",""),...styles.map(s=>new Option(s,s)));
}
function showSales() {
  const records = sales(), box = $("mk-sales");
  box.hidden = records.length===0;
  box.replaceChildren(node("h2",null,"Demo licences"));
  for (const s of records) box.append(node("p",null,s.name+" by "+s.maker+" · "+"£"+(s.cents+(s.fee || 0))/100+" pattern"));
}
/** A piece that waits for its quality check: its picture, its name, and where it is. */
function waitingFace(item) {
  const face=node("div","mk-wait"), img=node("img"), words=node("div");
  img.src=item.photo; img.alt="";
  words.append(node("strong",null,item.name),node("span",null,"by "+item.maker+" · £"+item.price+" pattern"));
  face.append(img,words);
  return face;
}
function showWaiting() {
  const rows=inReview(), box=$("mk-waiting");
  box.hidden=!rows.length;
  box.replaceChildren(...rows.map(item=>{
    const row=waitingFace(item), yes=node("button",null,"Approve it (demo)"), back=node("button",null,"Take it back");
    row.querySelector("div").append(node("em",null,"Waiting for review"),node("b","mk-demo-tag","Demo"));
    yes.type=back.type="button";
    yes.setAttribute("aria-label","Approve "+item.name+" (demo)");
    back.setAttribute("aria-label","Take back "+item.name);
    yes.addEventListener("click",()=>approve(item));
    back.addEventListener("click",()=>{
      if (back.textContent!=="Yes, take it back") { back.textContent="Yes, take it back"; back.removeAttribute("aria-label"); return; }
      const gone=persist(listingKey,listings().filter(i=>i.id!==item.id));
      showWaiting();
      $("mk-total").textContent=gone ? item.name+" is taken back." : "Could not remove this listing.";
      $("mk-publish").focus();
    });
    row.append(yes,back);
    return row;
  }));
  if (rows.length) box.append(node("p",null,"Nobody reviews it in this demo. Only you see this, in this browser."));
}
/** The yes of the quality check. Nobody gives one in this demo: the visitor presses it, and the button says so. */
function approve(item) {
  if (!persist(listingKey,listings().map(i=>i.id===item.id ? {...i,review:undefined} : i))) {
    $("mk-total").textContent="This browser could not save it. Remove a listing and try again."; return;
  }
  $("mk-create").close();
  filterOptions(); propose("");
  $("mk-total").textContent="Approved (demo). "+item.name+" is in the Marketplace.";
  $("mk-grid").querySelector(".mk-open")?.focus({preventScroll:true});
  $("mk-total").scrollIntoView({block:"center"});
}
// what a design comes to made to order, in the cloth it is shown in
const madeOf = (item,f) => madeToOrder(item,f,fabrics.find(x=>x.key===item.fabric));
// how much of the cloth outside, in words, and whether that is more than the shop lists
const blackToo = f => f.key===INSIDE;
const metresSaid = (f,m) => blackToo(f) ? Math.round((m.metres+m.inside)*10)/10+" m, both sides" : m.metres+" m, and "+m.inside+" m of black wool crepe inside";
const short = (f,m) => { const need=m && Math.round((m.metres+(blackToo(f) ? m.inside : 0))*10)/10; return f.stock>0 && need>f.stock ? ", and this needs "+need+" m" : ""; };
const FRONT = ["opera","quill","jukebox","souffle","vow","yard","amarena","buoy","boro","vesper","atlas","meridian"];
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
  // The visitor's own uploads come first, then a front window that shows what is here: sets, sleeves and tops, many makers.
  if (!$("mk-query").value.trim()) {
    const order = item=>item.photo ? 0 : FRONT.includes(item.id) ? 1+FRONT.indexOf(item.id)/100 : item.sheet ? 2 : 3;
    ranked.sort((a,b)=>order(a.item)-order(b.item));
  }
  // (how many there are is only news once something is asked for)
  const asked=$("mk-query").value.trim() || maker || $("mk-style").value || slot!=="all";
  $("mk-total").textContent = asked ? ranked.length+" "+(ranked.length===1?"design":"designs") : "";
  const tip = !zip || !ranked.length ? "" : zip==="skirt-length" ?
    "Keep your mini. Match its colour or pick a new shade for the panel." :
    "Keep your shorts. Match their colour or pick a new shade for the legs.";
  // what The Remnant Room has not got, said once
  const honest = [...new Set([...picks.values()].map(p=>p.note).filter(Boolean))].join(" ");
  $("mk-note").textContent = [tip,note,honest].filter(Boolean).join(" ");
  $("mk-note").hidden = !note && !tip && !honest;
  $("mk-empty").hidden = ranked.length>0;
  const cards = ranked.map(({item,hits})=>{
    const card=node("article","mk-card");
    const pick=picks.get(item.id);
    const choice=pick.key;
    const head=photo(item,choice);
    const name=node("span","mk-name");
    const cloth=fabrics.find(f=>f.key===choice);
    const made=madeOf(item,cloth), cost=node("span","mk-cost");
    if (made) cost.append(node("b",null,"£"+made.total+" made"));
    cost.append(node("span",null,"£"+item.price+" pattern"));
    const open=node("button","mk-open"); // (the whole card opens it: .mk-open::after)
    open.type="button";
    open.append(node("strong",null,item.name));
    open.addEventListener("click",()=>openPiece(item));
    name.append(open,cost);
    const detail=node("span","mk-desc",item.set ? joinText(item) : item.description);
    card.append(head,name,node("span","mk-attr",item.group+" · "+(cloth ? (choice===item.fabric?"":"Styled: ")+cloth.name : kindNames[partOf(item)])));
    // why the stylist shows it so, and what the shop has not got
    if (cloth && choice!==item.fabric) card.append(node("span","mk-why",[pick.why ? pick.why[0].toUpperCase()+pick.why.slice(1)+"." : "", pick.note || ""].filter(Boolean).join(" ")));
    if (item.parts.length>1) {
      const row=node("span","mk-offers");
      row.append(...offers(item).map(o=>{
        const b=node("button","mk-offer");
        b.type="button";
        b.setAttribute("aria-label",(o.of===item ? "Both pieces of "+item.name : o.of.name+" by itself")+", pattern £"+o.of.price);
        b.append(...offerFace(o));
        b.addEventListener("click",()=>openPiece(o.of));
        return b;
      }));
      card.append(detail,row);
    } else card.append(detail,node("span","mk-tags",item.set ? (item.set.name===item.name ? "" : "From "+item.set.name) : hits.slice(0,4).join("  /  ")));
    return card;
  });
  $("mk-grid").replaceChildren(...cards);
  showWaiting();
  showSales();
}
function setSlot(s) {
  slot=s;
  for (const btn of $("mk-tabs").children) btn.setAttribute("aria-pressed",String(btn.dataset.slot===slot));
  refresh();
}
function showAs(view) {
  shownAs=view;
  turned.clear();
  try { if (view) localStorage.setItem(viewKey,view); else localStorage.removeItem(viewKey); } catch { /* it holds for this visit */ }
  for (const b of $("mk-show").querySelectorAll("button")) b.setAttribute("aria-pressed",String(b.dataset.show===view));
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
  const lead=own ? "As "+selected.maker+" made it: "+f.name+"." : mine ? f.name+": "+styled.why+"." : "Your choice: "+f.name+". The designer made it in "+(fabrics.find(x=>x.key===selected.fabric)?.name.toLowerCase() || "its own fabric")+".";
  const honest=styled && styled.key===key && styled.note ? " "+styled.note : "";
  const stock=!own && f.stock<=0 ? " On request at The Remnant Room (none listed)." : "";
  $("mk-why").textContent=lead+honest+stock+" "+fabricWhy(selected,key);
  setMode(own && !picked ? "original" : "styled");
}
const leftover = new Map(); // what each design leaves, per cloth and figure
/** What is left of the cloth when the open design is cut, and the one to three small things it makes. Worked out after the design is shown. */
function showLeftovers(f) {
  const box=$("mk-left"), item=selected;
  if (!f || !item || item.set) { box.hidden=true; return; }
  const st=stage && figureOf(stage) ? stage : null, k=[item.id,f.key,st ? JSON.stringify(st.measurements) : ""].join("|");
  box.dataset.of=k;
  const put=() => {
    if (box.dataset.of!==k || selected!==item) return;
    if (!leftover.has(k)) { try { leftover.set(k,leftoversOf(item,f.key,st)); } catch (err) { console.error(err); leftover.set(k,null); } }
    const r=leftover.get(k);
    if (!r || !r.best.length) { box.hidden=true; box.replaceChildren(); return; }
    const makes=App.view && App.view.makes, row=node("ul","mk-makes");
    const h=node("h3",null,"From the leftovers"); h.id="mk-left-h";
    row.append(...r.best.map((m,i) => {
      const li=node("li"), name=node("span");
      name.append(node("b","sm-n",String(i+1)),m.name);
      const of=fabrics.find(x=>x.key===m.key);
      if (makes) li.append(makes.picture({...m,key:"mk|"+(of===f ? item.id : "")+"|"+m.key},"done",{faces:{side1:asFace(of)},design:of===f && f.key===item.fabric ? item.id : null}));
      li.append(name);
      return li;
    }));
    box.replaceChildren(h,node("p",null,"What is left of the fabric after cutting the "+item.name+". There is room for "+(r.best.length>1 ? "these "+many(r.best.length)+", side by side." : "this.")),
      ...cutPictures(r.cloths,r.drafts,r.best).map(c=>{ const fig=node("figure","lay"); fig.append(c.svg); return fig; }),row);
    box.hidden=false;
  };
  if (leftover.has(k)) put(); else { box.hidden=true; setTimeout(put,250); }
}
let showing=""; // which of its two pictures the open design shows
/** The open design's pictures: the one chosen, large, with arrows, and both small under it. */
function gallery(key) {
  const box=$("mk-picture");
  if (!twoViews(selected)) { box.replaceChildren(picture(selected,key)); return; }
  const item=selected, view=showing || viewOf(item), big=node("div","mk-big"), row=node("div","mk-thumbs");
  const to=(v,focus) => { showing=v; gallery(key); box.querySelector(focus)?.focus({preventScroll:true}); };
  big.append(picture(item,key,view,true));
  for (const way of ["back","on"]) {
    const b=node("button","mk-arrow is-"+way);
    b.type="button";
    b.setAttribute("aria-label",VIEWS[otherView(view)]);
    b.addEventListener("click",()=>to(otherView(view),".mk-arrow.is-"+way));
    big.append(b);
  }
  let from=null;
  big.addEventListener("touchstart",e=>{ from=e.touches.length===1 ? e.touches[0].clientX : null; },{passive:true});
  big.addEventListener("touchend",e=>{ if (from!==null && Math.abs(e.changedTouches[0].clientX-from)>45) to(otherView(view)); from=null; },{passive:true});
  row.append(...Object.keys(VIEWS).map(v=>{
    const b=node("button","mk-thumb");
    b.type="button";
    b.dataset.to=v;
    b.setAttribute("aria-pressed",String(v===view));
    b.append(picture(item,key,v,true),node("span",null,VIEWS[v]));
    b.addEventListener("click",()=>to(v,'.mk-thumb[data-to="'+v+'"]'));
    return b;
  }));
  box.replaceChildren(big,row);
}
function swatch() {
  const f=fabrics.find(f=>f.key===$("mk-fabric").value);
  gallery(f?.key);
  $("mk-swatch").style.background=f?.hex || "transparent";
  drawSamples($("mk-swatches"),partOf(selected),f?.key,selected.fabric,stage,key=>{
    $("mk-fabric").value=key;
    picked=true;
    swatch();
  });
  const made=madeOf(selected,f);
  $("mk-stock").textContent=f ? "£"+f.price+"/m · "+f.width+" cm wide · "+(f.stock>0?f.stock+" m listed"+short(f,made):"On request")+"." : "Use the designer’s original colours.";
  $("mk-made").hidden=!made;
  if (made) $("mk-made").replaceChildren(node("b",null,"About £"+made.total+" made to order"),node("span",null,"or £"+selected.price+" for the pattern"));
  $("mk-sum").textContent=made ? "Made to order: £"+selected.price+" pattern, £"+Math.round(made.cloth)+" fabric ("+metresSaid(f,made)+"), £"+made.making+" making ("+made.hours+" h)." : "";
  explain();
  showLeftovers(f);
  $("mk-request").hidden=true;
}
// The request summary: the design as the visitor has it, with the maker's pattern fee, the cloth and
// its availability kept apart, and the demo said plainly. Nothing is ordered.
function requestSummary() {
  const f=fabrics.find(x=>x.key===$("mk-fabric").value);
  const own=!f || f.key===selected.fabric;
  const made=fabrics.find(x=>x.key===selected.fabric);
  const box=$("mk-request");
  box.replaceChildren(node("h3",null,"Request summary · made to order"));
  box.append(node("p",null,selected.name+" by "+selected.maker+(selected.set ? ", from "+selected.set.name : "")+". "+(own ? "The original version"+(made ? " in "+made.name.toLowerCase() : "")+"." : "Your version in "+f.name.toLowerCase()+(made ? "; the designer made it in "+made.name.toLowerCase() : "")+".")));
  const cost=madeOf(selected,f);
  if (f) box.append(node("p",null,"Fabric: "+f.name+", £"+f.price+"/m, "+f.width+" cm wide, "+(f.stock>0 ? f.stock+" m listed at The Remnant Room"+short(f,cost) : "on request at The Remnant Room, none listed")+". "+(cost ? "It takes about "+metresSaid(f,cost)+": "+money(cost.cloth*100)+"." : "The fitted pattern says how many metres.")));
  if (styled && f && styled.key===f.key && styled.note) box.append(node("p",null,styled.note));
  if (f && !own) box.append(node("p",null,fabricWhy(selected,f.key)));
  box.append(node("p",null,"Pattern licence: £"+selected.price+". The designer’s listing and pattern stay as they are; this version is cut from the same pattern, to your fit."));
  if (cost) box.append(node("p",null,"Making: about "+cost.hours+" hours at £"+HOURLY+" an hour, £"+cost.making+"."),node("p","mk-sum","Made to order: about £"+cost.total+"."));
  box.append(node("p","mk-demo","Demo: this is a summary to take to the studio, not an order. Nothing is bought and no payment is taken."));
  box.hidden=false;
}
// a piece is licensed by itself or with its set, and a set when both its pieces are
function licensed(item) {
  const has=i=>sales().some(s=>s.id===i.id);
  return has(item) || (item.set ? has(item.set) : item.parts.length>1 && has(basePart(item)) && has(zipOn(item)));
}
function price() {
  const sold=licensed(selected);
  $("mk-share").textContent=(sold?"Demo licence recorded. ":"Demo only. ")+"The pattern costs £"+selected.price+(selected.parts.length>1 ? " for both pieces" : "")+". Fabric and making are separate.";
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
  if (!$("mk-piece").open) showing=viewOf(item);
  selected=item;
  picked=manual;
  stage=await studio();
  if (selected!==item) return;
  styled=suggestion(item,$("mk-query").value,stage);
  choice ??= styled.key;
  const set=item.set || item;
  const skirt=partOf(set)==="skirt-base";
  $("mk-scope").hidden=set.parts.length<2;
  const zip=zipsOn(item);
  if (set.parts.length>1) for (const [i,o] of offers(set).entries()) {
    const b=$(["mk-base","mk-only","mk-whole"][i]);
    b.replaceChildren(...offerFace(o));
    b.setAttribute("aria-pressed",String(o.of.id===item.id));
  }
  $("mk-wear").textContent=zip ? (skirt ? "Zip onto my mini" : "Zip onto my shorts") : "Try on";
  $("mk-by").textContent=item.maker+" · "+item.group;
  $("mk-title").textContent=item.name;
  $("mk-copy").textContent=zip ? (skirt ? "Keep your mini and swap just the panel below it." :
    "Keep your shorts and swap just the legs.") : item.set ? (skirt ? "The mini by itself. Zip a length on whenever you like." : "The shorts by themselves. Zip legs on whenever you like.") : item.description;
  $("mk-styling").textContent=item.finishing ?
    `Shown with ${item.finishing}. The pattern gives you the cut; you add the finish after sewing.` :
    "The pattern gives you the cut.";
  // what the pattern earns about the join (js/join-facts.js), for the wearer's own fit once the studio is up
  const built = stage ? constructionOf(item,stage) : "";
  $("mk-join").textContent=item.set ? "From "+set.name+" by "+set.maker : joinText(item)+(["sleeve","bodice"].includes(item.parts[0].kind) ? " · redrawn to fit your other pieces" : "");
  $("mk-build").textContent=built ? built[0].toUpperCase()+built.slice(1)+"." : "";
  $("mk-msg").textContent="";
  $("mk-remove").hidden=!item.photo;
  $("mk-remove").textContent="Remove my listing";
  const select=$("mk-fabric"), first=choices(item);
  const preferred=fabrics.find(f=>f.key===choice);
  if (preferred && !first.includes(preferred)) first.unshift(preferred);
  const favourites=node("optgroup"); favourites.label="Suggested for this cut";
  const rest=node("optgroup"); rest.label="All other fabrics";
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
  if (zip && check.ok) {
    // (nothing on the figure to zip onto yet: the visitor's own mini or shorts go on with it)
    const base=stage.modules.find(m=>m.kind===partOf(set)) || stage.baseFor?.(item.parts[0].kind);
    if (base) $("mk-join").textContent=stage.nameOf(base)+" + "+item.name;
  }
  $("mk-wear").disabled=!check.ok;
  if (!check.ok) $("mk-msg").textContent=check.reason;
}

for (const [id,piece] of [["mk-base",basePart],["mk-only",zipOn],["mk-whole",set=>set]]) $(id).addEventListener("click",()=>{
  const next=piece(wholeOf(selected));
  if (next && next.id!==selected.id) openPiece(next,picked ? $("mk-fabric").value : undefined,picked);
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
  if (styled.key===selected.fabric) $("mk-msg").textContent="The stylist keeps the designer’s fabric here: "+styled.why+".";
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
  if (licensed(selected)) return price();
  if (!persist(saleKey,[...previous,{id:selected.id,name:selected.name,maker:selected.maker,cents:selected.price*100}])) {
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

const form=$("mk-upload"), fields=form.elements;
$("mk-publish").addEventListener("click",async()=>{
  stage=await studio();
  form.reset();
  fields.part.replaceChildren(...stage.modules.map(m=>new Option(stage.nameOf(m),m.uid)));
  $("mk-form-msg").textContent=stage.modules.length?"":"Create a look first, then list a piece.";
  form.querySelector("[type=submit]").disabled=!stage.modules.length;
  sentIs(null);
  $("mk-create").showModal();
});
/** The dialog's two faces: the form, and (with the piece just sent) what happens to it now. */
let sent=null;
function sentIs(item) {
  sent=item;
  form.hidden=!!item;
  $("mk-sent").hidden=!item;
  $("mk-create").classList.toggle("is-sent",!!item);
  $("mk-create").setAttribute("aria-labelledby",item ? "mk-sent-title" : "mk-create-title");
  if (!item) return;
  $("mk-sent-piece").replaceChildren(waitingFace(item));
  $("mk-create").scrollTop=0;
  $("mk-sent-title").focus();
}
$("mk-approve").addEventListener("click",()=>{ if (sent) approve(sent); });
$("mk-leave").addEventListener("click",()=>{ $("mk-create").close(); $("mk-waiting").querySelector("button")?.focus(); });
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
    const entry={id,name,maker,price,group:"Independent",description,tags,photo,parts:[part],fabric,review:"waiting"};
    if (!persist(listingKey,[entry,...listings()])) throw Error("Browser storage is full or unavailable. Remove a listing or try a smaller photo.");
    form.reset();
    showWaiting();
    sentIs(entry);
  } catch (err) { formMsg.textContent=err.name==="Error"?err.message:"The picture couldn’t be read. Try another file."; }
  finally { submit.disabled=false; }
});

for (const btn of document.querySelectorAll(".mk-close")) btn.addEventListener("click",()=>btn.closest("dialog").close());
$("mk-search").addEventListener("submit",e=>{e.preventDefault();refresh();$("mk-total").scrollIntoView({block:"nearest"});});
$("mk-query").addEventListener("input",refresh);
$("mk-filter").addEventListener("change",refresh);
$("mk-style").addEventListener("change",refresh);
showAs(shownAs);
$("mk-show").addEventListener("click",e=>{
  const b=e.target.closest("button");
  if (b) { showAs(b.dataset.show); refresh(); }
});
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
  fromChat=$("mk-query").value;
  renderMatches();
  markWorn(await studio());
});
document.addEventListener("click",e=>{if(e.target.closest("#ns-newchat")) clearMatches();});
// The chat opens this page by its address, with its search. A visitor who opens it from the menu comes to look around: a
// search the chat made for something else ("midnight cotton velvet", while choosing fabric) is not theirs, so it goes.
document.addEventListener("click",e=>{
  const link=e.target.closest?.('a[href="#market"]');
  if (!link || link.closest("#agent-app") || !fromChat) return;
  if ($("mk-query").value===fromChat) propose("");
  fromChat="";
});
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
  $("mk-note").textContent=r.ok ? r.note+" Open a design to see it on your shape." : r.reason;
  $("mk-note").hidden=false;
  if (r.ok) { input.value=""; showFigureForm(false); }
});
if (location.hash==="#market") { filterOptions(); refresh(); knownFigure(); }
