// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// js/shop.js only builds the page view when the page's fabric grid is there, so importing
// it here reads nothing from the frame and changes nothing.
import { ShopPage } from "../js/shop.js";
import { SiteActions } from "../site-actions.js";
import { BasketWindow } from "./basket-window.js";

/**
 * Shares two reads of the public catalogue with every site, and one write, adding a cut
 * to the visitor's basket, with the exact sites listed in basket-window.js.
 *
 * A partner's agent calls them from the partner's page. Each read runs here, in a hidden
 * frame on this site's origin, with the shop's own code on a fresh page object, as a fresh
 * visit to the shop would see it. Nothing here can see the page or one visitor's basket.
 */
class BridgeActions {
  /**
   * Every site on the web. The shop's owner confirmed that both reads return only what the
   * public page shows: fabrics, prices, colours and stock. Writes never use this.
   */
  static EVERY_SITE = ["*"];

  /**
   * The basket facts a fresh page object gives, which mean nothing to a partner.
   */
  static BASKET_FIELDS = ["inBasketMetres", "canAddToBasket"];

  /**
   * Register the shared reads and the write.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.searchFabricsAction());
    actions.register(BridgeActions.checkStockAction());
    actions.register(BridgeActions.offcutMakesAction());
    actions.register(BasketWindow.definition());
  }

  /**
   * Describe the shared search. It has the name and input of the page's own action.
   *
   * :return: The action definition.
   */
  static searchFabricsAction() {
    return {
      name: "search_fabrics",
      description: "Search The Remnant Room's fabrics. Every criterion is optional and all must match; only matching colours are listed, each with its stock. Returns ids, prices, widths, weights, drape, stretch, directional, care and good-for tags. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: SiteActions.searchSchema(),
      execute: BridgeActions.searchFabrics,
    };
  }

  /**
   * Describe the shared stock check. It has the name and input of the page's own action.
   *
   * :return: The action definition.
   */
  static checkStockAction() {
    return {
      name: "check_stock",
      description: "Check one cut at The Remnant Room: whether that length is in stock, and its price. Changes nothing. Returns ok false with the shop's reason for a length it cannot cut.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: SiteActions.cutSchema(),
      execute: BridgeActions.checkStock,
    };
  }

  /**
   * Describe the shared offcut read: the page's own action, open to every site, as it reads
   * no page and no basket (js/offcuts.js is pure).
   *
   * :return: The action definition.
   */
  static offcutMakesAction() {
    return { ...SiteActions.offcutMakesAction(), availability: "bridge", callerOrigins: BridgeActions.EVERY_SITE };
  }

  /**
   * Search with the page's own search on a fresh page object.
   *
   * :param args: The validated criteria.
   * :return: The matching fabrics without basket facts, or ok false with a reason.
   */
  static searchFabrics(args) {
    const result = new ShopPage().searchFabrics(args);
    for (const fabric of result.fabrics || []) {
      for (const colour of fabric.colours) {
        BridgeActions.dropBasketFields(colour);
      }
    }
    return result;
  }

  /**
   * Check a cut with the page's own check on a fresh page object.
   *
   * :param args: The validated fabric, colour and metres.
   * :return: The answer without basket facts, or ok false with a reason.
   */
  static checkStock(args) {
    return BridgeActions.dropBasketFields(new ShopPage().checkStock(args));
  }

  /**
   * Remove the basket facts from one result in place.
   *
   * :param record: A colour or a stock answer.
   * :return: The same record.
   */
  static dropBasketFields(record) {
    for (const field of BridgeActions.BASKET_FIELDS) {
      delete record[field];
    }
    return record;
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
