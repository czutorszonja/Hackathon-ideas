// Public demo catalogue shared with the no-key model. Keep browser storage,
// the fitting engine and 3D rendering out of the worker.
import { editions } from "./editions.js";

const designer = {
  "Nocturne Lane": "Partner designer", "Plain Meridian": "Partner designer", "SZUGAR": "In-house",
  "Mira Varga": "Independent", "Juno Lin": "Independent",
};
const sleeve = (profile, length = "wrist") => [{ kind: "sleeve", cut: { sleeve: { length, profile } } }];
const bodice = (style) => [{ kind: "bodice", cut: { neck: { style }, shoulder: { style: "set" }, body: { fit: "fitted", length: "waist", waistLap: true } } }];
const skirt = (length, silhouette, {shape={},drape,...detail}={}) => [
  {kind:"skirt-base", cut:{}}, {kind:"skirt-length", drape, cut:{skirt:{length,silhouette,...shape},...detail}}
];
const trousers = [{kind:"shorts-base", cut:{}}, {kind:"trouser-leg", cut:{leg:{ length:"ankle", silhouette:"wide" }}}];
const entries = [
  ["vesper", "Vesper sleeves", "Nocturne Lane", 12, sleeve("bishop"), "ponte-roma/plum",
    "Full bishop sleeves gather at the wrist. Try them on a sharp, high-neck top.", "baroque gothic purple bishop gathered romantic historical cosplay dramatic victorian 1800s"],
  ["axis", "Axis high neck", "Plain Meridian", 18, bodice("stand"), "nylon-ripstop/graphite",
    "Wear the stand collar with bare arms or add a dramatic sleeve.", "modern graphite metallic look high neck minimal technical futuristic structured"],
  ["opera", "Opera maxi", "Mira Varga", 24, skirt("maxi","a-line",{
    drape:"fluid",shape:{folds:"smooth",extraCm:6},asym:{side:"right",hemCm:7},slits:[{at:"left-front",heightCm:50}]
  }), "cotton-velvet/garnet",
    "A slanted hem and a slit over the left leg. Unzip the ankle-skimming flare to reveal a mini.", "baroque gothic victorian historical 1800s velvet romantic red flared maxi evening cosplay slit asymmetric"],
  ["noir", "Noir square neck", "SZUGAR", 16, bodice("square"), "silk-crepe-de-chine/black",
    "The open square neckline leaves space for a choker. Wear it alone or add sleeves.", "gothic romantic modern square neck evening black silk blouse fitted vintage"],
  ["aria", "Aria bell sleeves", "Nocturne Lane", 14, sleeve("bell"), "silk-crepe-de-chine/ivory",
    "Cut narrow at the upper arm, then flared towards the wrist. A fluid finish in ivory silk.", "baroque dramatic vintage ivory wedding bridal silk flared bell medieval historical cosplay 1800s"],
  ["halo", "Halo wide legs", "Plain Meridian", 22, trousers, "nylon-ripstop/ice",
    "Cool blue wide trousers in two parts. Unzip the legs to wear the shorts on their own.", "modern silver metallic look ice blue wide futuristic streetwear technical trousers"],
  ["ink-line", "Inkwell pencil skirt", "Juno Lin", 15, skirt("knee","straight"), "rigid-denim/indigo",
    "Two indigo panels make a knee-length column with a horizontal join above the knee.", "denim indigo modern minimal blue pencil streetwear tailored knee straight"],
  ["rose", "Rose puff sleeves", "Mira Varga", 9, sleeve("puff","elbow"), "viscose-challis/blush",
    "Rounded volume and a gathered edge. Add a little theatre to an everyday crew neck.", "pink puff romantic blush regency historical victorian 1800s cosplay gathered vintage cottagecore"],
  ["leaf", "Leaf boat neck", "SZUGAR", 13, bodice("boat"), "cotton-poplin/sage",
    "A wide boat neck in sage poplin. A simple base for a second maker’s sleeves.", "sage green modern cotton minimal boat neck blouse fitted everyday"]
];

const originalStyles = {
  vesper:"Historical", axis:"Streetwear", opera:"Evening", noir:"Evening", aria:"Bridal",
  halo:"Streetwear", "ink-line":"Tailoring", rose:"Romantic", leaf:"Tailoring"
};
const originals = entries.map(([id, name, maker, price, parts, fabric, description, tags], image) =>
  ({ id, name, maker, group: designer[maker], price, parts, fabric, description, tags, image, style:originalStyles[id] }));
export const pieces = [...originals, ...editions];

// The two-piece designs use the same names in the local picker and in Ask.
export function zipPart(item) {
  const part=item.parts[1];
  if (!part) return null;
  const skirt = part.kind==="skirt-length";
  const name = skirt ? item.name.replace(/ skirt$/, "")+" panel" :
    item.name.replace(/ (trousers|culottes|cargos|jeans|palazzos|Bermudas|flares|legs)$/, "")+" legs";
  return {...item, id:item.id+"-zip", name, parts:[part], set:item};
}

// Resolve whole public names or IDs only. Uploaded designs stay in the
// browser, where numbered results can still fit them. A matching set name
// takes precedence when its extension shares the title (Halo wide legs).
const publicNames = new Map();
for (const item of pieces) {
  for (const design of [item,zipPart(item)]) {
    if (!design) continue;
    const name=design.name.toLowerCase();
    if (!publicNames.has(name)) publicNames.set(name,design.id);
    publicNames.set(design.id,design.id);
  }
}
export const namedDesign = text => publicNames.get(text.trim().toLowerCase());
