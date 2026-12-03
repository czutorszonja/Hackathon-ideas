// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// js/app.js only builds the page view in a real page with the measure form, so importing
// it here reads nothing from the frame and changes nothing.
import { StudioPage } from "../js/app.js";
import { SiteActions } from "../site-actions.js";

/**
 * Shares one read with the studio's partner sites: an outfit estimate from measurements given in the
 * request, run with the studio's own drafting code on a fresh page object, as a fresh
 * visit to the studio would. It reads nothing from any page and shares no write.
 */
class BridgeActions {
  /**
   * The sites that may ask for an estimate: the studio's partner sites (the collective's
   * designers and The Remnant Room), as exact origins with the port, the same list as
   * allowed_peers in agent-manifest.json. The estimate reads nothing from any visitor's page,
   * but the calling visitor's body measurements go into it, so it is not shared with every
   * site ("*") unless the site owner confirms that. scripts/set-origins.mjs sets these
   * origins from deploy/origins.json.
   */
  static PARTNER_SITES = [
    "http://[::1]:8082",
    "http://[::1]:8083",
    "http://localhost:8081",
  ];

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.estimateOutfitAction());
  }

  /**
   * Describe the shared estimate, with the studio's shared input (SiteActions.estimateSchema()).
   * Only the bridge registers it: the studio page stopped registering it to keep each model
   * request inside its size budget, so partners keep it and the page's own assistant reads the
   * page instead.
   *
   * :return: The action definition.
   */
  static estimateOutfitAction() {
    return {
      name: "estimate_outfit",
      description: "Work out a SZUGAR Puzzleware outfit from the measurements in the request (cm): the fit band A-F for each garment group (or made to measure), each piece's finished sizes and join circumference, whether the pieces zip together, and the metres of side 1 and side 2 cloth. Changes nothing. Returns ok false with the studio's reason and field.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.PARTNER_SITES,
      inputSchema: SiteActions.estimateSchema(),
      execute: BridgeActions.estimateOutfit,
    };
  }

  /**
   * Run the page's own estimate on a fresh page object.
   *
   * :param args: The validated measurements, modules and options.
   * :return: The estimate, or ok false with a reason and field.
   */
  static estimateOutfit(args) {
    return new StudioPage().estimateOutfit(args);
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
