// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// js/app.js only builds the page view when the page's measure form is there, so importing
// it here reads nothing from the frame and changes nothing.
import { StudioPage } from "../js/app.js";
import { SiteActions } from "../site-actions.js";

/**
 * Shares one read with every site: a skirt estimate from measurements given in the
 * request, run with the studio's own drafting code on a fresh page object, as a fresh
 * visit to the studio would. It reads nothing from any page and shares no write.
 */
class BridgeActions {
  /**
   * Every site on the web. The site owner confirmed that the estimate returns only what
   * the public studio page works out for anyone from the figures in the request: nothing
   * from one visitor's page, and nothing personal. Writes never use this.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.estimateSkirtAction());
  }

  /**
   * Describe the shared estimate. It has the name and input of the page's own action.
   *
   * :return: The action definition.
   */
  static estimateSkirtAction() {
    return {
      name: "estimate_skirt",
      description: "Work out a made-to-measure skirt's finished sizes and how many metres of fabric to buy at Bias & Block, from the measurements in the request (cm), on the studio's default fit: straight, A-line or flared, a finished length and a fabric width. Changes nothing. Returns finished sizes, pieces, recommendedMetres, layout notes and warnings, or ok false with the studio's reason and field.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: SiteActions.estimateSchema(),
      execute: BridgeActions.estimateSkirt,
    };
  }

  /**
   * Run the page's own estimate on a fresh page object.
   *
   * :param args: The validated measurements and options.
   * :return: The estimate, or ok false with a reason and field.
   */
  static estimateSkirt(args) {
    return new StudioPage().estimateSkirt(args);
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
