// The small DOM helpers the Studio's modules share. Browser only.

/** A DOM element: el("p", {class, text, dataset, onclick, ...attrs}, ...children). */
export function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "dataset") Object.assign(e.dataset, v);
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== "string") e[k] = v;
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children.flat()) if (c != null && c !== false) e.append(c);
  return e;
}

/**
 * A garment name with each hyphenated word kept on one line ("Long-sleeve wide-leg jumpsuit" never
 * breaks as "wide- / leg"): the hyphenated words in span.nw, the text itself unchanged.
 */
export function keepWords(text) {
  return String(text ?? "").split(/(\S+-\S+)/).filter(Boolean).map((t) => (/-/.test(t) && !/\s/.test(t) ? el("span", { class: "nw", text: t }) : t));
}

/** True when the visitor asked the system for less movement. */
export function reducedMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
