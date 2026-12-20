// Your AI setups (ai.html): the visitor's saved AI providers, keys and models, in one place.
//
// It keeps them with the runtime's own store (runtime/byok.js, the "Saved setup" list in the
// chat's AI model settings), so the chat's AI menu (ask-panel.js addModelPicker) and the
// runtime see the same setups. Keys stay in this browser: localStorage for the saved setups,
// and this tab's sessionStorage for the one in use. Nothing here sends a key anywhere.

import {
  loadByokStore, upsertByokProfile, deleteByokProfile, selectByokProfile, saveTabByokSetup,
  guessByokProfileName, resolveByokRouter, portableByokRouter,
} from "../runtime/byok.js";
import { normalizeModelName } from "../runtime/model.js";
import { API_KEY_PROVIDERS, providerForApiKey } from "../runtime/ui.js";

const OTHER = "other";

/** The providers to offer: the runtime's list (Otari first), then any other OpenAI-style API. */
export function providers(list = API_KEY_PROVIDERS) {
  return list.filter((p) => p && p.router).map((p) => ({ name: p.name, router: p.router, model: p.model || "", keyUrl: p.keyUrl || "", note: p.accessNote || "" }));
}

/** The provider a saved setup uses, by its router address (null for another one). */
export function providerFor(profile, list = providers()) {
  const router = resolveByokRouter((profile && profile.router) || "").replace(/\/$/, "");
  return list.find((p) => p.router.replace(/\/$/, "") === router) || null;
}

/** A setup's line: "Otari · alibaba/qwen3.8-flash". */
export function describe(profile, list = providers()) {
  const p = providerFor(profile, list);
  let where = p ? p.name : "";
  if (!where) {
    try { where = new URL(resolveByokRouter(profile.router)).host; } catch { where = "the site's default router"; }
  }
  return `${where}${profile.model ? ` · ${profile.model}` : ""}`;
}

/** A setup made from the form's values; {error} when it cannot be saved. */
export function draftFrom({ id = "", provider = "", router = "", model = "", key = "", name = "" }, list = providers()) {
  const p = list.find((x) => x.name === provider) || null;
  const r = p ? p.router : String(router || "").trim();
  const k = String(key || "").trim();
  const m = normalizeModelName(model || (p && p.model) || "");
  if (!k) return { error: "Paste the API key from your provider." };
  if (!p && !/^https?:\/\//.test(r)) return { error: "Give the address of the provider's API, starting with https://." };
  if (!m) return { error: "Name the model, as your provider writes it." };
  return { id, key: k, model: m, router: portableByokRouter(r), name: String(name || "").trim() || (p ? p.name : guessByokProfileName({ router: r, model: m })), runner: false };
}

/** Use a saved setup in the studio: select it and apply it to this tab (runtime/byok.js). */
export function useSetup(profile) {
  selectByokProfile(profile.id);
  saveTabByokSetup(profile);
}

class AiSetupPage {
  constructor(doc) {
    this.doc = doc;
    this.list = providers();
    this.$ = (id) => doc.getElementById(id);
  }

  start() {
    const sel = this.$("ai-provider");
    for (const p of this.list) sel.append(new Option(`${p.name}${p.note ? ` (${p.note.toLowerCase()})` : ""}`, p.name));
    sel.append(new Option("Another OpenAI-compatible API", OTHER));
    sel.addEventListener("change", () => this.provider(true));
    this.$("ai-key").addEventListener("input", () => this.detect());
    this.$("ai-show").addEventListener("click", () => {
      const key = this.$("ai-key");
      const show = key.type === "password";
      key.type = show ? "text" : "password";
      this.$("ai-show").textContent = show ? "Hide" : "Show";
      this.$("ai-show").setAttribute("aria-pressed", String(show));
    });
    this.$("ai-form").addEventListener("submit", (e) => { e.preventDefault(); this.save(); });
    this.$("ai-cancel").addEventListener("click", () => this.reset());
    this.provider(true);
    this.render();
  }

  /** The chosen provider: its model and key link, and the address field for another API. */
  provider(fillModel) {
    const p = this.list.find((x) => x.name === this.$("ai-provider").value) || null;
    this.$("ai-router-field").hidden = Boolean(p);
    if (fillModel) this.$("ai-model").value = p ? p.model : "";
    const help = this.$("ai-key-help");
    help.textContent = "";
    if (p && p.keyUrl) {
      const a = this.doc.createElement("a");
      a.href = p.keyUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = `Get a key from ${p.name} ↗`;
      help.append(a);
    }
  }

  /** A pasted key that only one provider makes picks that provider. */
  detect() {
    const found = providerForApiKey(this.$("ai-key").value.trim());
    if (found && found.name !== this.$("ai-provider").value && this.list.some((p) => p.name === found.name)) {
      this.$("ai-provider").value = found.name;
      this.provider(true);
      this.status(`That looks like a ${found.name} key.`);
    }
  }

  status(text) { this.$("ai-status").textContent = text; }

  reset() {
    this.$("ai-form").reset();
    this.$("ai-id").value = "";
    this.$("ai-form-h").textContent = "Add a setup";
    this.$("ai-save").textContent = "Save and use it";
    this.$("ai-cancel").hidden = true;
    this.provider(true);
  }

  save() {
    const d = draftFrom({
      id: this.$("ai-id").value,
      provider: this.$("ai-provider").value,
      router: this.$("ai-router").value,
      model: this.$("ai-model").value,
      key: this.$("ai-key").value,
      name: this.$("ai-name").value,
    }, this.list);
    if (d.error) { this.status(d.error); return; }
    const { profile } = upsertByokProfile(d, { select: true });
    if (!profile) { this.status("This browser would not keep the setup (its storage may be off)."); return; }
    useSetup(profile);
    this.reset();
    this.render();
    this.status(`Saved "${profile.name}". The studio's assistant uses it now.`);
  }

  edit(profile) {
    const p = providerFor(profile, this.list);
    this.$("ai-id").value = profile.id;
    this.$("ai-provider").value = p ? p.name : OTHER;
    this.provider(false);
    this.$("ai-router").value = p ? "" : resolveByokRouter(profile.router);
    this.$("ai-model").value = profile.model || "";
    this.$("ai-key").value = profile.key || "";
    this.$("ai-name").value = profile.name || "";
    this.$("ai-form-h").textContent = `Change "${profile.name}"`;
    this.$("ai-save").textContent = "Save changes and use it";
    this.$("ai-cancel").hidden = false;
    this.$("ai-provider").focus();
  }

  render() {
    const { doc } = this;
    const store = loadByokStore();
    const ul = this.$("ai-list");
    ul.textContent = "";
    this.$("ai-empty").hidden = store.profiles.length > 0;
    for (const p of store.profiles) {
      const li = doc.createElement("li");
      li.className = "ai-card";
      const inUse = p.id === store.selectedId;
      if (inUse) li.setAttribute("data-in-use", "");
      const h = doc.createElement("h3");
      h.textContent = p.name || guessByokProfileName(p);
      if (inUse) {
        const b = doc.createElement("span");
        b.className = "ai-badge";
        b.textContent = "In use";
        h.append(" ", b);
      }
      const line = doc.createElement("p");
      line.className = "ai-line";
      line.textContent = `${describe(p, this.list)} · key saved in this browser`;
      const acts = doc.createElement("p");
      acts.className = "ai-card-acts";
      const btn = (text, fn, cls = "btn ghost small") => {
        const b = doc.createElement("button");
        b.type = "button";
        b.className = cls;
        b.textContent = text;
        b.addEventListener("click", fn);
        acts.append(b);
        return b;
      };
      if (!inUse) btn("Use this one", () => { useSetup(p); this.render(); this.status(`The studio's assistant uses "${p.name}" now.`); }, "btn primary small");
      btn("Change", () => this.edit(p));
      const del = btn("Delete", () => {
        if (del.dataset.sure !== "1") { del.dataset.sure = "1"; del.textContent = "Delete: sure?"; return; }
        deleteByokProfile(p.id);
        if (inUse) saveTabByokSetup(null);
        this.render();
        this.status(`Deleted "${p.name}" and forgot its key.`);
      });
      li.append(h, line, acts);
      ul.append(li);
    }
  }
}

if (typeof document !== "undefined" && document.getElementById("ai-form")) new AiSetupPage(document).start();
