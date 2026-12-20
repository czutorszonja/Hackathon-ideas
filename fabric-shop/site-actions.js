// Registers The Remnant Room's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, the page object js/shop.js exports, so the
// assistant and the page's own buttons and forms share one set of rules. This module
// imports js/shop.js by the same URL index.html loads it from, so both use the same page
// state. Operations return {ok: false, reason, field} when they refuse, and change nothing.
import { App } from "./js/shop.js";
import { FABRICS } from "./js/catalog.js";
import { offcutSchema, suggestOffcutMakes } from "./js/offcuts.js";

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
    actions.register(SiteActions.searchFabricsAction());
    actions.register(SiteActions.checkStockAction());
    actions.register(SiteActions.addToBasketAction());
    actions.register(SiteActions.setBasketMetresAction());
    actions.register(SiteActions.placeDemoOrderAction());
    actions.register(SiteActions.offcutMakesAction());
  }

  /**
   * Describe the read that turns offcut sizes into small makes (js/offcuts.js).
   *
   * :return: The action definition.
   */
  static offcutMakesAction() {
    return {
      name: "suggest_offcut_makes",
      description: "Suggest small makes (bag, belt, scarf, pocket square, headband, purse, bow, scrunchie) that fit the offcuts left from a cutting layout, each with its cut list, notions and how to sew it, plus the shop's charity trims for scraps. Changes nothing.",
      effect: "read",
      inputSchema: offcutSchema(),
      execute: (args) => suggestOffcutMakes(args),
    };
  }

  /**
   * List every fabric id, so the model cannot invent one.
   *
   * :return: The ids, in catalogue order.
   */
  static fabricIds() {
    return FABRICS.map((fabric) => fabric.id);
  }

  /**
   * The input of search_fabrics. The bridge shares the same read with the same input.
   *
   * :return: The input schema.
   */
  static searchSchema() {
    const options = App.page.options();
    return {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: "string", maxLength: 200, description: "Words to match, such as crepe, crew top or velvet." },
        fibre: { type: "string", enum: options.fibres, description: "One fibre. Leave out to search all." },
        colour: { type: "string", maxLength: 40, description: "A colour id, name or family, such as navy or green." },
        minWidthCm: { type: "number", minimum: 0, maximum: 400, description: "Narrowest width in cm." },
        goodFor: { type: "string", enum: options.goodFor, description: "One garment tag." },
        maxPricePerMetre: { type: "number", minimum: 0, maximum: 1000, description: "Highest price per metre in GBP." },
        stretch: { type: "boolean", description: "Only stretch (true) or only non-stretch (false)." },
        directional: { type: "boolean", description: "Only napped or one-way (true), or only not (false)." },
        minMetres: { type: "number", minimum: 0, maximum: 1000, description: "Keep only colours with at least this much in stock." },
      },
    };
  }

  /**
   * The input of check_stock and add_to_basket: one cut of one colour.
   *
   * :return: The input schema.
   */
  static cutSchema() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["fabricId", "colourId", "metres"],
      properties: {
        fabricId: { type: "string", enum: SiteActions.fabricIds(), description: "Fabric id from a search." },
        colourId: { type: "string", maxLength: 40, description: "That fabric's colour id from a search." },
        metres: { type: "number", minimum: 0, maximum: 1000, description: "Length the visitor wants, such as 2.2." },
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
      name: "get_shop_state",
      description: "Read today's date and opening hours, the bag with its version, the latest demo order in this tab, and the shop's rules: cutting, postage, collection, returns, address and contact. Call it before answering about these, and again in each turn that needs it: the visitor can also use the page. For fabrics, use website_search_fabrics.",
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
   * search_fabrics returns. The basket lines already name their fabrics.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    const state = App.page.getState();
    delete state.catalogue;
    delete state.visibleFabricIds;
    delete state.filters;
    delete state.filterOptions;
    return state;
  }

  /**
   * Describe the read that searches the catalogue.
   *
   * :return: The action definition.
   */
  static searchFabricsAction() {
    return {
      name: "search_fabrics",
      description: "Search the fabrics. Every criterion is optional and all must match; only matching colours are listed, each with its stock. Returns ids, prices, widths, weights, drape, stretch, directional, care and good-for tags. Changes nothing.",
      effect: "read",
      inputSchema: SiteActions.searchSchema(),
      execute: SiteActions.searchFabrics,
    };
  }

  /**
   * Search through the page's own search, which the filter bar uses too.
   *
   * :param args: The validated criteria.
   * :return: The matching fabrics, or ok false with a reason.
   */
  static searchFabrics(args) {
    return App.page.searchFabrics(args);
  }

  /**
   * Describe the read that checks one cut's stock and price.
   *
   * :return: The action definition.
   */
  static checkStockAction() {
    return {
      name: "check_stock",
      description: "Check one cut: whether that length is in stock, whether it can still be added given the bag, and its price. Changes nothing. Returns ok false with the shop's reason for a length it cannot cut.",
      effect: "read",
      inputSchema: SiteActions.cutSchema(),
      execute: SiteActions.checkStock,
    };
  }

  /**
   * Check a cut with the same rules addToBasket uses.
   *
   * :param args: The validated fabric, colour and metres.
   * :return: The answer, or ok false with a reason.
   */
  static checkStock(args) {
    return App.page.checkStock(args);
  }

  /**
   * Describe the write that adds one cut to the visible basket.
   *
   * :return: The action definition.
   */
  static addToBasketAction() {
    return {
      name: "add_to_basket",
      description: "Call it only when the visitor asks. Adds one cut to the visible bag, or more to a line already there. Returns the bag with its new version, or ok false with the shop's reason. Does not order.",
      effect: "write",
      inputSchema: SiteActions.cutSchema(),
      execute: SiteActions.addToBasket,
    };
  }

  /**
   * Add a cut through the same method the cards' Add button calls.
   *
   * :param args: The validated fabric, colour and metres.
   * :return: The updated basket, or ok false with a reason.
   */
  static addToBasket(args) {
    return App.page.addToBasket(args);
  }

  /**
   * Describe the write that sets or removes basket lines.
   *
   * :return: The action definition.
   */
  static setBasketMetresAction() {
    return {
      name: "set_basket_metres",
      description: "Call it only when the visitor asks to change or remove bag lines. Sets each listed line to an exact length; 0 removes it, and lines not listed stay. Checks every line before changing any. Returns the bag with its new version, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["lines"],
        properties: {
          lines: {
            type: "array",
            minItems: 1,
            maxItems: 30,
            description: "One entry per line to set.",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["fabricId", "colourId", "metres"],
              properties: {
                fabricId: { type: "string", enum: SiteActions.fabricIds(), description: "Fabric id." },
                colourId: { type: "string", maxLength: 40, description: "Colour id." },
                metres: { type: "number", minimum: 0, maximum: 1000, description: "New length; 0 removes the line." },
              },
            },
          },
        },
      },
      execute: SiteActions.setBasketMetres,
    };
  }

  /**
   * Set lengths through the same method the basket's own inputs call.
   *
   * :param args: The validated lines.
   * :return: The updated basket, or ok false with a reason.
   */
  static setBasketMetres(args) {
    return App.page.setBasketMetres(args.lines);
  }

  /**
   * Describe the irreversible demo order that the visitor must confirm.
   *
   * :return: The action definition.
   */
  static placeDemoOrderAction() {
    return {
      name: "place_demo_order",
      description: "Place the demo order for the whole bag. First ask for the visitor's name, email, and collection or post, and the address for post. In the turn you call it, first call website_get_shop_state and wait for its result: this needs its current version, and results from earlier turns are not kept. The browser asks the visitor to confirm. The shop refuses a stale expectedVersion. Returns the order with its number. No payment is taken and nothing is posted.",
      effect: "irreversible",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["name", "email", "fulfilment", "expectedVersion"],
        properties: {
          name: { type: "string", maxLength: 120, description: "The name the visitor gave." },
          email: { type: "string", maxLength: 240, description: "The email the visitor gave." },
          fulfilment: { type: "string", enum: ["pickup", "post"], description: "pickup to collect from the shop, or post." },
          address: { type: "string", maxLength: 600, description: "Postal address with postcode. Only for post." },
          expectedVersion: {
            type: "integer",
            minimum: 0,
            description: "The latest bag version in this turn: from website_get_shop_state, or from a bag change made after that read.",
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
