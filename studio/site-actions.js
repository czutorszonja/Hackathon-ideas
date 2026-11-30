// Registers Bias & Block's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Every action wraps a method of App.page, the same methods the page's own forms call.
// Import the page script by the same URL index.html uses, so there is one page state.
import { App } from "./js/app.js";
import { FABRIC_COLOURS, FABRIC_PRINTS } from "./js/config.js";

const num = (description, minimum, maximum) => ({ type: "number", minimum, maximum, description });

export class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.estimateSkirtAction());
    actions.register(SiteActions.setMeasurementsAction());
    actions.register(SiteActions.setStyleAction());
    actions.register(SiteActions.resetStyleAction());
    actions.register(SiteActions.setFabricAction());
    actions.register(SiteActions.setPreviewAction());
  }

  static readStateAction() {
    return {
      name: "get_studio_state",
      description: "Read the studio as the visitor sees it: measurements (cm), style settings, the drafted pattern's finished sizes, pieces, notes and warnings, the fabric estimate (metres for the chosen width), scan results, preview settings, allowed values and page facts with links (fabric shop, pattern shop). Changes nothing. Call it before answering about the pattern, fit, fabric amount or what the studio can do, and again in each turn that needs it: the visitor can also change the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  /** The input of estimate_skirt, which the bridge shares with the same schema. */
  static estimateSchema() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["waist", "hip", "hipDepth", "skirtLength"],
      properties: {
        waist: num("Natural waist circumference, cm.", 30, 200),
        hip: num("Fullest hip circumference, cm.", 40, 220),
        hipDepth: num("Waist to hip line down the side, cm.", 5, 50),
        skirtLength: num("Waist to knee down the side, cm.", 10, 150),
        silhouette: { type: "string", enum: ["straight", "a-line", "flared"], description: "Skirt shape. Default straight." },
        lengthCm: num("Finished length waist to hem, cm. Default: waist to knee.", 10, 150),
        fabricWidthCm: num("Fabric width, cm. Default 150.", 70, 300),
      },
    };
  }

  static estimateSkirtAction() {
    return {
      name: "estimate_skirt",
      description: "Work out a skirt's finished sizes and how many metres of fabric to buy for measurements given in the chat, such as someone else's or a what-if, on the studio's default fit (ease, allowances, waistband). Changes nothing on the page. Returns finished sizes, pieces, recommendedMetres, layout notes and warnings, or ok false with a reason and field. For the visitor's own pattern, read the studio state instead.",
      effect: "read",
      inputSchema: SiteActions.estimateSchema(),
      execute: (args) => App.page.estimateSkirt(args),
    };
  }

  static setMeasurementsAction() {
    return {
      name: "set_measurements",
      description: "Change body measurements. Call it only when the visitor asks for a change or gives new figures for their own pattern. Give only the ones that change, in centimetres (convert inches x 2.54 and say so). Redrafts the pattern. Returns the new state, or ok false with a reason and field.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          waist: num("Natural waist circumference, cm.", 30, 200),
          hip: num("Fullest hip circumference, cm.", 40, 220),
          hipDepth: num("Waist to hip line down the side, cm.", 5, 50),
          skirtLength: num("Waist to knee down the side, cm.", 10, 150),
          bust: num("Bust, cm. Only shapes the 3D mannequin.", 40, 220),
          height: num("Height, cm. Only shapes the 3D mannequin.", 80, 230),
        },
      },
      execute: (args) => App.page.setMeasurements(args, { source: "manual" }),
    };
  }

  static setStyleAction() {
    return {
      name: "set_style",
      description: "Change the skirt's style, only when the visitor asks. Give only what changes. For 'longer/shorter by N cm', read the current lengthCm first and pass the new total. Changing silhouette resets hem flare to that shape's default unless hemFlareCm is given. Returns the new state with finished sizes, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          silhouette: { type: "string", enum: ["straight", "a-line", "flared"], description: "Skirt shape." },
          lengthCm: num("Finished length waist to hem, cm.", 10, 150),
          hemFlareCm: num("Extra hem width at each side seam of each pattern piece, cm.", 0, 60),
          useDefaultFlare: { type: "boolean", description: "true to go back to the silhouette's default hem flare." },
          hipEaseCm: num("Total hip ease, cm.", 0, 30),
          waistEaseCm: num("Total waist ease, cm.", 0, 10),
          seamAllowanceCm: num("Seam allowance, cm.", 0, 5),
          hemAllowanceCm: num("Hem allowance, cm.", 0, 10),
          waistband: { type: "boolean", description: "Include a waistband piece." },
          waistbandWidthCm: num("Finished waistband width, cm.", 1, 10),
        },
      },
      execute: (args) => {
        const { useDefaultFlare, ...rest } = args;
        if (useDefaultFlare) rest.hemFlareCm = null;
        return App.page.setStyle(rest);
      },
    };
  }

  static resetStyleAction() {
    return {
      name: "reset_style",
      description: "Put length, ease, flare, allowances and waistband back to the defaults for the current silhouette, only when the visitor asks to reset. Returns the new state.",
      effect: "write",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.resetStyle(),
    };
  }

  static setFabricAction() {
    return {
      name: "set_fabric",
      description: "Change the fabric width or one-way setting used for the fabric amount, or the colour and print shown on the 3D preview, only when the visitor asks. Returns the new state with the fabric estimate.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          widthCm: num("Fabric width, cm (common: 112, 140, 150).", 70, 300),
          directional: { type: "boolean", description: "true for nap or a one-way print (velvet, corduroy): pieces cannot be turned." },
          colour: { type: "string", enum: FABRIC_COLOURS.map((c) => c.id), description: "Preview colour." },
          print: { type: "string", enum: FABRIC_PRINTS.map((x) => x || "plain"), description: "Preview print: plain, or one of the collective's catalogue prints." },
        },
      },
      execute: (args) => App.page.setFabric(args),
    };
  }

  static setPreviewAction() {
    return {
      name: "set_preview",
      description: "Change how the 3D preview moves, only when the visitor asks. Returns the new state.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          motion: { type: "string", enum: ["still", "sway", "walk"], description: "Movement." },
          autoRotate: { type: "boolean", description: "Turn the body slowly." },
        },
      },
      execute: (args) => App.page.setPreview(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
