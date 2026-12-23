// One marketplace inside Studio. The same cuts are used by the catalogue, Ask and the stage.
import { catalogue, choices, compatibility, fabrics, familyOf, forgetMatches, inStyle, joinText,
  kindNames, listingKey, listings, lookup, makerGroups, matchBrief, matchingCloth, moduleId, pieces, royalty, styles,
  suggestedCloth, tryPiece, zipOn } from "./collective.js";
import { zipSketch } from "./zip-sketch.js";
import { drawSamples, linkFittingColours } from "./colour-picker.js";
import { wornCloth } from "./swatches.js";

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
    App.page.onChange(() => markWorn(App.page));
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
// The picture is the garment itself, photographed on the Studio's figure with its maker's finish (js/decor.js).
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
  }
  box.setAttribute("aria-hidden","true");
  return box;
}
// The catalogue's two-part designs, in the fixed order of studio/media/collective/apart.webp (5 x 4).
const unzippedOrder = pieces.filter(p=>p.parts.length>1).map(p=>p.id);
function unzippedPicture(item) {
  const i = unzippedOrder.indexOf(item.id);
  if (i<0) return null;
  const box = node("span","mk-image");
  box.dataset.sheet = "apart";
  box.style.backgroundSize = "500% 400%";
  box.style.backgroundPosition = (i%5)*25+"% "+Math.floor(i/5)*100/3+"%";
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
function refresh() {
  const maker = $("mk-filter").value;
  const items = catalogue()
    .filter(i=>!maker || maker==="name:"+i.maker || maker==="group:"+i.group)
    .filter(i=>inStyle(i,$("mk-style").value))
    .filter(i=>slot==="all" || slot===familyOf(i));
  const {ranked,note,zip} = matchBrief($("mk-query").value, items);
  if (zip && !stage) studio().then(page=>{stage=page;refresh();});
  // Keep the visitor’s own uploads first and open with the new edition.
  if (!$("mk-query").value.trim()) {
    const order = item=>item.photo ? 0 : item.sheet ? 1 : 2;
    ranked.sort((a,b)=>order(a.item)-order(b.item));
  }
  $("mk-total").textContent = ranked.length+" "+(ranked.length===1?"design":"designs");
  const tip = !zip || !ranked.length ? "" : zip==="skirt-length" ?
    "Keep your mini. Match its colour or pick a new shade for the panel." :
    "Keep your shorts. Match their colour or pick a new shade for the legs.";
  $("mk-note").textContent = [tip,note].filter(Boolean).join(" ");
  $("mk-note").hidden = !note && !tip;
  $("mk-empty").hidden = ranked.length>0;
  const cards = ranked.map(({item,hits})=>{
    const card=node("button","mk-card");
    card.type="button";
    const head=node("span","mk-photo");
    const choice=suggestedCloth(item,$("mk-query").value,stage);
    head.append(picture(item,choice),node("span","mk-ticket",item.maker));
    if (!item.set && !item.photo) { const un=unzippedPicture(item); if (un) { un.classList.add("mk-unzip"); head.append(un); } }
    const name=node("span","mk-name");
    name.append(node("strong",null,item.name),node("span",null,"£"+item.price));
    const tags=item.tags.split(/[ ,]+/).filter(Boolean).slice(0,3);
    const cloth=fabrics.find(f=>f.key===choice);
    const detail=node("span","mk-desc",item.set ? joinText(item) : item.description);
    card.append(head,name,node("span","mk-attr",item.group+" · "+(cloth ? (choice===item.fabric?"":"Try ")+cloth.name : kindNames[partOf(item)])),
      detail,node("span","mk-tags",item.set ? "From "+item.set.name : item.parts.length>1 ? joinText(item) : (hits.length ? hits.slice(0,4) : tags).join("  /  ")));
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

let picked=false;
function swatch() {
  const f=fabrics.find(f=>f.key===$("mk-fabric").value);
  if (selected.set) $("mk-picture").replaceChildren(picture(selected,f?.key));
  $("mk-swatch").style.background=f?.hex || "transparent";
  drawSamples($("mk-swatches"),partOf(selected),f?.key,selected.fabric,stage,key=>{
    $("mk-fabric").value=key;
    picked=true;
    swatch();
  });
  $("mk-stock").textContent=f ? "£"+f.price+"/m · "+f.width+" cm wide · "+(f.stock>0?f.stock+" m listed":"On request")+". Check the fitted pattern for the amount needed." : "Use the maker’s original colours.";
}
function price() {
  const sold=sales().find(s=>s.id===(selected.set || selected).id);
  const pay=Math.round(selected.price*100*royalty);
  $("mk-share").textContent=(sold?"Demo licence recorded. ":"Demo only. ")+selected.maker+" receives "+money(pay)+" of the £"+selected.price+" pattern fee. "+
    (selected.set ? "The fee covers both pieces. " : "")+"Fabric is separate.";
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
  choice ??= suggestedCloth(item,$("mk-query").value,stage);
  const set=item.set || item;
  const skirt=partOf(set)==="skirt-base";
  $("mk-scope").hidden=set.parts.length<2;
  $("mk-whole").textContent=skirt?"Whole skirt":"Whole trousers";
  $("mk-only").textContent=skirt?"Panel only":"Legs only";
  $("mk-whole").setAttribute("aria-pressed",String(!item.set));
  $("mk-only").setAttribute("aria-pressed",String(!!item.set));
  $("mk-wear").textContent=item.set ? (skirt ? "Zip onto my mini" : "Zip onto my shorts") : "Try on";
  if (!item.set) {
    const un = item.photo ? null : unzippedPicture(item);
    $("mk-picture").classList.toggle("mk-two",!!un);
    if (un) {
      const worn=node("span","mk-shot"), apart=node("span","mk-shot");
      worn.append(picture(item,choice),node("span","mk-under","Worn, zipped together"));
      apart.append(un,node("span","mk-under","The pieces, unzipped"));
      $("mk-picture").replaceChildren(worn,apart);
    } else $("mk-picture").replaceChildren(picture(item,choice));
  } else $("mk-picture").classList.remove("mk-two");
  $("mk-by").textContent=item.maker+" · "+item.group;
  $("mk-title").textContent=item.name;
  $("mk-copy").textContent=item.set ? (skirt ? "Keep your mini and swap just the panel below it." :
    "Keep your shorts and swap just the legs.") : item.description;
  $("mk-styling").textContent=item.finishing ?
    "Shown on our figure with "+item.finishing+". The pattern gives you the cut; you add the finish after sewing." :
    "Shown on our figure. The pattern gives you the cut.";
  $("mk-join").textContent=item.set ? "From "+set.name+" by "+set.maker : joinText(item);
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
    const base=stage.modules.find(m=>m.kind===partOf(set));
    $("mk-join").textContent=stage.nameOf(base)+" + "+item.name;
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
  if (detail.view==="market") { filterOptions(); refresh(); }
});
document.addEventListener("ux:ask",async e=>{
  if (!e.detail.open || stage) return;
  stage=await studio();
  markWorn(stage);
});
if (location.hash==="#market") { filterOptions(); refresh(); }
