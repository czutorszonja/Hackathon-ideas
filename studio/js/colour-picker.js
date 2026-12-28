// The same colour choices are available before and after a fitting.
import { everyFabric, cloth, recolour, recolourAll, wornCloth } from "./swatches.js";
import { catalogue, matchingCloth, moduleId } from "./collective.js";
import { isMini } from "./fitting-set.js";
import { PALETTES as colourways, shadeFor, styleOutfit } from "./stylist.js";

const $ = id=>document.getElementById(id);
const staples=["ponte-roma/hot-pink","ponte-roma/tangerine","ponte-roma/lemon","ponte-roma/cherry",
  "ponte-roma/vanilla","ponte-roma/espresso","viscose-challis/blush","ponte-roma/plum",
  "cotton-velvet/emerald","cotton-poplin/navy","wool-crepe/ink","wool-crepe/pearl"];
const ALL="all";
const baseLabels={"skirt-length":"mini","trouser-leg":"shorts",sleeve:"top"};

export function drawSamples(box,kind,selected,original,page,choose) {
  const match=matchingCloth(page,kind);
  const keys=[...new Set([match?.key, original, ...staples, selected].filter(Boolean))];
  const focus=box.contains(document.activeElement) && document.activeElement.dataset.key;
  const samples = keys.map(key=>{
    const f=cloth(key);
    if (!f) return null;
    const button=document.createElement("button");
    button.type="button";
    button.dataset.key=key;
    const prefix=match?.key===key ? "Match "+baseLabels[kind] : key===original ? "Original" : "";
    const title=(prefix ? prefix+" · " : "")+f.name;
    button.className=prefix ? "named-sample" : "";
    button.textContent=prefix;
    button.title=title;
    button.setAttribute("aria-label",title);
    button.setAttribute("aria-pressed",String(key===selected));
    button.style.setProperty("--chip",f.hex);
    button.addEventListener("click",()=>choose(key));
    return button;
  });
  box.replaceChildren(...samples.filter(Boolean));
  if (focus) [...box.children].find(b=>b.dataset.key===focus)?.focus({preventScroll:true});
}

export function linkFittingColours(page) {
  const picker=$("fit-colour"), pieces=$("fit-piece"), colours=$("fit-cloth"), open=$("fit-colour-open");
  const status=$("fit-colour-status"), undo=$("fit-colour-undo");
  const placeholder=new Option("Current studio colour","");
  placeholder.disabled=true;
  colours.replaceChildren(placeholder,...everyFabric.map(f=>new Option(f.name+(f.stock?"":" · on request"),f.key)));
  let previous=[], lastEdit=null;
  const presets=colourways.map(way=>{
    const button=document.createElement("button");
    button.type="button";
    button.dataset.palette=way.id;
    const chips=[...new Set([way.top,way.bottom,way.accent])].map(cloth);
    button.title=way.name+" · "+chips.map(f=>f.label).join(", ");
    button.setAttribute("aria-label",button.title);
    const strip=document.createElement("span");
    for (const f of chips) {
      const chip=document.createElement("i");
      chip.style.backgroundColor=f.hex;
      strip.append(chip);
    }
    button.append(strip,way.name);
    button.addEventListener("click",()=>edit(()=>styleOutfit(page,way.id)));
    return {way,button};
  });
  $("fit-palettes").replaceChildren(...presets.map(p=>p.button));
  function paint() {
    const all=pieces.value===ALL;
    const m=all ? page.modules[0] : page.modules.find(m=>m.uid===pieces.value);
    open.hidden=!m;
    if (!m) { if (picker.matches(":popover-open")) picker.hidePopover(); return; }
    const worn=[...new Set(page.modules.map(x=>wornCloth(page,x)?.key || ""))];
    const mixed=all && worn.length>1;
    const current=mixed ? null : wornCloth(page,m);
    const original=!all && catalogue().find(item=>item.parts.some((_,i)=>moduleId(item,i)===m.uid));
    const key=current?.key || "";
    open.style.setProperty("--current",current?.hex || page.facesOf(page.modules,page.faces,page.modules.indexOf(m))[m.faceOut || "side1"].colors[0]);
    const visible=[...new Set(page.modules.map(x=>wornCloth(page,x)?.hex).filter(Boolean))];
    open.querySelectorAll("i").forEach((dot,i)=>{dot.style.backgroundColor=visible[i] || visible[0] || "";});
    for (const {way,button} of presets) {
      button.setAttribute("aria-pressed",String(page.modules.every(x=>wornCloth(page,x)?.key===shadeFor(x,way))));
    }
    colours.value=key;
    undo.hidden=!lastEdit || lastEdit!==page.assemblyUndo.at(-1);
    status.textContent=current ? (current.stock ? "£"+current.price+"/m · "+current.stock+" m listed" : "Available on request")+
      " · The Remnant Room" : mixed ? "Your pieces are in different fabrics. Choose one for all of them." :
      all ? "Choose a colour for every piece, on the side facing out." : "Choose a colour for the side facing out.";
    drawSamples($("fit-swatches"),all ? null : m.kind,key,original?.fabric,page,apply);
  }
  function apply(key) { edit(()=>pieces.value===ALL ? recolourAll(page,key) : recolour(page,pieces.value,key)); }
  function edit(change) {
    const before=page.assemblyUndo.at(-1);
    const result=change();
    if (result.ok && before!==page.assemblyUndo.at(-1)) lastEdit=page.assemblyUndo.at(-1);
    paint();
    if (!result.ok) status.textContent=result.reason;
  }
  function update() {
    const added=page.modules.filter(m=>!previous.includes(m.uid) && (m.uid.startsWith("mk-") || isMini(m))).at(-1);
    const value=added?.uid || pieces.value;
    previous=page.modules.map(m=>m.uid);
    const several=previous.length>1;
    pieces.replaceChildren(...(several ? [new Option("All pieces",ALL)] : []),...page.modules.map(m=>new Option(page.nameOf(m),m.uid)));
    if (previous.includes(value) || (several && value===ALL)) pieces.value=value;
    else if (several && page.lookId) pieces.value=ALL; // a new design is one garment: its colour starts as a whole
    else if (previous.length) pieces.value=previous.at(-1);
    paint();
  }
  pieces.addEventListener("change",paint);
  colours.addEventListener("change",()=>apply(colours.value));
  undo.addEventListener("click",()=>{
    if (lastEdit && lastEdit===page.assemblyUndo.at(-1)) page.assemble({do:"undo"});
  });
  document.addEventListener("ux:ask",e=>{
    if (!e.detail.open && picker.matches(":popover-open")) picker.hidePopover();
  });
  page.onChange(update);
  update();
}
