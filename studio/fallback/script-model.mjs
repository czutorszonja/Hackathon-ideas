// The Studio's no-key model: a small script, not an AI, behind the manifest's default router
// (llm_router.base_url "/fallback/v1", publisher_funded). The office hour of 17 Dec 2026 asked
// that a no-key mode still run the agent network: so the runtime sends this script the real
// network (each agent's instructions and tools, as it would send a model), and the script
// answers as a model would, one step at a time: a tool call, or the reply. The tools then run
// for real in the visitor's browser: the outfit changes on the page, the cutting room works out
// the cloth, and The Remnant Room (another website) is asked only after the visitor allows it.
//
// It reads only the request it is given and keeps nothing. With a visitor's own key the runtime
// never calls it (the key goes to the provider at llm_router.byok_router).

export const MODEL = "szugar-no-key-script";

export const NOTE = "(No AI key, so a small script on this site chose these steps. Add your own key in Your AI setups and ask anything in your own words.)";

const HELP = "Without an AI key I can follow simple requests: \"add the long sleeves\", \"make it a midi\", \"make these wide-leg trousers\", \"reverse the top\", \"take off the sleeves\", \"undo\", \"how much cloth do I need?\", \"does The Remnant Room have the cloth?\" and \"what can I make from the leftovers?\".";

/** The visitor's (or the calling agent's) words for this turn, and the tool results since. */
export function turnOf(messages = []) {
  let i = messages.length - 1;
  while (i >= 0 && messages[i].role !== "user") i--;
  const user = i >= 0 ? messages[i] : null;
  const text = user ? (typeof user.content === "string" ? user.content : (user.content || []).map((p) => p.text || "").join(" ")) : "";
  const results = [];
  const calls = new Map();
  for (const m of messages.slice(i + 1)) {
    if (m.role === "assistant") for (const c of m.tool_calls || []) calls.set(c.id, c.function && c.function.name);
    if (m.role === "tool") {
      let data = null;
      try { data = JSON.parse(m.content); } catch { data = null; }
      // a site action's receipt wraps its result: {action, status, result} (or error)
      let status = "";
      if (data && typeof data === "object" && typeof data.status === "string" && "action" in data) {
        status = data.status;
        data = data.result !== undefined ? data.result : { ok: false, error: data.error && (data.error.message || data.error) || data.message || "That step did not work." };
      }
      results.push({ name: m.name || calls.get(m.tool_call_id) || "", text: String(m.content || ""), data, status });
    }
  }
  return { text, results };
}

/** Which agent the request is for: "front", "cutter" or "shop", by the tools it has. */
export function agentOf(tools = [], system = "") {
  const names = new Set(tools.map((t) => t.function && t.function.name));
  if (names.has("szugar_cutting_room")) return "front";
  if (names.has("website_search_fabrics") || names.has("website_suggest_offcut_makes") || /remnant room/i.test(system) && !names.has("website_change_outfit")) return "shop";
  if (/cutting room/i.test(system)) return "cutter";
  return "front";
}

const said = (r) => {
  const d = r && r.data;
  if (d && typeof d === "object") {
    for (const k of ["message", "text", "summary", "says", "reply", "error", "reason"]) if (typeof d[k] === "string" && d[k].trim()) return d[k].trim();
  }
  return String((r && r.text) || "").replace(/\s+/g, " ").slice(0, 600);
};
const failed = (r) => Boolean(r && ((r.status && r.status !== "succeeded") || (r.data && typeof r.data === "object" && (r.data.ok === false || r.data.error))));
const call = (name, args = {}) => ({ toolCalls: [{ id: `call_${name}_${Math.random().toString(36).slice(2, 8)}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
const reply = (content) => ({ content });

/** The newest studio state or assembly the tools returned this turn. */
function latest(results) {
  let state = null;
  let assembly = null;
  for (const r of results) {
    const d = r.data;
    if (!d || typeof d !== "object") continue;
    if (d.assembly) assembly = d.assembly;
    if (d.outfit && d.fabric) state = d;
    if (d.state && d.state.assembly) assembly = d.state.assembly;
  }
  return { state, assembly: assembly || (state && state.assembly) || null };
}

const WEAR = /\b(add|wear|zip|put|swap|sleeves?|midi|mini|legs?|trousers?|shorts|bermudas?|knee|bell|elbow|waistcoat|skirt)\b/;
const STOP = new Set(["length", "the", "a", "legs", "sleeves", "top", "base"]);
const words = (s) => String(s || "").toLowerCase().replace(/[^a-z\s-]/g, " ").split(/[\s-]+/).filter(Boolean);

/** The piece the words name: the one whose own words all appear (best match first). */
export function pieceNamed(text, pieces) {
  const t = new Set(words(text).map((w) => w.replace(/s$/, "")));
  let best = null;
  let bestScore = 0;
  for (const p of pieces || []) {
    const own = words(p.name).filter((w) => !STOP.has(w)).map((w) => w.replace(/s$/, ""));
    const kind = words(p.name).filter((w) => STOP.has(w) && w !== "the" && w !== "a").map((w) => w.replace(/s$/, ""));
    if (!own.length || !own.every((w) => t.has(w) || (w === "ankle" && t.has("trouser")))) continue;
    const score = own.length * 2 + kind.filter((w) => t.has(w)).length;
    if (score > bestScore) { best = p; bestScore = score; }
  }
  return best;
}

/** The next step toward wearing `target` (a piece of assembly.available), or null when worn. */
export function stepToward(target, assembly) {
  const worn = (assembly.pieces || []);
  if (worn.some((p) => p.uid === target.uid)) return null;
  const now = (assembly.available || []).find((a) => a.uid === target.uid) || target;
  if (now.ok) return { do: "attach", piece: now.uid };
  if (now.swap && now.swap.uid) return { do: "swap", piece: now.swap.uid, with: now.uid };
  if (now.code === "place" && now.kind === "trouser-leg") {
    // legs zip onto a shorts base: take off a skirt length, then swap the skirt base for shorts
    const length = worn.find((p) => p.kind === "skirt-length");
    if (length) return { do: "remove", piece: length.uid };
    const shorts = (assembly.available || []).find((a) => a.kind === "shorts-base");
    if (shorts && shorts.ok) return { do: "attach", piece: shorts.uid };
    if (shorts && shorts.swap) return { do: "swap", piece: shorts.swap.uid, with: shorts.uid };
  }
  if (now.code === "occupied") {
    // the same place holds another piece of its kind: take that one off first
    const other = worn.find((p) => p.kind === now.kind);
    if (other) return { do: "remove", piece: other.uid };
  }
  return { stuck: now.reason || `${now.name} can't go on this outfit.` };
}

const cm = (pairs) => pairs.map(([w, l]) => `${w} × ${l} cm`).join(", ");

function clothLines(fabric) {
  if (!fabric || !Array.isArray(fabric.perFace)) return "";
  const lines = fabric.perFace.map((f) => `${f.metres} m of ${f.fabric} ${f.colour} (${f.cloth}, for ${(f.pieces || []).join(" and ")})`);
  return `${lines.join("; ")}. In all ${fabric.totalMetres} m at ${fabric.widthCm} cm wide, about £${fabric.totalPriceGBP}.`;
}

function front(text, results) {
  const t = text.toLowerCase();
  const { state, assembly } = latest(results);
  const last = results[results.length - 1];
  // Browse is a read of the local marketplace. A separate request is required to wear a match.
  if (last?.data?.matches && last.name === "website_get_studio_state") {
    const { matches, note, plan } = last.data;
    const blocked = plan && matches.every(m=>!m.fits && m.reason===matches[0].reason);
    const options = matches.map((m,i) => (i+1)+" · "+m.name+" by "+m.maker+". "+m.cloth+"."+(m.fits || blocked ? "" : " "+m.reason));
    return reply([plan || (options.length ? "From the collective" : "I found no matching pattern. Try a different cut or style."), ...options, note,
      matches.length && !blocked ? "Pick a piece or say “try the first one”. Cloth from The Remnant Room." : "",
      "Demo search · no AI key used."].filter(Boolean).join("\n\n"));
  }
  const which = /^(?:please )?(?:try(?: on)?|wear|put on|fit) (?:the |number |option |match )*(first|second|third|one|two|three|[123])(?: one| on| please| piece| match| option)*[.!?]*$/i.exec(t.trim());
  const named = /^(?:please )?(?:try(?: on)?|fit) (?:the )?(.{2,60}?)(?: please)?[.!?]*$/i.exec(t.trim());
  if (named && !which && !/^(the )?(sample|look|long sleeves|shorts|mini|trousers|wide legs)$/.test(named[1])) {
    if (last) return reply(said(last)+" (Demo fitting.)");
    return call("website_change_outfit", {do:"try",piece:named[1]});
  }
  if (which) {
    if (last) return reply(said(last)+" (Demo fitting.)");
    const number = {first:1,second:2,third:3,one:1,two:2,three:3}[which[1]] || which[1];
    return call("website_change_outfit", {do:"try",piece:String(number)});
  }
  const exploring = /\b(browse|marketplace|collective|cosplay|gothic|goth|baroque|victorian|metallic|rococo|1800s|pipacs|kavics|streetwear|cottagecore|motorsport|racing|folk|poppy|poppies|bridal|balletcore|techwear|tartan|sporty|punk|gingham|disco|boho)\b/.test(t)
    || /\b(show|find|suggest|search|recommend|keep|what|looking for)\b/.test(t) && /\b(panels?|legs?|skirt lengths?|extensions?|zips? (to|onto)|mini|shorts|base)\b/.test(t)
    || /\b(find|looking for|recommend|show me|suggest|search|match)\b/.test(t) && /\b(designs?|styles?|sleeves?|tops?|blouses?|pieces?|skirts?|trousers|jeans|pants|shorts|makers?|labels?|designers?|collection|looks?|necklines?|clothes|outfits?|dresses?)\b/.test(t);
  if (!last && exploring && !/\b(stock|deadstock|metres|offcuts?|leftovers?|undo|reverse|remove|unzip|reversible)\b/.test(t)) return call("website_get_studio_state",{browse:text.slice(0,500)});
  // answers from the other agents end the turn
  if (last && last.name === "szugar_cutting_room") return reply(`The cutting room says: ${said(last)}`);
  if (last && /remnant_room/.test(last.name)) {
    const leftovers = state && state.fabric && state.fabric.leftovers;
    const extra = /left ?overs?|off ?cuts?|scraps?|waste/.test(t) && leftovers && leftovers.charityIdea ? ` From the studio's side: ${leftovers.charityIdea}` : "";
    return reply(`The Remnant Room says: ${said(last)}${extra}`);
  }
  if (!state && !results.some((r) => r.name === "website_get_studio_state")) return call("website_get_studio_state");
  if (!state) return reply(`I could not read the studio just now. ${HELP}`);

  if (/left ?overs?|off ?cuts?|scraps?|waste/.test(t)) {
    const lo = state.fabric && state.fabric.leftovers;
    const cuts = lo && Array.isArray(lo.offcutsCm) ? lo.offcutsCm : [];
    if (!cuts.length) return reply(lo && lo.charityIdea ? lo.charityIdea : "This outfit leaves no offcuts big enough to use.");
    return call("remnant_room", { request: `Offcut sizes from my cutting layout (cm): ${cm(cuts)}. Which small makes fit them, with their cut lists, and can your charity groups take the scraps?` });
  }
  if (/remnant|deadstock|in stock|have (the|it|this|enough)|supply|buy|order|basket/.test(t)) {
    const per = (state.fabric && state.fabric.perFace) || [];
    const want = per.map((f) => `${f.metres} m ${f.fabric} ${f.colour}`).join(", ");
    return call("remnant_room", { request: want ? `Do you have this deadstock cloth: ${want}?` : text });
  }
  if (/how much|metres|meters|yardage|cost|price|cloth do i need|fabric do i need/.test(t)) {
    if (!results.some((r) => r.name === "szugar_cutting_room")) return call("szugar_cutting_room", { request: `${text} (the outfit on the figure now)` });
  }
  if (/\b(undo|change it back|go back)\b/.test(t)) {
    if (!results.some((r) => r.name === "website_change_outfit")) return call("website_change_outfit", { do: "undo" });
    return reply(`${said(last)} ${NOTE}`);
  }
  const worn = (assembly && assembly.pieces) || [];
  if (/revers|inside out|other side|other colour|flip/.test(t)) {
    const done = results.filter((r) => r.name === "website_change_outfit");
    if (done.length) return reply(`${done.map(said).join(" ")} That's styling: the cut stays. ${NOTE}`);
    const named = pieceNamed(t, worn) || (/\btop\b/.test(t) && worn.find((p) => p.group === "tops")) || (/skirt|bottom/.test(t) && worn.find((p) => /skirt|trousers/.test(p.group)));
    const piece = named || worn[0];
    if (!piece) return reply(`Nothing is on the figure to reverse. ${HELP}`);
    return call("website_change_outfit", { do: "reverse", piece: piece.uid });
  }
  if (/take off|remove|unzip|without/.test(t)) {
    const done = results.filter((r) => r.name === "website_change_outfit");
    if (done.length) return reply(`${done.map(said).join(" ")} That's styling: nothing was recut. ${NOTE}`);
    const piece = pieceNamed(t, worn);
    if (!piece) return reply(`Which piece should come off? On the figure: ${worn.map((p) => p.name).join(", ")}.`);
    return call("website_change_outfit", { do: "remove", piece: piece.uid });
  }
  // From Home the figure wears the visitor's own design, not the capsule, so no piece can zip on:
  // the sample look (tee + mini) goes on first, then the studio is read again
  const changed = results.filter((r) => r.name === "website_change_outfit");
  if (assembly && !(assembly.available || []).length && WEAR.test(t)) {
    if (!changed.length) return call("website_change_outfit", { do: "preset", preset: "tee-mini" });
    if (last && last.name !== "website_get_studio_state") return call("website_get_studio_state");
  }
  // a piece to wear: step by step, re-reading the assembly each change returns
  const target = pieceNamed(t, (assembly && assembly.available) || []) || pieceNamed(t, worn);
  if (target) {
    const done = results.filter((r) => r.name === "website_change_outfit");
    if (done.length && failed(done[done.length - 1])) return reply(`${said(done[done.length - 1])} ${NOTE}`);
    const step = stepToward(target, assembly);
    if (step && !step.stuck && done.length < 6) return call("website_change_outfit", step);
    if (step && step.stuck) return reply(`${step.stuck} ${NOTE}`);
    const first = done.length ? done.map(said).filter(Boolean).join(" ") : `${target.name} is already on.`;
    return reply(`${first} That's styling: nothing was recut. ${NOTE}`);
  }
  const look = worn.map((p) => p.name).join(" + ");
  return reply(`${look ? `On the figure: ${look}. ` : ""}${HELP} ${NOTE}`);
}

function cutter(text, results) {
  const { state } = latest(results);
  if (!state && !results.some((r) => r.name === "website_get_studio_state")) return call("website_get_studio_state");
  if (!state || !state.fabric) return reply("I could not read the outfit's cloth just now.");
  const lo = state.fabric.leftovers;
  const left = lo && Array.isArray(lo.offcutsCm) && lo.offcutsCm.length ? ` Offcuts left after cutting: ${cm(lo.offcutsCm.slice(0, 4))}${lo.offcutsCm.length > 4 ? " and more" : ""}.` : "";
  return reply(`For ${(state.fabric.madeByYou || []).join(" and ") || "this outfit"}: ${clothLines(state.fabric)}${left}`);
}

function parseOffcuts(text) {
  const out = [];
  for (const m of String(text).matchAll(/(\d+(?:\.\d+)?)\s*[×x*]\s*(\d+(?:\.\d+)?)/g)) out.push({ widthCm: Number(m[1]), lengthCm: Number(m[2]) });
  return out;
}

function shop(text, results, tools) {
  const names = new Set(tools.map((t) => t.function && t.function.name));
  const last = results[results.length - 1];
  if (last) {
    const d = last.data;
    if (last.name === "website_suggest_offcut_makes" && d && Array.isArray(d.makes)) {
      const cutList = (cut) => (Array.isArray(cut) ? cut : []).map((c) => `${c.count || 1} × ${c.piece || "piece"} ${c.widthCm} × ${c.lengthCm} cm`).join(" and ");
      const makes = d.makes.slice(0, 4).map((m) => `${m.name}${m.finished ? ` (${m.finished})` : ""}${m.cut ? `: cut ${cutList(m.cut)}${m.joined ? ", joined end to end" : ""}` : ""}`);
      const trims = typeof d.charityTrims === "string" && d.charityTrims ? ` ${d.charityTrims}` : "";
      return reply(makes.length ? `These fit your offcuts: ${makes.join("; ")}.${trims}` : `${d.note || "None of our small makes fit those offcuts."}${trims}`);
    }
    if (last.name === "website_search_fabrics" && d && typeof d === "object") {
      const list = d.fabrics || d.results || [];
      if (Array.isArray(list) && list.length) {
        const lines = list.slice(0, 3).map((f) => {
          const cols = (f.colours || []).slice(0, 3).map((c) => `${c.name}${c.stockMetres != null ? ` (${c.stockMetres} m in stock)` : ""}`).join(", ");
          return `${f.name || f.id}${cols ? ` in ${cols}` : ""}, ${f.price || `£${f.pricePerMetre}/m`}, ${f.widthCm} cm wide${f.origin ? `. ${f.origin}` : ""}`;
        });
        return reply(`Yes, from our deadstock: ${lines.join("; ")}. Ask the studio to add it to a bag here; you confirm it in our own window.`);
      }
      if (d.ok !== false) return reply("We have nothing that matches in stock just now. Ask for another fabric or colour.");
    }
    return reply(said(last));
  }
  const offcuts = parseOffcuts(text);
  if (names.has("website_suggest_offcut_makes") && (offcuts.length || /off ?cuts?|left ?overs?|scraps?/i.test(text))) {
    return call("website_suggest_offcut_makes", { offcuts: offcuts.length ? offcuts : [{ widthCm: 20, lengthCm: 30 }] });
  }
  if (names.has("website_search_fabrics")) {
    // the first cloth named, such as "0.8 m wool-crepe pearl": fabric words and a colour
    const m = String(text).match(/(\d+(?:\.\d+)?)\s*m\s+([a-z]+(?:-[a-z]+)*)(?:\s+([a-z]+))?/i);
    const args = m ? { query: m[2].replace(/-/g, " "), ...(m[3] ? { colour: m[3] } : {}), minMetres: Number(m[1]) } : { query: String(text).replace(/[^\w\s-]/g, " ").trim().slice(0, 120) };
    return call("website_search_fabrics", args);
  }
  return reply("Hello from The Remnant Room. Ask us for deadstock cloth by fabric and colour, or send offcut sizes for small makes.");
}

/**
 * One model step for an OpenAI chat-completions request: {content} or {toolCalls}.
 *
 * :param body: The request body ({model, messages, tools}).
 */
export function scriptedStep(body = {}) {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const tools = Array.isArray(body.tools) ? body.tools : [];
  const system = messages.filter((m) => m.role === "system").map((m) => String(m.content || "")).join("\n");
  const { text, results } = turnOf(messages);
  const who = agentOf(tools, system);
  const has = new Set(tools.map((t) => t.function && t.function.name));
  let out = who === "shop" ? shop(text, results, tools) : who === "cutter" ? cutter(text, results) : front(text, results);
  // never call a tool the agent was not given
  if (out.toolCalls && !out.toolCalls.every((c) => has.has(c.function.name))) out = reply(HELP);
  if (results.length >= 10 && out.toolCalls) out = reply(`I stopped after ten steps. ${NOTE}`);
  return out;
}

/** The step as an OpenAI server-sent event stream (what the runtime reads). */
export function asEventStream(step, model = MODEL) {
  const id = `chatcmpl-${Math.random().toString(36).slice(2, 10)}`;
  const chunk = (delta, finish = null) => `data: ${JSON.stringify({ id, object: "chat.completion.chunk", model, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
  let s = chunk({ role: "assistant" });
  if (step.toolCalls) {
    s += chunk({ tool_calls: step.toolCalls.map((c, index) => ({ index, ...c })) });
    s += chunk({}, "tool_calls");
  } else {
    s += chunk({ content: step.content || "" });
    s += chunk({}, "stop");
  }
  return `${s}data: [DONE]\n\n`;
}
