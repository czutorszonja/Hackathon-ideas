// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// js/shop.js only builds the page view when the page's piece grid is there, so importing
// it here reads nothing from the frame and changes nothing.
import { DesignerShopPage } from "../js/shop.js";
import { DESIGNER } from "../js/catalogue.js";
import { SiteActions } from "../site-actions.js";
import { BagWindow } from "./bag-window.js";

/**
 * Shares three reads with every site (finding a fit band from girths, and two reads of the
 * public catalogue), and one write, adding a piece to the visitor's bag, with the exact
 * sites listed in bag-window.js.
 *
 * A partner's agent calls them from the partner's page. Each read runs here, in a hidden
 * frame on this site's origin, with the shop's own code on a fresh page object, as a fresh
 * visit to the shop would see it. Nothing here can see the page or one visitor's bag.
 */
class BridgeActions {
  /**
   * Every site on the web. Both reads return only what the public page and catalogue.json
   * show: pieces, faces, joins, stock and prices per band. Writes never use this.
   */
  static EVERY_SITE = ["*"];

  /**
   * The bag facts a fresh page object gives, which mean nothing to a partner.
   */
  static BAG_FIELDS = ["inBag", "canAddToBag"];

  /**
   * Register the shared reads and the write.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.findBandAction());
    actions.register(BridgeActions.searchPiecesAction());
    actions.register(BridgeActions.checkPieceAction());
    actions.register(BagWindow.definition());
  }

  /**
   * Describe the shared band finder. It has the name, input and rule of the page's own
   * action, and reads nothing but the girths it is given.
   *
   * :return: The action definition.
   */
  static findBandAction() {
    return {
      ...SiteActions.findBandAction(),
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      execute: BridgeActions.findBand,
    };
  }

  /**
   * Find the band on a fresh page object. It keeps no record of the girths.
   *
   * :param args: The validated girths.
   * :return: The band and take-in, or ok false with a reason.
   */
  static findBand(args) {
    return new DesignerShopPage().findBand(args);
  }

  /**
   * Describe the shared search. It has the name and input of the page's own action.
   *
   * :return: The action definition.
   */
  static searchPiecesAction() {
    return {
      name: "search_pieces",
      description: `Search ${DESIGNER.name}'s SZUGAR pieces. Every criterion is optional and all must match. Returns ids, kind, options, both faces, the join with its circumference per band and which SZUGAR pieces it fits, stock and price per band, the made-to-measure price and weeks, and the adjuster. Changes nothing.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: SiteActions.searchSchema(),
      execute: BridgeActions.searchPieces,
    };
  }

  /**
   * Describe the shared check. It has the name and input of the page's own action.
   *
   * :return: The action definition.
   */
  static checkPieceAction() {
    return {
      name: "check_piece",
      description: `Check one ${DESIGNER.name} piece in one fit band, or made to measure: whether it is in stock, its price, the join circumference it has in that band and the weeks for made to measure. Changes nothing. Returns ok false with the shop's reason for a question it cannot answer.`,
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: SiteActions.pieceSchema(),
      execute: BridgeActions.checkPiece,
    };
  }

  /**
   * Search with the page's own search on a fresh page object.
   *
   * :param args: The validated criteria.
   * :return: The matching pieces without bag facts, or ok false with a reason.
   */
  static searchPieces(args) {
    const result = new DesignerShopPage().searchPieces(args);
    for (const piece of result.pieces || []) {
      for (const band of piece.bands) {
        BridgeActions.dropBagFields(band);
      }
      BridgeActions.dropBagFields(piece.madeToMeasure);
    }
    return result;
  }

  /**
   * Check a piece with the page's own check on a fresh page object.
   *
   * :param args: The validated piece, size and quantity.
   * :return: The answer without bag facts, or ok false with a reason.
   */
  static checkPiece(args) {
    return BridgeActions.dropBagFields(new DesignerShopPage().checkPiece(args));
  }

  /**
   * Remove the bag facts from one record in place.
   *
   * :param record: A band row, a made-to-measure record or a check answer.
   * :return: The same record.
   */
  static dropBagFields(record) {
    for (const field of BridgeActions.BAG_FIELDS) {
      delete record[field];
    }
    return record;
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
