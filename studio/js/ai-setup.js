// Your AI setups (ai.html): the visitor's saved AI providers, keys and models, in one place.
//
// It keeps them with the runtime's own store (runtime/byok.js, the "Saved setup" list in the
// chat's AI model settings), so the chat's AI menu (ask-panel.js addModelPicker) and the
// runtime see the same setups. Keys stay in this browser: localStorage for the saved setups,
// and this tab's sessionStorage for the one in use. The page sends a key to one place only: the
// provider it belongs to, to ask which models it can use (ai-models.js), so the model and the
// effort are chosen from lists and never typed.

import {
  loadByokStore, upsertByokProfile, deleteByokProfile, selectByokProfile, saveTabByokSetup,
  guessByokProfileName, resolveByokRouter, portableByokRouter,
} from "../runtime/byok.js";
import { normalizeModelName } from "../runtime/model.js";
import { API_KEY_PROVIDERS, providerForApiKey } from "../runtime/ui.js";
import { EFFORTS, askModels, effortsFor, knownModels, listNeedsKey, makerOf, prettyModel } from "./ai-models.js";
import { effortOf, saveEffort, useEffort } from "./provider-bridge.js";

const OTHER = "other";
/** The model chosen first for a provider, when it is not the runtime's own choice. */
const FIRST = Object.freeze({ anthropic: "claude-opus-5-6" });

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
  if (!m) return { error: "Choose the model." };
  return { id, key: k, model: m, router: portableByokRouter(r), name: String(name || "").trim() || (p ? p.name : guessByokProfileName({ router: r, model: m })), runner: false };
}

/** Use a saved setup in the studio: select it and apply it to this tab (runtime/byok.js), with its effort. */
export function useSetup(profile) {
  selectByokProfile(profile.id);
  saveTabByokSetup(profile);
  useEffort(effortOf(profile.id));
}

/** The words for an effort level in a sentence: "extra high effort". */
export function effortWords(id) {
  const e = id && EFFORTS.find((x) => x.id === id);
  return e ? `${e.name.split(":")[0].toLowerCase()} effort` : "";
}

/** A model list in groups for the drop-down: [{label, models}], the suggested ones first. */
export function groupModels(models, suggested = []) {
  const first = suggested.map((id) => models.find((m) => m.id === id)).filter(Boolean);
  const rest = models.filter((m) => !first.includes(m));
  // ("~anthropic/claude-opus-latest" is OpenRouter's name for a maker's newest model)
  const makerIn = (m) => (m.id.includes("/") && !m.id.startsWith("models/") ? m.id.split("/")[0].replace(/^~/, "") : "");
  const makers = new Set(rest.map(makerIn));
  if (!first.length && makers.size < 2) return [{ label: "", models: rest }];
  const groups = first.length ? [{ label: "Suggested", models: first }] : [];
  if (makers.size < 2) return rest.length ? [...groups, { label: "All the others", models: rest }] : groups;
  for (const maker of [...makers].sort()) {
    const list = rest.filter((m) => makerIn(m) === maker);
    groups.push({ label: maker || "Others", models: list.sort((a, b) => a.name.localeCompare(b.name)) });
  }
  return groups;
}

class AiSetupPage {
  constructor(doc) {
    this.doc = doc;
    this.list = providers();
    this.models = [];
    this.asked = 0;
    this.$ = (id) => doc.getElementById(id);
  }

  start() {
    const sel = this.$("ai-provider");
    for (const p of this.list) sel.append(new Option(`${p.name}${p.note ? ` (${p.note.toLowerCase()})` : ""}`, p.name));
    sel.append(new Option("Another OpenAI-compatible API", OTHER));
    sel.addEventListener("change", () => this.provider());
    this.$("ai-key").addEventListener("input", () => this.detect());
    this.$("ai-router").addEventListener("change", () => this.provider());
    this.$("ai-model").addEventListener("change", () => this.efforts(this.$("ai-effort").value));
    this.$("ai-ask").addEventListener("click", () => this.ask());
    this.$("ai-show").addEventListener("click", () => {
      const key = this.$("ai-key");
      const show = key.type === "password";
      key.type = show ? "text" : "password";
      this.$("ai-show").textContent = show ? "Hide" : "Show";
      this.$("ai-show").setAttribute("aria-pressed", String(show));
    });
    this.$("ai-form").addEventListener("submit", (e) => { e.preventDefault(); this.save(); });
    this.$("ai-cancel").addEventListener("click", () => this.reset());
    this.provider();
    this.render();
  }

  chosen() { return this.list.find((x) => x.name === this.$("ai-provider").value) || null; }

  router() { const p = this.chosen(); return p ? p.router : this.$("ai-router").value.trim(); }

  /** The chosen provider: its key link and its models, and the address field for another API. */
  provider(model = "", effort = "") {
    const p = this.chosen();
    this.$("ai-router-field").hidden = Boolean(p);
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
    this.asked += 1; // a list still on its way belongs to the provider before
    const first = (p && (FIRST[makerOf(p.router)] || p.model)) || "";
    const known = p ? knownModels(p.router, first) : [];
    if (model && !known.some((m) => m.id === model)) known.push({ id: model, name: prettyModel(model), efforts: effortsFor(model), sees: null });
    this.show(known, model || first, effort);
    this.offer();
  }

  /** Ask for the live list when it is safe to: a public list, or a key this provider makes. */
  offer() {
    const router = this.router();
    const key = this.$("ai-key").value.trim();
    const p = this.chosen();
    const found = key ? providerForApiKey(key) : null;
    const button = this.$("ai-ask");
    button.hidden = true;
    if (!router) { this.modelHelp("Give the address and your key first."); return; }
    if (!listNeedsKey(router) || (p && found && found.name === p.name)) { this.ask(); return; }
    if (key) { button.hidden = false; this.modelHelp(p ? "" : "Your key goes to this address to ask for its models."); return; }
    this.modelHelp("Paste your key and this list fills with the models it can use today.");
  }

  /** The models this key can use, from the provider itself. */
  async ask() {
    const turn = (this.asked += 1);
    const router = this.router();
    const p = this.chosen();
    const who = p ? p.name : "the provider";
    this.$("ai-ask").hidden = true;
    this.modelHelp(`Asking ${who} for its models…`);
    const got = await askModels(router, this.$("ai-key").value.trim());
    if (turn !== this.asked) return;
    if (got.ok) {
      const now = this.$("ai-model").value;
      const first = (p && (FIRST[makerOf(p.router)] || p.model)) || "";
      const want = [now, first].find((id) => got.models.some((m) => m.id === id)) || got.models[0].id;
      const gone = now && now !== want && this.$("ai-id").value;
      this.show(got.models, want, this.$("ai-effort").value, knownModels(router, first).map((m) => m.id));
      this.modelHelp(gone ? `${who} no longer offers ${prettyModel(now)} for this key. Choose another one.` : `${got.models.length} model${got.models.length === 1 ? "" : "s"} that can run the agents, from ${who} just now.`);
      return;
    }
    if (!p && !this.models.length) this.ownModel(true);
    this.modelHelp(got.reason === "key" ? `${who[0].toUpperCase()}${who.slice(1)} did not accept this key.`
      : p ? `${who} did not send its list. These are the usual ones.` : "This address did not send a list of models, so write the model’s name as the provider does.");
  }

  modelHelp(text) { this.$("ai-model-help").textContent = text; }

  /** An API that cannot list its models: its model's name is typed instead. */
  ownModel(on) {
    this.$("ai-model-own").hidden = !on;
    this.$("ai-model").hidden = on;
    if (on) this.efforts("", ["low", "medium", "high"]);
  }

  /** Fill the model list and choose one. */
  show(models, id, effort = "", suggested = []) {
    this.models = models;
    this.ownModel(false);
    const sel = this.$("ai-model");
    sel.textContent = "";
    for (const g of groupModels(models, suggested)) {
      const into = g.label ? Object.assign(this.doc.createElement("optgroup"), { label: g.label }) : sel;
      for (const m of g.models) into.append(new Option(m.name, m.id));
      if (into !== sel) sel.append(into);
    }
    sel.disabled = !models.length;
    if (!models.length) sel.append(new Option("Give the address and key first", ""));
    else sel.value = id;
    this.efforts(effort);
  }

  /** The effort levels the chosen model takes. */
  efforts(want = "", levels = null) {
    const m = this.models.find((x) => x.id === this.$("ai-model").value);
    const ids = levels || (m ? m.efforts : []);
    const sel = this.$("ai-effort");
    sel.textContent = "";
    for (const e of EFFORTS) if (!e.id || ids.includes(e.id)) sel.append(new Option(e.name, e.id));
    sel.value = ids.includes(want) ? want : "";
    sel.disabled = !ids.length;
    this.$("ai-effort-help").textContent = ids.length ? "How long the model thinks before it answers. More effort is slower and costs more." : m ? "This model has no effort setting to choose." : "";
  }

  /** A pasted key that only one provider makes picks that provider. */
  detect() {
    const found = providerForApiKey(this.$("ai-key").value.trim());
    if (found && found.name !== this.$("ai-provider").value && this.list.some((p) => p.name === found.name)) {
      this.$("ai-provider").value = found.name;
      this.provider();
      this.status(`That looks like ${/^[AEIOU]/.test(found.name) ? "an" : "a"} ${found.name} key.`);
      return;
    }
    clearTimeout(this.typing);
    this.typing = setTimeout(() => this.offer(), 400);
  }

  status(text) { this.$("ai-status").textContent = text; }

  reset() {
    this.$("ai-form").reset();
    this.$("ai-id").value = "";
    this.$("ai-form-h").textContent = "Add a setup";
    this.$("ai-save").textContent = "Save and use it";
    this.$("ai-cancel").hidden = true;
    this.provider();
  }

  save() {
    const d = draftFrom({
      id: this.$("ai-id").value,
      provider: this.$("ai-provider").value,
      router: this.$("ai-router").value,
      model: this.$("ai-model").hidden ? this.$("ai-model-own").value : this.$("ai-model").value,
      key: this.$("ai-key").value,
      name: this.$("ai-name").value,
    }, this.list);
    if (d.error) { this.status(d.error); return; }
    const { profile } = upsertByokProfile(d, { select: true });
    if (!profile) { this.status("This browser would not keep the setup (its storage may be off)."); return; }
    saveEffort(profile.id, this.$("ai-effort").value);
    useSetup(profile);
    this.reset();
    this.render();
    this.status(`Saved "${profile.name}". The studio's assistant uses it now.`);
  }

  edit(profile) {
    const p = providerFor(profile, this.list);
    this.$("ai-id").value = profile.id;
    this.$("ai-provider").value = p ? p.name : OTHER;
    this.$("ai-router").value = p ? "" : resolveByokRouter(profile.router);
    this.$("ai-key").value = profile.key || "";
    this.provider(profile.model || "", effortOf(profile.id));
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
      line.textContent = [describe(p, this.list), effortWords(effortOf(p.id)), "key saved in this browser"].filter(Boolean).join(" · ");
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
        saveEffort(p.id, "");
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
