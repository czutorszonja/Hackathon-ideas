// The one write this site shares with other agent sites: adding a cut of fabric to the
// visitor's basket. bridge/bridge-actions.js registers it.
//
// A partner's write runs in a window on this site that the visitor sees, not in the
// partner's page. This module shows the cut and its price there, with the shop's
// stylesheet, and asks the visitor to add it or cancel. On "Add to my basket" it adds the
// cut to the visitor's basket saved in this browser on the shop's origin (BasketStore in
// js/shop.js), the same basket the shop page shows. When the browser keeps no site data it
// says so and gives a link that opens the shop with the line in its basket instead
// (#basket=..., which js/shop.js reads when the page loads). It takes no personal details,
// and the calling assistant gets back whether the cut is in a basket, a reference and the cut.
import { ShopPage, BasketStore, basketHash, fabricPhoto } from "../js/shop.js";
import { SiteActions } from "../site-actions.js";

/**
 * Shares "add to basket" with the sites listed in CALLERS, with the rules the page's own
 * Add button uses.
 *
 * The window's page object reads the visitor's saved basket, so the shop's stock check
 * counts what is already in it, and the cut is saved to that basket.
 */
export class BasketWindow {
  /**
   * The sites allowed to add to the basket, as exact origins with the port. Never "*".
   * The SZUGAR Studio's origin, set by scripts/set-origins.mjs from
   * deploy/origins.json.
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
  static CONFIRM_LABEL = "Add to my bag";

  /**
   * The confirm button's label when the browser keeps no basket: it makes a link instead.
   */
  static LINK_LABEL = "Get a link that adds it";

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
   * How long the window stays after a cut was saved, in ms. The chat waits for this window,
   * so a visitor who leaves it open must not leave the chat hanging.
   */
  static READ_MS = 8000;

  /**
   * Letters for references: no 0/O or 1/I, so a visitor can read one out.
   */
  static REFERENCE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  /**
   * Layout for this small window, on top of the shop's stylesheets: a darker paper with the cut on a white
   * card under a photograph of the fabric, so the details stand out (as in the chat and the Studio's booking).
   */
  static STYLE = `
:root, body.basket-window { background: #ecdabd; }
.basket-window .masthead { border-top: 6px solid var(--wine); }
.basket-window main { max-width: 600px; margin: 0 auto; padding: 16px 16px 20px; }
.basket-window :is(h1, h2) { font: 400 clamp(1.7rem, 5vw, 2.15rem)/1.1 pattern, Georgia, serif; letter-spacing: -0.02em; color: #682232; margin: 4px 0 8px; }
.basket-window main p { color: #4a3527; }
.basket-window .panel { margin-top: 14px; padding: 0 20px 16px; border: 0; border-radius: 0; background: #fffefa; box-shadow: 0 1px 4px #4f281e40; }
.basket-window .panel > h2 { padding-top: 18px; }
.basket-window .cut-photo { display: block; height: 60px; margin: 0 -20px 4px; background: center / cover; }
.basket-window dl { display: grid; grid-template-columns: max-content 1fr; gap: 0; margin: 0 0 8px; }
.basket-window :is(dt, dd) { margin: 0; padding: 7px 0; border-top: 1px solid #e6d6bf; }
.basket-window dl > :is(dt:first-child, dt:first-child + dd) { border-top: 0; }
.basket-window dt { padding-right: 22px; font-weight: 600; color: #7a2a34; }
.basket-window dd:last-child { font-size: 1.25rem; font-weight: 700; line-height: 1.2; }
.basket-window .panel .fine { margin: 0; }
@media (min-width: 520px) {
  .basket-window .panel:has(.cut-photo) { display: grid; grid-template-columns: 1fr 190px; column-gap: 20px; padding-right: 0; }
  .basket-window .cut-photo { grid-column: 2; grid-row: 1 / span 2; height: auto; margin: 0 0 -16px; }
}
.basket-window .actions .btn { border-radius: 0; }
.basket-window .actions .btn-quiet { background: #fffefa; border: 1px solid #281e19; color: #281e19; }
.basket-window .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.basket-window .reference { font-size: 1.4rem; font-weight: 600; font-variant-numeric: tabular-nums; margin: 0 0 8px; }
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
      description: "Add one cut of a fabric to the visitor's bag at The Remnant Room. Call it only when the visitor asks, with ids from a search, and only after check_stock for the same fabric, colour and metres says it is available (a cut the shop refuses would open a window only to close it again). A window opens on this site, where the visitor checks the cut and its price and confirms. It takes no personal details, so never ask for any. It returns once the visitor has confirmed or cancelled there. ok false: nothing was added; tell them the reason. ok true with addedToBasket true: the cut is saved in their bag at The Remnant Room in this browser; give them shopUrl to check out there. ok true with addedToBasket false: the browser keeps no bag, so it is NOT in a bag yet; say so and give them shopUrl, which opens the shop with the cut in its bag. Repeat the facts in result.message, never more. Nothing is ordered or paid.",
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
    // The visitor's saved basket, or none when the browser keeps no site data.
    const store = BasketStore.browser();
    const page = new ShopPage({ store });
    const check = page.checkStock(args);
    // A cut the shop would refuse gets no window content, only the shop's reason.
    if (!check.ok || !check.available || !check.canAddToBasket) {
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
      canSave: store !== null,
      caller: BasketWindow.hostOf(context?.callerOrigin),
      done: false,
      result: null,
      linkOpened: false,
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
    // Closing the window with its own close button still answers the caller: with the
    // result once the visitor has added the cut, so the chat knows it is in, else as a cancel.
    globalThis.addEventListener?.("pagehide", BasketWindow.closed.bind(null, state), { once: true });
    document.title = `Add to your bag: ${BasketWindow.SITE_NAME}`;
    BasketWindow.addStyles();
    document.body.classList?.add("basket-window");
    const box = BasketWindow.element("main", "");
    state.box = box;
    const confirmButton = BasketWindow.element("button", state.canSave ? BasketWindow.CONFIRM_LABEL : BasketWindow.LINK_LABEL, "btn btn-primary");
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
    // Focus the question, not the button: confirming is a deliberate act, never one stray Enter.
    const heading = typeof box.querySelector === "function" ? box.querySelector("h1") : null;
    if (heading) { heading.tabIndex = -1; heading.focus(); } else confirmButton.focus();
  }

  /**
   * Add the shop's stylesheet and this window's layout to the page head.
   */
  static addStyles() {
    // The bridge page has no viewport tag, so a phone would show it at desktop width,
    // too small to read. Add one before the styles.
    if (![...document.head.querySelectorAll("meta")].some((meta) => meta.name === "viewport")) {
      const viewport = document.createElement("meta");
      viewport.name = "viewport";
      viewport.content = "width=device-width, initial-scale=1";
      document.head.append(viewport);
    }
    // Resolved from this module, so the bridge page's own location does not matter.
    // The shared base (tokens and DM Sans) first, as on the shop page, then the shop's styles.
    const base = document.createElement("link");
    base.rel = "stylesheet";
    base.href = new URL("../css/base.css", import.meta.url).href;
    const sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = new URL("../styles.css", import.meta.url).href;
    const icon = document.createElement("link");
    icon.rel = "icon";
    icon.href = new URL("../favicon.svg", import.meta.url).href;
    // the look the shop page has on top of both
    const look = document.createElement("link");
    look.rel = "stylesheet";
    look.href = new URL("../css/look.css", import.meta.url).href;
    document.head.append(base, sheet, look, icon, BasketWindow.element("style", BasketWindow.STYLE));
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
      BasketWindow.element("h1", "Add this fabric to your bag?"),
      BasketWindow.element("p", state.canSave
        ? `The assistant on ${state.caller} asked us to add this cut to your bag. If you add it, it is kept in your bag on The Remnant Room shop in this browser, where you can change or remove it. Nothing is ordered or paid here.`
        : `The assistant on ${state.caller} asked us to add this cut to your bag. This browser is not keeping site data for us, so we cannot hold a bag here: you will get a link that opens the shop with this cut in its bag. Nothing is ordered or paid here.`),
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
    const photo = fabricPhoto(state.request.fabricId, state.request.colourId);
    if (photo) {
      const cloth = BasketWindow.element("span", "", "cut-photo");
      cloth.setAttribute("aria-hidden", "true");
      cloth.setAttribute("style", `background-image: url("${new URL(`../${photo}`, import.meta.url).href}")`);
      card.append(cloth);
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
   * Add the cut with the shop's own method to the saved basket, then show the reference
   * and the link to the shop.
   *
   * :param state: The window's state.
   */
  static confirm(state) {
    if (state.done || state.result) {
      return;
    }
    // Another tab may have changed the saved basket while this window was open.
    state.page.reloadBasket();
    const added = state.page.addToBasket(state.request);
    if (!added.ok) {
      state.error.textContent = added.reason;
      state.error.hidden = false;
      return;
    }
    // True only when the browser really kept the basket with this cut in it.
    state.saved = state.page.basketSaved;
    state.reference = BasketWindow.reference();
    state.result = BasketWindow.result(state, added.basket);
    state.box.replaceChildren(BasketWindow.addedPanel(state));
    state.continueLink.focus();
    // Back to the chat without a button: going to another window answers it at once, and a
    // saved cut answers it by itself after a few seconds.
    globalThis.addEventListener?.("blur", BasketWindow.finish.bind(null, state), { once: true });
    if (state.saved) {
      state.reading = setTimeout(BasketWindow.finish.bind(null, state), BasketWindow.READ_MS);
      state.reading.unref?.();
    }
  }

  /**
   * The caller's result, which says plainly whether the cut is in a basket.
   *
   * :param state: The window's state, after the visitor confirmed.
   * :param basket: The basket after the add.
   * :return: The result.
   */
  static result(state, basket) {
    const added = {
      fabricId: state.request.fabricId,
      colourId: state.request.colourId,
      fabricName: state.check.fabricName,
      colourName: state.check.colourName,
      metres: state.request.metres,
      price: state.check.price,
    };
    const what = `${added.metres} m of ${added.fabricName} in ${added.colourName} (${added.price})`;
    if (state.saved) {
      return {
        ok: true,
        addedToBasket: true,
        reference: state.reference,
        added,
        basket: { lineCount: basket.lineCount, subtotal: basket.subtotal },
        shopUrl: BasketWindow.shopLink([state.request]),
        message: `${what} is in the visitor's bag at ${BasketWindow.SITE_NAME}, saved in this browser. Bag: ${basket.lineCount} line${basket.lineCount === 1 ? "" : "s"}, ${basket.subtotal}. They can review it and check out at the shop page (shopUrl). Nothing is ordered or paid yet.`,
      };
    }
    return {
      ok: true,
      addedToBasket: false,
      reference: state.reference,
      added,
      shopUrl: BasketWindow.shopLink([state.request]),
      linkOpened: state.linkOpened,
      message: state.linkOpened
        ? `This browser keeps no bag for ${BasketWindow.SITE_NAME}, so ${what} is not saved in a bag. The visitor opened the shop in a new tab with the link, which puts it in that tab's bag until they close it. The same link (shopUrl) adds it again. Nothing is ordered or paid.`
        : `Not in a bag yet: this browser keeps no bag for ${BasketWindow.SITE_NAME}. To add ${what}, the visitor opens shopUrl, which opens the shop with it in the bag. Nothing is ordered or paid.`,
    };
  }

  /**
   * Show what was added, its reference, the link to the shop and a way back to the chat.
   * Either one answers the caller, which then closes this window; so do READ_MS and going
   * to another window (confirm).
   *
   * :param state: The window's state, with the result.
   * :return: The panel.
   */
  static addedPanel(state) {
    const panel = BasketWindow.element("section", "", "panel");
    const link = BasketWindow.element("a", state.saved ? "Open my bag at The Remnant Room" : "Open the shop with this in my bag", "btn btn-primary");
    link.href = state.result.shopUrl;
    link.target = "_blank";
    link.rel = "noopener";
    link.addEventListener("click", BasketWindow.finishSoon.bind(null, state));
    state.continueLink = link;
    const back = BasketWindow.element("button", state.saved ? "Back to the chat" : "Back to the chat without adding", "btn btn-quiet");
    back.type = "button";
    back.addEventListener("click", BasketWindow.finish.bind(null, state));
    const actions = BasketWindow.element("div", "", "actions");
    actions.append(link, back);
    const line = `${state.request.metres} m of ${state.check.fabricName} in ${state.check.colourName}, ${state.check.price}.`;
    if (state.saved) {
      panel.append(
        BasketWindow.element("h2", "Added to your bag"),
        BasketWindow.element("p", line),
        BasketWindow.element("p", "It is saved in your bag on The Remnant Room shop in this browser, so it is still there if you go back to the chat. Check out there whenever you like."),
        BasketWindow.element("p", "Your reference"),
        BasketWindow.element("p", state.reference, "reference"),
        BasketWindow.element("p", "This window closes by itself in a few seconds. The chat then says what is in your bag, with the same link."),
        actions,
      );
    } else {
      panel.append(
        BasketWindow.element("h2", "Not in a bag yet: open the shop to add it"),
        BasketWindow.element("p", line),
        BasketWindow.element("p", "This browser is not keeping site data for us, so we could not save a bag. The link opens the shop in a new tab with this cut in its bag. If you go back to the chat without it, nothing is added; the chat gets the same link to give you later."),
        BasketWindow.element("p", "Your reference"),
        BasketWindow.element("p", state.reference, "reference"),
        actions,
      );
    }
    return panel;
  }

  /**
   * Build the link to the shop page that carries basket lines (#basket=...). The shop adds
   * only what its basket lacks, so the link is safe to open after the cut was saved here,
   * and it still works in another browser.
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
    state.linkOpened = true;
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
    clearTimeout(state.reading);
    // Rebuilt so it says whether the visitor opened the link.
    state.resolve(BasketWindow.result(state, state.page.basketSummary()));
  }

  /**
   * Answer the caller when the visitor closes the window themselves (the result is sent
   * before the window goes, so the chat never hears "outcome unknown").
   *
   * :param state: The window's state.
   */
  static closed(state) {
    if (state.done) {
      return;
    }
    if (state.result) {
      BasketWindow.finish(state);
      return;
    }
    state.done = true;
    clearTimeout(state.timer);
    state.resolve({
      ok: false,
      reason: "The visitor closed the shop's window without adding anything. Nothing was added.",
    });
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
    state.resolve(state.result ? BasketWindow.result(state, state.page.basketSummary()) : {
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

