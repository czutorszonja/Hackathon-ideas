// Vector export of the studio's own print tiles. The drafting code owns all geometry,
// registration and the paper size. Draw its shared SVG layer once as a PDF form, then
// clip it at the original overlap on each page. No uploads, fonts or print dialog.
export const num = (v) => {
  if (!Number.isFinite(v)) throw new Error("Invalid pattern coordinate");
  return String(+v.toFixed(7));
};
const numbers = (s) => s.trim().split(/[ ,]+/).map(Number);
const matrix = (...a) => a.map(num).join(" ") + " cm\n";
const move = (x, y) => matrix(1, 0, 0, 1, x, y);
function transform(s) {
  if (!s) return "";
  const [op, args] = s.split("(");
  const [a, x = 0, y = 0] = numbers(args.slice(0, -1));
  if (op === "translate") return move(a, x);
  if (op !== "rotate") throw new Error("Unsupported pattern transformation");
  const c = Math.cos(a * Math.PI / 180), b = Math.sin(a * Math.PI / 180);
  return move(x, y) + matrix(c, b, -b, c, 0, 0) + move(-x, -y);
}

// All objects and cross-reference offsets are ASCII. Labels use WinAnsi hex strings.
export function label(s) {
  const map = { "—": 151, "–": 150, "’": 146, "‘": 145, "“": 147, "”": 148, "•": 149 };
  return Array.from(s.normalize("NFC").replaceAll("→", "->").replaceAll("−", "-"), c =>
    (map[c] ?? (c.charCodeAt(0) <= 255 ? c.charCodeAt(0) : 63)).toString(16).padStart(2, "0")).join("");
}
function circle(x, y, r) {
  const k = r * 0.55228475;
  let s = x + ' ' + num(y - r) + ' m ';
  for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    s += [x+r*a-k*b, y+r*b+k*a, x-r*b+k*a, y+r*a+k*b, x-r*b, y+r*a].map(num).join(" ") + " c ";
  }
  return s + "h";
}
function cross(d) {
  const m = /^M([\d.-]+) ([\d.-]+)H([\d.-]+)M([\d.-]+) ([\d.-]+)V([\d.-]+)$/.exec(d);
  if (!m) throw new Error("Unsupported pattern mark");
  const [,x,y,x2,u,v,v2] = m;
  return x+" "+y+" m "+x2+" "+y+" l "+u+" "+v+" m "+u+" "+v2+" l";
}
function drawing(el, ink = "#000") {
  const get = (key) => el.getAttribute(key);
  const n = (key) => +get(key);
  const x = n("x"), y = n("y"), fill = get("fill") || ink, stroke = get("stroke");
  const grey = (s) => num(parseInt(s.slice(1, s.length === 4 ? 2 : 3), 16) / (s.length === 4 ? 15 : 255));
  let out = "q\n" + transform(get("transform"));
  if (fill !== "none") out += grey(fill) + " g\n";
  if (stroke) out += grey(stroke) + " G " + n("stroke-width") + " w\n";
  if (get("stroke-dasharray")) out += "[" + numbers(get("stroke-dasharray")).join(" ") + "] 0 d\n";
  let shape;
  switch (el.localName) {
    case "g": return out + [...el.children].map(child => drawing(child, fill)).join("") + "Q\n";
    case "rect": shape = [x, y, n("width"), n("height"), "re"].join(" "); break;
    case "line": shape = [n("x1"), n("y1"), "m", n("x2"), n("y2"), "l"].join(" "); break;
    case "polygon":
    case "polyline": {
      const xy = numbers(get("points"));
      shape = "";
      for (let i = 0; i < xy.length; i += 2) shape += xy[i]+" "+xy[i+1]+(i ? " l " : " m ");
      if (el.localName === "polygon") shape += "h";
      break;
    }
    case "circle": shape = circle(n("cx"), n("cy"), n("r")); break;
    case "path": shape = cross(get("d")); break;
    case "text": {
      const size = n("font-size"), bold = get("font-weight") === "bold";
      let left = x;
      if (get("text-anchor") === "middle") {
        const ctx = document.createElement("canvas").getContext("2d");
        ctx.font = (bold ? "bold " : "") + "100px Helvetica, Arial, sans-serif";
        left -= ctx.measureText(el.textContent).width * size / 200;
      }
      return out + 'BT /'+(bold ? 'B' : 'R')+' '+size+' Tf 1 0 0 -1 '+num(left)+' '+y+' Tm <'+label(el.textContent)+'> Tj ET\nQ\n';
    }
    default: throw new Error("Unsupported pattern element " + el.localName);
  }
  return out + shape + (stroke ? fill === "none" ? " S" : " B" : " f") + "\nQ\n";
}
function pdf(objects) {
  let s = "%PDF-1.4\n";
  const offsets = [];
  for (const [i, obj] of objects.entries()) {
    offsets.push(s.length);
    s += (i+1) + " 0 obj\n" + obj + "\nendobj\n";
  }
  const at = s.length;
  s += "xref\n0 "+(objects.length+1)+"\n0000000000 65535 f \n";
  for (const offset of offsets) s += String(offset).padStart(10,"0")+" 00000 n \n";
  return s + "trailer\n<< /Size "+(objects.length+1)+" /Root 1 0 R >>\nstartxref\n"+at+"\n%%EOF\n";
}
const stream = (body, extra = "") => "<< "+extra+" /Length "+body.length+" >>\nstream\n"+body+"\nendstream";

export function patternPDF(tiles) {
  if (!tiles?.pages.length) throw new Error("No pattern");
  const fonts = "/Font << /R 3 0 R /B 4 0 R >>";
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "",
    ...["Helvetica", "Helvetica-Bold"].map(f => "<< /Type /Font /Subtype /Type1 /BaseFont /"+f+" /Encoding /WinAnsiEncoding >>")];
  const kids = [];
  const cm = 72/2.54;
  for (const page of tiles.pages) {
    const root = new DOMParser().parseFromString(page.svg,"image/svg+xml").documentElement;
    const [, , w, h] = numbers(root.getAttribute("viewBox"));
    const inner = root.querySelector("svg");
    const [vx, vy, cw, ch] = numbers(inner.getAttribute("viewBox"));
    const x = +inner.getAttribute("x"), y = +inner.getAttribute("y");
    if (!kids.length) {
      // Keep the legend in its 7.5 cm gutter. Long garment names would otherwise lie under the cut.
      let yLabel = 9;
      for (const line of inner.querySelectorAll(":scope > g > text")) {
        const words = line.textContent.replace(/band ([A-F])\)/g,"band\u00a0$1)").split(" ");
        let current = "";
        for (const word of words) {
          if (current && (current+" "+word).length>29) {
            const extra = line.cloneNode();
            extra.setAttribute("y",num(yLabel));
            extra.textContent = current.replaceAll("\u00a0"," ");
            line.before(extra);
            yLabel += .57;
            current = "";
          }
          current = (current+" "+word).trim();
        }
        line.textContent = current.replaceAll("\u00a0"," ");
        line.setAttribute("y",num(yLabel));
        yLabel += .7;
      }
      const shared = [...inner.children].map(node => drawing(node)).join("");
      objects.push(stream(shared, "/Type /XObject /Subtype /Form /BBox [0 0 "+(tiles.cols*cw)+" "+(tiles.rows*ch)+"] /Resources << "+fonts+" >>"));
    }
    const outer = [...root.children].filter(n => n.localName === "text" || n.localName === "g");
    const art = matrix(cm,0,0,-cm,0,h*cm) + "q "+[x,y,cw,ch].join(" ")+" re W n\n" +
      move(x-vx, y-vy) + "/Plan Do\nQ\n" + outer.map(node => drawing(node)).join("");
    const content = objects.push(stream(art));
    const id = objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+num(w*cm)+" "+num(h*cm)+"] /Resources << "+fonts+" /XObject << /Plan 5 0 R >> >> /Contents "+content+" 0 R >>");
    kids.push(id+" 0 R");
  }
  objects[1] = "<< /Type /Pages /Count "+kids.length+" /Kids ["+kids.join(" ")+"] >>";
  return pdf(objects);
}
