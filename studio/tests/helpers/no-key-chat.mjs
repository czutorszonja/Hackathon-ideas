// A visitor's chat without an AI key, in Node: the real page logic (StudioPage, SiteActions) and
// the real script (fallback/script-model.mjs), with the runtime's tool loop between them.
import { readFileSync } from "node:fs";
import { StudioPage } from "../../js/app.js";
import { SiteActions } from "../../site-actions.js";
import { scriptedStep } from "../../fallback/script-model.mjs";

const tool = (name) => ({ type: "function", function: { name } });
// each agent gets the tools and the instructions the published network gives it
const agents = JSON.parse(readFileSync(new URL("../../szugar_studio.network.json", import.meta.url), "utf8")).tools;
const agent = (name) => {
  const a = agents.find((x) => x.name === name);
  return { system: a.instructions, tools: [...a.tools.filter((t) => !/^https?:/.test(t)), ...(a.tools.some((t) => /remnant_room/.test(t)) ? ["http_localhost_8081_remnant_room"] : []), "render_cruse"].map(tool) };
};
const FRONT = agent("szugar_studio_assistant"), ROOMS = Object.fromEntries(["szugar_cutting_room", "szugar_fitting_room"].map((name) => [name, agent(name)]));

export class NoKeyChat {
  /** `bare`: the mannequin with nothing on, as the studio opens; otherwise the sample outfit. */
  constructor({ bare = false } = {}) {
    this.page = new StudioPage();
    if (!(bare ? this.page.startBare() : this.page.loadSample("capsule")).ok) throw new Error("no outfit to start from");
    this.history = [];
    this.tools = FRONT.tools;
    this.turns = 0;
    this.yes = true; // what the visitor answers when the browser asks before a booking
  }

  /** One message. {reply, calls: [[tool, args]], options: marketplace choices shown, inside: the calls of the two rooms} */
  async say(content) {
    this.page.request = `run-${++this.turns}`; // the page groups undo by request
    const api = SiteActions.tools(this.page);
    const out = { calls: [], options: [], inside: [] };
    const run = async (tools, messages, front) => {
      for (let i = 0; i < 12; i++) { // the manifest's max_steps
        const step = scriptedStep({ messages, tools });
        if (!step.toolCalls) return step.content;
        messages.push({ role: "assistant", content: "", tool_calls: step.toolCalls });
        for (const c of step.toolCalls) {
          const name = c.function.name, args = JSON.parse(c.function.arguments);
          if (front) out.calls.push([name.replace("website_", ""), args]);
          let result = "Rendered.";
          if (name === "render_cruse") out.options.push(...(args.presentation.components[0].options || []).map((o) => o.title));
          else if (ROOMS[name]) result = await run(ROOMS[name].tools, [{ role: "system", content: ROOMS[name].system }, { role: "user", content: args.request }], false);
          else if (/remnant_room/.test(name)) result = "In stock: 1.2 m.";
          else {
            const action = name.slice("website_".length);
            if (!front) out.inside.push([action, args]);
            // the browser puts an irreversible action to the visitor first
            if (api[action].effect === "irreversible" && !this.yes) { messages.push({ role: "tool", tool_call_id: c.id, name, content: JSON.stringify({ action, requestId: "r", status: "cancelled" }) }); continue; }
            try { result = JSON.stringify({ action, requestId: "r", status: "succeeded", result: await api[action].execute(args) }); } catch (e) { result = `Error from tool: ${e.message}`; }
          }
          messages.push({ role: "tool", tool_call_id: c.id, name, content: String(result) });
        }
      }
      throw new Error(`ran out of steps: ${content}`);
    };
    out.messages = [{ role: "system", content: FRONT.system }, ...this.history, { role: "user", content }]; // filled by the talk
    out.reply = await run(FRONT.tools, out.messages, true);
    this.history.push({ role: "user", content }, { role: "assistant", content: out.reply });
    return out;
  }

  /** What the figure wears: "Crew top=wool-crepe/pearl + Mini=wool-crepe/ink". */
  wearing() {
    return this.page.modules.map((m) => {
      const c = this.page.clothState(m)[m.faceOut || "side1"];
      return `${this.page.nameOf(m)}=${c ? `${c.fabric}/${c.colour}` : "?"}`;
    }).join(" + ");
  }
}
