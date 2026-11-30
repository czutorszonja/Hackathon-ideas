// Registers this SZUGAR designer shop's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, the page object js/shop.js exports, so the
// assistant and the page's own buttons and forms share one set of rules. This module
// imports js/shop.js by the same URL index.html loads it from, so both use the same page
// state. Operations return {ok: false, reason, field} when they refuse, and change nothing.
import { App, BAND_IDS, GIRTH_LIMITS_CM, MAX_QUANTITY } from "./js/shop.js";
import { PIECES, SHOP } from "./js/catalogue.js";

/**
 * Describes the shop's operations as actions the agents can call.
 *
 * The runtime validates arguments against inputSchema before execute runs, and asks the
 * visitor to confirm the "irreversible" demo order first (site.js shows that dialog).
 */
export class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.findBandAction());
    actions.register(SiteActions.searchPiecesAction());
    actions.register(SiteActions.checkPieceAction());
    actions.register(SiteActions.addToBagAction());
    actions.register(SiteActions.placeDemoOrderAction());
  }

  /**
   * List every piece id, so the model cannot invent one.
   *
   * :return: The ids, in catalogue order.
   */
  static pieceIds() {
    return PIECES.map((piece) => piece.id);
  }

  /**
   * The input of search_pieces. The bridge shares the same read with the same input.
   *
   * :return: The input schema.
   */
  static searchSchema() {
    const options = App.page.options();
    return {
      type: "object",
      additionalProperties: false,
      properties: {
        kind: { type: "string", enum: options.kinds, description: "One SZUGAR module kind. Leave out to search all." },
        band: { type: "string", enum: options.bands, description: "A SZUGAR fit band: keeps pieces in stock in it and lists only its stock and price." },
        join: { type: "string", enum: options.joins, description: "Keeps pieces that provide or attach at this join." },
        shape: { type: "string", enum: options.shapes, description: "Shape of a skirt length, trouser legs or sleeves." },
        length: { type: "string", enum: options.lengths, description: "Length of a skirt length, trouser legs or sleeves." },
        neckline: { type: "string", enum: options.necklines, description: "Neckline of a bodice." },
        maxPriceGBP: { type: "number", minimum: 0, maximum: 10000, description: "Highest band price in GBP." },
        print: { type: "string", enum: options.prints, description: SiteActions.printDescription(options) },
      },
    };
  }

  /**
   * Say what the print values mean on this site, so the model names fabrics rightly.
   *
   * :param options: The page's searchable values.
   * :return: The description of the print criterion.
   */
  static printDescription(options) {
    const labels = options.prints.map((print) => `${print} = ${options.printLabels[print]}`).join("; ");
    const note = SHOP.printNote ? ` ${SHOP.printNote}` : "";
    return `The pattern of side 1, the printed or textured face (side 2 is always plain): ${labels}.${note} Call a fabric by its face name from the results.`;
  }

  /**
   * The input of find_band: body girths in cm. The page asks for at least one.
   *
   * :return: The input schema.
   */
  static bandSchema() {
    const [low, high] = GIRTH_LIMITS_CM;
    const girth = (where) => ({ type: "number", minimum: low, maximum: high, description: `${where} girth in cm, as the visitor gave it.` });
    return {
      type: "object",
      additionalProperties: false,
      properties: {
        bust: girth("Bust"),
        waist: girth("Waist"),
        hip: girth("Hip"),
      },
    };
  }

  /**
   * Describe the read that matches body girths to a SZUGAR fit band.
   *
   * :return: The action definition.
   */
  static findBandAction() {
    return {
      name: "find_band",
      description: "Find the SZUGAR fit band for bust, waist and hip girths in cm that the visitor gives, with the SZUGAR Fit Standard's own rule: the smallest band whose top covers every girth. Says how much the adjusters take in. Advises made to measure when it fits better than any band, and says what made to measure can't make. Use it whenever the visitor gives measurements instead of a band; never work a band out yourself. It measures nothing. Changes nothing.",
      effect: "read",
      inputSchema: SiteActions.bandSchema(),
      execute: SiteActions.findBand,
    };
  }

  /**
   * Find the band with the page's own method, which wraps the standard's bandFor.
   *
   * :param args: The validated girths.
   * :return: The band and take-in, or ok false with a reason.
   */
  static findBand(args) {
    return App.page.findBand(args);
  }

  /**
   * The input of check_piece and add_to_bag: one piece in one size.
   *
   * :return: The input schema.
   */
  static pieceSchema() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["pieceId"],
      properties: {
        pieceId: { type: "string", enum: SiteActions.pieceIds(), description: "Piece id from a search." },
        band: { type: "string", enum: [...BAND_IDS], description: "The visitor's SZUGAR fit band. Give this or madeToMeasure." },
        madeToMeasure: { type: "boolean", description: "true for made to measure instead of a band." },
        quantity: { type: "integer", minimum: 1, maximum: MAX_QUANTITY, description: "How many. Default 1." },
      },
    };
  }

  /**
   * Describe the read action that returns the page's data and current state.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_designer_state",
      description: "Read today's date, the bag with its version, the latest demo order in this tab, the shop's rules (postage, collection, made to measure, returns, care, contact) and the SZUGAR Fit Standard: bands with UK sizes and cm ranges, joins with their circumference in each band, and adjusters. Call it before answering about these, and again in each turn that needs it: the visitor can also use the page. For pieces, use website_search_pieces.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state, without the full catalogue, which
   * search_pieces returns. The bag lines already name their pieces.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    const state = App.page.getState();
    delete state.catalogue;
    return state;
  }

  /**
   * Describe the read that searches the catalogue.
   *
   * :return: The action definition.
   */
  static searchPiecesAction() {
    return {
      name: "search_pieces",
      description: "Search this designer's SZUGAR pieces. Every criterion is optional and all must match. Returns ids, kind, options, both faces, the join with its circumference per band and which SZUGAR pieces it fits, stock and price per band, the made-to-measure price and weeks, and the adjuster. Changes nothing.",
      effect: "read",
      inputSchema: SiteActions.searchSchema(),
      execute: SiteActions.searchPieces,
    };
  }

  /**
   * Search through the page's own search, which the filter bar uses too.
   *
   * :param args: The validated criteria.
   * :return: The matching pieces, or ok false with a reason.
   */
  static searchPieces(args) {
    return App.page.searchPieces(args);
  }

  /**
   * Describe the read that checks one piece in one size.
   *
   * :return: The action definition.
   */
  static checkPieceAction() {
    return {
      name: "check_piece",
      description: "Check one piece in one fit band, or made to measure: whether it is in stock, whether it can still be added given the bag, its price, the join circumference it has in that band and the weeks for made to measure. Changes nothing. Returns ok false with the shop's reason for a question it cannot answer.",
      effect: "read",
      inputSchema: SiteActions.pieceSchema(),
      execute: SiteActions.checkPiece,
    };
  }

  /**
   * Check a piece with the same rules addToBag uses.
   *
   * :param args: The validated piece, size and quantity.
   * :return: The answer, or ok false with a reason.
   */
  static checkPiece(args) {
    return App.page.checkPiece(args);
  }

  /**
   * Describe the write that adds one piece to the visible bag.
   *
   * :return: The action definition.
   */
  static addToBagAction() {
    return {
      name: "add_to_bag",
      description: "Call it only when the visitor asks. Adds one piece in one band, or made to measure, to the visible bag, or more to a line already there. Returns the bag with its new version, or ok false with the shop's reason. Does not order.",
      effect: "write",
      inputSchema: SiteActions.pieceSchema(),
      execute: SiteActions.addToBag,
    };
  }

  /**
   * Add a piece through the same method the cards' Add button calls.
   *
   * :param args: The validated piece, size and quantity.
   * :return: The updated bag, or ok false with a reason.
   */
  static addToBag(args) {
    return App.page.addToBag(args);
  }

  /**
   * Describe the irreversible demo order that the visitor must confirm.
   *
   * :return: The action definition.
   */
  static placeDemoOrderAction() {
    return {
      name: "place_demo_order",
      description: "Place the demo order for the whole bag. First ask for the visitor's name, email, and post or collect, and the address for post. In the turn you call it, first call website_get_designer_state and wait for its result: this needs its current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The shop refuses a stale expectedVersion. Returns the order with its number. No payment is taken and nothing is made or posted.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "email", "fulfilment", "expectedVersion"],
        properties: {
          name: { type: "string", maxLength: 100, description: "The name the visitor gave." },
          email: { type: "string", maxLength: 200, description: "The email the visitor gave." },
          fulfilment: { type: "string", enum: ["post", "collect"], description: "post, or collect in person." },
          address: { type: "string", maxLength: 500, description: "UK postal address with postcode. Only for post." },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The latest bag version in this turn: from website_get_designer_state, or from a bag change made after that read.",
          },
        },
      },
      execute: SiteActions.placeDemoOrder,
    };
  }

  /**
   * Place the order through the same method the checkout's button calls.
   *
   * :param args: The validated, visitor-confirmed details.
   * :return: The order receipt, or ok false with the shop's reason.
   */
  static placeDemoOrder(args) {
    return App.page.placeDemoOrder(args);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
