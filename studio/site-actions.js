// Registers the SZUGAR Studio's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Every action wraps a method of App.page, the same methods the page's own controls call.
// Import the page script by the same URL index.html uses, so there is one page state.
import { App } from "./js/app.js";
import { MODULES, KINDS } from "./js/garments/index.js";
import { COLLECTIVE, FACE_COLOURS, SIDE1_PRINTS, PRESETS, STUDIO_FACES } from "./js/config.js";

const num = (description, minimum, maximum) => (description ? { type: "number", minimum, maximum, description } : { type: "number", minimum, maximum });
const KIND = { type: "string", enum: KINDS };
const OPTIONS = {
  type: "object",
  additionalProperties: false,
  description: "length; shape. skirt-length: knee|midi|maxi; straight|a-line|flared. trouser-leg: knee|ankle; straight|wide|flared|balloon. sleeve: elbow|wrist; straight|bell|bishop|puff. bodice: neckline. Bases: none.",
  properties: {
    length: { type: "string", enum: [...new Set(KINDS.flatMap((k) => MODULES[k].options.length || []))] },
    shape: { type: "string", enum: [...new Set(KINDS.flatMap((k) => MODULES[k].options.shape || []))] },
    neckline: { type: "string", enum: MODULES.bodice.options.neckline },
  },
};
// Girths and lengths in cm; the last four are optional.
const MEASUREMENTS = {
  bust: num(undefined, 60, 180),
  waist: num(undefined, 45, 165),
  hip: num(undefined, 65, 180),
  hipDepth: num("Waist to hip line; skirts need 26 or less.", 12, 32),
  height: num(undefined, 130, 210),
  upperArm: num(undefined, 18, 60),
  thigh: num(undefined, 35, 110),
  backLength: num("Nape to waist.", 32, 55),
  armLength: num("Shoulder to wrist.", 40, 80),
};

export class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.estimateOutfitAction());
    actions.register(SiteActions.setMeasurementsAction());
    actions.register(SiteActions.setFitAction());
    actions.register(SiteActions.changeOutfitAction());
    actions.register(SiteActions.setClothAction());
    actions.register(SiteActions.setFabricAction());
    actions.register(SiteActions.setPreviewAction());
  }

  static readStateAction() {
    return {
      name: "get_studio_state",
      description: "Read the studio as the visitor sees it: measurements (cm), fit bands with room to grow, outfit pieces by index (sizes, joins, adjusters, fitNow, maker), join checks, missing pieces, fabric per face, leftovers, kit, preview, collective pieces in the visitor's fit, page facts and links. Changes nothing. Call it in each turn that needs it: the visitor can also change the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  /** The input of estimate_outfit, which the bridge shares with the same schema. */
  static estimateSchema() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["measurements", "modules"],
      properties: {
        measurements: { type: "object", additionalProperties: false, required: ["bust", "waist", "hip", "hipDepth", "height"], properties: MEASUREMENTS },
        modules: {
          type: "array", minItems: 1, maxItems: 8,
          items: { type: "object", additionalProperties: false, required: ["kind"], properties: { kind: KIND, options: OPTIONS } },
        },
        fit: {
          type: "object", additionalProperties: false, required: ["mode"], description: "Default: suggested bands.",
          properties: { mode: { type: "string", enum: ["band", "measure"] }, band: { type: "string", enum: ["A", "B", "C", "D", "E", "F", "auto"], description: "Mode band only." } },
        },
        fabricWidthCm: num("Default 150.", 70, 300),
      },
    };
  }

  static estimateOutfitAction() {
    return {
      name: "estimate_outfit",
      description: "What-if for measurements given in the chat: fit bands, each piece's sizes and joins, join checks, both faces' metres. Changes nothing. For the visitor's own outfit, read the state.",
      effect: "read",
      inputSchema: SiteActions.estimateSchema(),
      execute: (args) => App.page.estimateOutfit(args),
    };
  }

  static setMeasurementsAction() {
    return {
      name: "set_measurements",
      description: "Change the visitor's measurements, only when the visitor asks or gives new figures. Give only those that change, in cm (inches x 2.54, and say so). Redrafts the outfit. A piece that can't be drafted for the new body is taken out; result.note says why.",
      effect: "write",
      inputSchema: { type: "object", additionalProperties: false, properties: MEASUREMENTS },
      execute: (args) => App.page.setMeasurements(args, { source: "manual" }),
    };
  }

  static setFitAction() {
    return {
      name: "set_fit",
      description: "Choose how the outfit is cut, only when the visitor asks: mode band (band A-F, or auto for the bands their measurements suggest) or mode measure (made to measure).",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["mode"],
        properties: { mode: { type: "string", enum: ["band", "measure"] }, band: { type: "string", enum: ["A", "B", "C", "D", "E", "F", "auto"], description: "Mode band only." } },
      },
      execute: (args) => App.page.setFitMode(args),
    };
  }

  static changeOutfitAction() {
    return {
      name: "change_outfit",
      description: `Change the outfit, only when the visitor asks. One of: add {kind, options} (a studio piece); add {designer, pieceId} (try on a collective piece from the state, in its designer's cloth); update {index, options}; remove {index}; preset {preset}. Indexes come from the state and shift after a removal.`,
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["do"],
        properties: {
          do: { type: "string", enum: ["add", "update", "remove", "preset"] },
          kind: KIND,
          options: OPTIONS,
          designer: { type: "string", enum: COLLECTIVE.map((d) => d.id) },
          pieceId: { type: "string" },
          index: { type: "integer", minimum: 0, maximum: 7 },
          preset: { type: "string", enum: PRESETS.map((p) => p.id) },
        },
      },
      execute: (args) => SiteActions.changeOutfit(args),
    };
  }

  static changeOutfit(args) {
    const { do: what, kind, options, designer, pieceId, index, preset } = args;
    const extra = (allowed) => Object.keys(args).find((k) => k !== "do" && !allowed.includes(k));
    let bad = null;
    if (what === "add") {
      if (designer != null || pieceId != null) {
        bad = extra(["designer", "pieceId"]);
        if (!bad) return App.page.addModule({ source: { designer, pieceId } });
      } else {
        bad = extra(["kind", "options"]);
        if (!bad) return App.page.addModule({ kind, options: options || {} });
      }
    } else if (what === "update") {
      bad = extra(["index", "options"]);
      if (!bad) return App.page.updateModule(index, options || {});
    } else if (what === "remove") {
      bad = extra(["index"]);
      if (!bad) return App.page.removeModule(index);
    } else if (what === "preset") {
      bad = extra(["preset"]);
      if (!bad) return App.page.usePreset(preset);
    }
    return { ok: false, reason: bad ? `"${bad}" does not go with do: ${what}.` : "do must be add, update, remove or preset.", field: bad || "do" };
  }

  static setClothAction() {
    const colour = { type: "string", enum: FACE_COLOURS.map((c) => c.id) };
    return {
      name: "set_cloth",
      description: "Change the cloth of studio pieces, only when the visitor asks: no index for all of them, index for one; reset true undoes. Collective pieces keep their designer's cloth.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          index: { type: "integer", minimum: 0, maximum: 7 },
          side1: { type: "object", additionalProperties: false, properties: { print: { type: "string", enum: SIDE1_PRINTS }, colour } },
          side2: { type: "object", additionalProperties: false, properties: { colour } },
          reset: { type: "boolean" },
        },
      },
      execute: ({ index, reset, ...faces }) => (reset ? App.page.setFaces(index ?? null, index == null ? JSON.parse(JSON.stringify(STUDIO_FACES)) : null) : App.page.setFaces(index ?? null, faces)),
    };
  }

  static setFabricAction() {
    return {
      name: "set_fabric",
      description: "Change the fabric width or one-way setting, only when the visitor asks.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          widthCm: num("Common: 112, 140, 150.", 70, 300),
          directional: { type: "boolean", description: "true when side 1 is a one-way print or has a nap." },
        },
      },
      execute: (args) => App.page.setFabric(args),
    };
  }

  static setPreviewAction() {
    return {
      name: "set_preview",
      description: "Change the 3D preview, only when the visitor asks: movement, face out, turning, or body change in cm on bust, waist and hip (for a what-if; then read each piece's fitNow in the state).",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          motion: { type: "string", enum: ["still", "sway", "walk"] },
          face: { type: "string", enum: ["side1", "side2"] },
          bodyChangeCm: num(undefined, -15, 15),
          autoRotate: { type: "boolean" },
        },
      },
      execute: (args) => App.page.setPreview(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
