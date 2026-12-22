// A visitor's chat without an AI key, in Node: the real page logic (StudioPage, SiteActions) and
// the real script (fallback/script-model.mjs), with the runtime's tool loop between them.
import { StudioPage } from "../../js/app.js";
import { SiteActions } from "../../site-actions.js";
import { scriptedStep } from "../../fallback/script-model.mjs";

const tool = (name) => ({ type: "function", function: { name } });
const WEBSITE = ["get_studio_state", "start_design", "make_design", "draft_pattern", "set_measurements", "set_fit", "change_outfit", "set_cloth", "set_fabric", "set_preview"].map((n) => `website_${n}`);
const FRONT = [...WEBSITE, "szugar_cutting_room", "http_localhost_8081_remnant_room", "render_cruse"].map(tool);

export class NoKeyChat {
  constructor() {
    this.page = new StudioPage();
    if (!this.page.loadSample("capsule").ok) throw new Error("no sample outfit");
    this.history = [];
    this.turns = 0;
  }

  /** One message. {reply, calls: [[tool, args]], options: marketplace choices shown} */
  async say(content) {
    this.page.request = `run-${++this.turns}`; // the page groups undo by request
    const api = SiteActions.tools(this.page);
    const out = { calls: [], options: [] };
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
          else if (name === "szugar_cutting_room") result = await run(WEBSITE.map(tool), [{ role: "system", content: "You are the cutting room of the site." }, { role: "user", content: args.request }], false);
          else if (/remnant_room/.test(name)) result = "In stock: 1.2 m.";
          else {
            const action = name.slice("website_".length);
            try { result = JSON.stringify({ action, requestId: "r", status: "succeeded", result: await api[action].execute(args) }); } catch (e) { result = `Error from tool: ${e.message}`; }
          }
          messages.push({ role: "tool", tool_call_id: c.id, name, content: String(result) });
        }
      }
      throw new Error(`ran out of steps: ${content}`);
    };
    out.reply = await run(FRONT, [{ role: "system", content: "You are the assistant." }, ...this.history, { role: "user", content }], true);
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
