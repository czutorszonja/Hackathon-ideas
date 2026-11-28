// The one write this site shares with other agent sites: adding a cut of fabric to the
// visitor's basket. bridge/bridge-actions.js registers it.
//
// A partner's write runs in a window on this site that the visitor sees, not in the
// partner's page. This module shows the cut and its price there, with the shop's
// stylesheet, and asks the visitor to add it or cancel. On "Add to my basket" it gives a
// link that opens the shop page with the line in its basket (#basket=..., which js/shop.js
// reads when the page loads). It takes no personal details, and the calling assistant gets
// back only a reference and the cut that was added.
import { ShopPage, basketHash } from "../js/shop.js";
import { SiteActions } from "../site-actions.js";

/**
 * Shares "add to basket" with the sites listed in CALLERS, with the rules the page's own
 * Add button uses.
 *
 * The window starts a fresh page object, as a fresh visit would, so it cannot see the
 * visitor's basket on another tab. The line reaches a basket on the shop page through the
 * link this window gives.
 */
export class BasketWindow {
  /**
   * The sites allowed to add to the basket, as exact origins with the port. Never "*".
   * The Bias & Block pattern studio's local origin. Add its https origin here once it is
   * hosted.
   */
  static CALLERS = [
    "http://127.0.0.1:8080",
  ];

  /**
   * The shop's name, for the window's header and title.
   */
  static SITE_NAME = "The Remnant Room";

  /**
   * The confirm button's label, which says what it does.
   */
  static CONFIRM_LABEL = "Add to my basket";

  /**
   * The shop page, which reads the basket link when it loads.
   */
  static SHOP_PAGE = new URL("../", import.meta.url).href;

  /**
   * How long the window waits for the visitor before it answers the caller itself, in ms.
   * The runtime gives a shared write 3 minutes from the call, then reports "unknown".
   */
  static WAIT_MS = 170000;

  /**
   * Letters for references: no 0/O or 1/I, so a visitor can read one out.
   */
  static REFERENCE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  /**
   * Layout for this small window, on top of the shop's stylesheet.
   */
  static STYLE = `
.basket-window main { max-width: 560px; margin: 0 auto; padding: 20px 16px 40px; }
.basket-window h1 { font-size: 1.6rem; margin: 4px 0 8px; }
.basket-window .panel { margin-top: 16px; }
.basket-window dl { display: grid; grid-template-columns: fit-content(45%) 1fr; gap: 4px 16px; margin: 0 0 8px; }
.basket-window dt { font-weight: 600; }
.basket-window dd { margin: 0; }
.basket-window .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.basket-window .reference { font-family: var(--serif); font-size: 1.4rem; font-weight: 700; margin: 0 0 8px; }
`;

  /**
   * Describe the shared write. It has the name and input of the page's own add_to_basket,
   * so the network's instructions fit both, but it adds in this site's window.
   *
   * :return: The action definition.
   */
  static definition() {
    return {
      name: "add_to_basket",
      description: "Add one cut of a fabric to the visitor's basket at The Remnant Room. Call it only when the visitor asks, with ids from a search. A window opens on this site, where the visitor checks the cut and its price and can open the shop with it in their basket. It takes no personal details, so never ask for any. It returns once the visitor has added it or cancelled there: ok true with a reference and the cut added, or ok false with the shop's reason. Nothing is ordered or paid.",
      // The visitor can change or remove the line on the shop page. A shared write opens
      // this window either way.
      effect: "write",
      availability: "bridge",
      callerOrigins: BasketWindow.CALLERS,
      // The window below shows the cut and asks the visitor to add it or cancel, so the
      // bridge's generic dialog of the raw arguments is not needed.
      confirmsInWindow: true,
      inputSchema: SiteActions.cutSchema(),
      execute: BasketWindow.start,
    };
  }

  /**
   * Check the cut with the shop's own stock check, then ask the visitor in this window.
   *
   * :param args: The validated fabric, colour and metres.
   * :param context: The bridge's call details, with the calling site's origin.
   * :return: A refusal now, or a promise of the result or the visitor's cancel.
   */
  static start(args, context) {
    const page = new ShopPage();
    const check = page.checkStock(args);
    // A cut the shop would refuse gets no window content, only the shop's reason.
    if (!check.ok || !check.available) {
      return {
        ok: false,
        reason: check.reason,
      };
    }
    const state = {
      page: page,
      request: {
        fabricId: args.fabricId,
        colourId: args.colourId,
        metres: check.metres,
      },
      check: check,
      caller: BasketWindow.hostOf(context?.callerOrigin),
      done: false,
      result: null,
    };
    return new Promise(BasketWindow.show.bind(null, state));
  }

  /**
   * Show the cut with its price and the two buttons, and wait for the visitor.
   *
   * :param state: The page object, the request, the check, the caller and progress.
   * :param resolve: Resolves the action with its result.
   */
  static show(state, resolve) {
    state.resolve = resolve;
    // Answer the caller before the runtime's own limit, so it never gets "unknown".
    state.timer = setTimeout(BasketWindow.timeUp.bind(null, state), BasketWindow.WAIT_MS);
    state.timer.unref?.();
    document.title = `Add to your basket — ${BasketWindow.SITE_NAME}`;
    BasketWindow.addStyles();
    document.body.classList?.add("basket-window");
    const box = BasketWindow.element("main", "");
    state.box = box;
    const confirmButton = BasketWindow.element("button", BasketWindow.CONFIRM_LABEL, "btn btn-primary");
    confirmButton.type = "button";
    const cancelButton = BasketWindow.element("button", "Cancel", "btn btn-quiet");
    cancelButton.type = "button";
    state.error = BasketWindow.element("p", "", "form-error");
    state.error.setAttribute("role", "alert");
    state.error.hidden = true;
    const actions = BasketWindow.element("div", "", "actions");
    actions.append(confirmButton, cancelButton);
    box.append(BasketWindow.intro(state), BasketWindow.summary(state), state.error, actions);
    confirmButton.addEventListener("click", BasketWindow.confirm.bind(null, state));
    cancelButton.addEventListener("click", BasketWindow.cancel.bind(null, state));
    document.body.append(BasketWindow.header(), box);
    confirmButton.focus();
  }

  /**
   * Add the shop's stylesheet and this window's layout to the page head.
   */
  static addStyles() {
    // Resolved from this module, so the bridge page's own location does not matter.
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = new URL("../styles.css", import.meta.url).href;
    const icon = document.createElement("link");
    icon.rel = "icon";
    icon.href = new URL("../favicon.svg", import.meta.url).href;
    document.head.append(sheet, icon, BasketWindow.element("style", BasketWindow.STYLE));
  }

  /**
   * Make the shop's header, with its name, so the visitor sees whose window this is.
   *
   * :return: The header element.
   */
  static header() {
    const header = BasketWindow.element("header", "", "masthead");
    const inner = BasketWindow.element("div", "", "wrap masthead-inner");
    inner.append(BasketWindow.element("span", BasketWindow.SITE_NAME, "brand brand-name"));
    header.append(inner);
    return header;
  }

  /**
   * Say which site asked for this, and that it is a demo shop.
   *
   * :param state: The window's state, with the caller's host.
   * :return: The intro section.
   */
  static intro(state) {
    const intro = BasketWindow.element("section", "");
    intro.append(
      BasketWindow.element("h1", "Add this fabric to your basket?"),
      BasketWindow.element("p", `The assistant on ${state.caller} asked us to add this cut to your basket. Nothing is ordered or paid here. You can change or remove it in your basket on the shop page.`),
      BasketWindow.element("p", "The Remnant Room is a made-up demo shop: no payment is taken and nothing is posted.", "demo-tag"),
    );
    return intro;
  }

  /**
   * Show the fabric, the colour, the length and the price for the cut, from the shop's
   * own stock check.
   *
   * :param state: The window's state, with the check.
   * :return: The summary section.
   */
  static summary(state) {
    const check = state.check;
    const card = BasketWindow.element("section", "", "panel");
    card.setAttribute("aria-label", "The cut you are adding");
    const list = document.createElement("dl");
    for (const [label, value] of BasketWindow.summaryRows(check)) {
      list.append(BasketWindow.element("dt", label), BasketWindow.element("dd", value));
    }
    card.append(list, BasketWindow.element("p", "Cut to order in one continuous length. Cut fabric can't be returned for change of mind.", "fine"));
    return card;
  }

  /**
   * The rows of the summary, as label and text.
   *
   * :param check: The shop's stock check for the cut.
   * :return: The rows.
   */
  static summaryRows(check) {
    return [
      ["Fabric", check.fabricName],
      ["Colour", check.colourName],
      ["Length", `${check.metres} m`],
      ["Price per metre", check.pricePerMetre],
      ["Price for this cut", check.price],
    ];
  }

  /**
   * Add the cut with the shop's own method, then show the reference and the link to the
   * shop page with the line in its basket.
   *
   * :param state: The window's state.
   */
  static confirm(state) {
    if (state.done || state.result) {
      return;
    }
    const added = state.page.addToBasket(state.request);
    if (!added.ok) {
      state.error.textContent = added.reason;
      state.error.hidden = false;
      return;
    }
    state.result = {
      ok: true,
      reference: BasketWindow.reference(),
      added: {
        fabricId: added.line.fabricId,
        colourId: added.line.colourId,
        metres: state.request.metres,
        price: state.check.price,
      },
    };
    state.box.replaceChildren(BasketWindow.addedPanel(state));
    state.continueLink.focus();
  }

  /**
   * Show what was added, its reference, the link to the shop and a way back to the chat.
   * Either one answers the caller, which then closes this window.
   *
   * :param state: The window's state, with the result.
   * :return: The panel.
   */
  static addedPanel(state) {
    const panel = BasketWindow.element("section", "", "panel");
    const link = BasketWindow.element("a", "Continue to the shop with this in my basket", "btn btn-primary");
    link.href = BasketWindow.shopLink([state.request]);
    link.target = "_blank";
    link.rel = "noopener";
    link.addEventListener("click", BasketWindow.finishSoon.bind(null, state));
    state.continueLink = link;
    const back = BasketWindow.element("button", "Back to the chat", "btn btn-quiet");
    back.type = "button";
    back.addEventListener("click", BasketWindow.finish.bind(null, state));
    const actions = BasketWindow.element("div", "", "actions");
    actions.append(link, back);
    panel.append(
      BasketWindow.element("h2", "Added to your basket"),
      BasketWindow.element("p", `${state.request.metres} m of ${state.check.fabricName} in ${state.check.colourName}, ${state.check.price}.`),
      BasketWindow.element("p", "Your reference"),
      BasketWindow.element("p", state.result.reference, "reference"),
      BasketWindow.element("p", "Open the shop to see it in your basket and check out there. This window then closes, and the chat gets the reference and the cut."),
      actions,
    );
    return panel;
  }

  /**
   * Build the link to the shop page that carries basket lines.
   *
   * :param lines: The lines, each with fabricId, colourId and metres.
   * :return: The link.
   */
  static shopLink(lines) {
    return `${BasketWindow.SHOP_PAGE}${basketHash(lines)}`;
  }

  /**
   * Answer the caller just after the link's click, so the browser opens the shop page
   * before the caller closes this window.
   *
   * :param state: The window's state.
   */
  static finishSoon(state) {
    setTimeout(BasketWindow.finish.bind(null, state), 300);
  }

  /**
   * Give the caller the result once. The caller then closes this window.
   *
   * :param state: The window's state, with the result.
   */
  static finish(state) {
    if (state.done) {
      return;
    }
    state.done = true;
    clearTimeout(state.timer);
    state.resolve(state.result);
  }

  /**
   * End the action without adding anything, after the visitor clicks Cancel.
   *
   * :param state: The window's state.
   */
  static cancel(state) {
    if (state.done || state.result) {
      return;
    }
    state.done = true;
    clearTimeout(state.timer);
    const notice = BasketWindow.element("section", "", "panel");
    notice.append(
      BasketWindow.element("h2", "Cancelled"),
      BasketWindow.element("p", `Nothing was added. This window closes now, and the chat on ${state.caller} carries on.`),
    );
    state.box.replaceChildren(notice);
    state.resolve({
      ok: false,
      reason: "The visitor cancelled in the shop's window. Nothing was added.",
    });
  }

  /**
   * Answer the caller when the visitor leaves the window open too long: with the result
   * if they added the cut, else with a refusal.
   *
   * :param state: The window's state.
   */
  static timeUp(state) {
    if (state.done) {
      return;
    }
    state.done = true;
    state.resolve(state.result || {
      ok: false,
      reason: "The visitor did not answer in the shop's window in time. Nothing was added.",
    });
  }

  /**
   * Make a reference the visitor can read out, such as "RRB-7KQ2MX".
   *
   * :return: The reference.
   */
  static reference() {
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    let text = "RRB-";
    for (const byte of bytes) {
      text += BasketWindow.REFERENCE_LETTERS[byte % BasketWindow.REFERENCE_LETTERS.length];
    }
    return text;
  }

  /**
   * Give the host of the calling site, for the window's text.
   *
   * :param origin: The caller's origin from the bridge, if any.
   * :return: The host, or "another site" when the origin is missing or not a URL.
   */
  static hostOf(origin) {
    try {
      return new URL(origin).host;
    } catch {
      return "another site";
    }
  }

  /**
   * Make an element with text and an optional class.
   *
   * :param tag: The tag name.
   * :param text: The text.
   * :param className: The class, or "" for none.
   * :return: The element.
   */
  static element(tag, text, className = "") {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) {
      element.className = className;
    }
    return element;
  }
}

