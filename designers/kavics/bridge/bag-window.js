// The one write this site shares with other agent sites: adding a piece to the visitor's
// bag. bridge/bridge-actions.js registers it.
//
// A partner's write runs in a window on this site that the visitor sees, not in the
// partner's page. This module shows the piece, its size and its price there, with the
// shop's stylesheet, and asks the visitor to add it or cancel.
//
// The window is on the shop's own origin, so "Add to my bag" saves the line in the same
// browser bag the shop page shows (BagStore in js/shop.js); an open shop tab updates at
// once. When the browser keeps no site data (a private window, blocked storage), nothing
// can be saved: the window says so and gives a link that opens the shop page with the line
// in its bag (#bag=..., which js/shop.js reads when the page loads), and the caller is told
// the line is not in a bag yet. It takes no personal details. The calling assistant gets
// back a reference, the line, whether it is in the bag, and the shop link.
import { BagStore, DesignerShopPage, bagHash, sizeArgs } from "../js/shop.js";
import { DESIGNER } from "../js/catalogue.js";
import { SiteActions } from "../site-actions.js";

/**
 * Shares "add to bag" with the sites listed in CALLERS, with the rules the page's own Add
 * button uses.
 *
 * The window's page object reads the visitor's saved bag, so its checks count what is
 * already there, and adds to that same saved bag.
 */
export class BagWindow {
  /**
   * The sites allowed to add to the bag, as exact origins with the port. Never "*".
   * The SZUGAR Studio's origin, set by scripts/set-origins.mjs from deploy/origins.json.
   */
  static CALLERS = [
    "http://127.0.0.1:8080",
  ];

  /**
   * The shop's name, for the window's header and title.
   */
  static SITE_NAME = DESIGNER.name;

  /**
   * The confirm button's label, which says what it does.
   */
  static CONFIRM_LABEL = "Add to my bag";

  /**
   * The confirm button's label when the browser keeps no bag, so only a link can be given.
   */
  static LINK_LABEL = "Get a link that adds it";

  /**
   * The shop page, which reads the bag link when it loads.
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
.bag-window main { max-width: 560px; margin: 0 auto; padding: 20px 16px 40px; }
.bag-window h1 { font-size: 1.6rem; margin: 4px 0 8px; }
.bag-window .panel { margin-top: 16px; }
.bag-window dl { display: grid; grid-template-columns: fit-content(45%) 1fr; gap: 4px 16px; margin: 0 0 8px; }
.bag-window dt { font-weight: 600; }
.bag-window dd { margin: 0; }
.bag-window .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
.bag-window .reference { font-family: var(--display); font-size: 1.4rem; margin: 0 0 8px; }
`;

  /**
   * Describe the shared write. It has the name and input of the page's own add_to_bag, so
   * the network's instructions fit both, but it adds in this site's window.
   *
   * :return: The action definition.
   */
  static definition() {
    return {
      name: "add_to_bag",
      description: `Add one ${DESIGNER.name} piece in one fit band, or made to measure, to the visitor's bag at ${DESIGNER.name}. Call it only when the visitor asks, with an id from a search, and only after check_piece with the same pieceId, size and quantity says available true (a line the shop refuses would open a window only to close it again). A window opens on that shop's site, where the visitor checks the piece, size and price and confirms. It takes no personal details, so never ask for any. It returns once the visitor has confirmed or cancelled there. ok false: nothing was added; tell them the reason. ok true with addedToBag true: the line is saved in their bag at ${DESIGNER.name} in this browser; give them shopUrl to check out there. ok true with addedToBag false: the browser keeps no bag, so it is NOT in a bag yet; say so and give them shopUrl, which opens the shop with the line in its bag. Repeat the facts in result.message, never more. Nothing is ordered or paid.`,
      // The visitor can change or remove the line on the shop page. A shared write opens
      // this window either way.
      effect: "write",
      availability: "bridge",
      callerOrigins: BagWindow.CALLERS,
      // The window below shows the line and asks the visitor to add it or cancel, so the
      // bridge's generic dialog of the raw arguments is not needed.
      confirmsInWindow: true,
      inputSchema: SiteActions.pieceSchema(),
      execute: BagWindow.start,
    };
  }

  /**
   * Check the piece with the shop's own check, then ask the visitor in this window.
   *
   * :param args: The validated piece, size and quantity.
   * :param context: The bridge's call details, with the calling site's origin.
   * :return: A refusal now, or a promise of the result or the visitor's cancel.
   */
  static start(args, context) {
    // The visitor's saved bag, or none when the browser keeps no site data.
    const store = BagStore.browser();
    const page = new DesignerShopPage({ store });
    const check = page.checkPiece(args);
    // A line the shop would refuse gets no window content, only the shop's reason.
    if (!check.ok || !check.canAddToBag) {
      return {
        ok: false,
        reason: check.reason,
      };
    }
    const state = {
      page: page,
      request: {
        pieceId: check.pieceId,
        size: check.size,
        quantity: check.quantity,
      },
      check: check,
      canSave: store !== null,
      caller: BagWindow.hostOf(context?.callerOrigin),
      done: false,
      result: null,
      linkOpened: false,
    };
    return new Promise(BagWindow.show.bind(null, state));
  }

  /**
   * Show the line with its price and the two buttons, and wait for the visitor.
   *
   * :param state: The page object, the request, the check, the caller and progress.
   * :param resolve: Resolves the action with its result.
   */
  static show(state, resolve) {
    state.resolve = resolve;
    // Answer the caller before the runtime's own limit, so it never gets "unknown".
    state.timer = setTimeout(BagWindow.timeUp.bind(null, state), BagWindow.WAIT_MS);
    state.timer.unref?.();
    // Closing the window with its own close button still answers the caller: with the
    // result once the visitor has added the piece, so the chat knows it is in, else as a cancel.
    globalThis.addEventListener?.("pagehide", BagWindow.closed.bind(null, state), { once: true });
    document.title = `Add to your bag — ${BagWindow.SITE_NAME}`;
    BagWindow.addStyles();
    document.body.classList?.add("bag-window");
    const box = BagWindow.element("main", "");
    state.box = box;
    const confirmButton = BagWindow.element("button", state.canSave ? BagWindow.CONFIRM_LABEL : BagWindow.LINK_LABEL, "btn btn-primary");
    confirmButton.type = "button";
    const cancelButton = BagWindow.element("button", "Cancel", "btn btn-quiet");
    cancelButton.type = "button";
    state.error = BagWindow.element("p", "", "form-error");
    state.error.setAttribute("role", "alert");
    state.error.hidden = true;
    const actions = BagWindow.element("div", "", "actions");
    actions.append(confirmButton, cancelButton);
    box.append(BagWindow.intro(state), BagWindow.summary(state), state.error, actions);
    confirmButton.addEventListener("click", BagWindow.confirm.bind(null, state));
    cancelButton.addEventListener("click", BagWindow.cancel.bind(null, state));
    document.body.append(BagWindow.header(), box);
    // Focus the question, not the button: confirming is a deliberate act, never one stray Enter.
    const heading = typeof box.querySelector === "function" ? box.querySelector("h1") : null;
    if (heading) { heading.tabIndex = -1; heading.focus(); } else confirmButton.focus();
  }

  /**
   * Add the shop's stylesheets and this window's layout to the page head.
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
    const sheets = ["../styles.css", "../theme.css"].map((path) => {
      const sheet = document.createElement("link");
      sheet.rel = "stylesheet";
      sheet.href = new URL(path, import.meta.url).href;
      return sheet;
    });
    const icon = document.createElement("link");
    icon.rel = "icon";
    icon.href = new URL("../brand/favicon.png", import.meta.url).href;
    document.head.append(...sheets, icon, BagWindow.element("style", BagWindow.STYLE));
  }

  /**
   * Make the shop's header, with its mark and name, so the visitor sees whose window this is.
   *
   * :return: The header element.
   */
  static header() {
    const header = BagWindow.element("header", "", "masthead");
    const inner = BagWindow.element("div", "", "wrap masthead-inner");
    const mark = BagWindow.element("span", "", "mark mark--small");
    mark.setAttribute("aria-hidden", "true");
    const brand = BagWindow.element("span", "", "brand");
    brand.append(mark, BagWindow.element("span", BagWindow.SITE_NAME, "brand-name"));
    inner.append(brand);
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
    const intro = BagWindow.element("section", "");
    intro.append(
      BagWindow.element("h1", "Add this piece to your bag?"),
      BagWindow.element("p", state.canSave
        ? `The assistant on ${state.caller} asked us to add this piece to your bag. If you add it, it is kept in your bag on the ${BagWindow.SITE_NAME} shop in this browser, where you can change or remove it. Nothing is ordered or paid here.`
        : `The assistant on ${state.caller} asked us to add this piece to your bag. This browser is not keeping site data for us, so we cannot hold a bag here: you will get a link that opens the shop with this piece in its bag. Nothing is ordered or paid here.`),
      BagWindow.element("p", `${DESIGNER.name} is a fictional demo shop: no payment is taken and nothing is made or posted.`, "demo-tag"),
    );
    return intro;
  }

  /**
   * Show the piece, the size, the quantity and the price, from the shop's own check.
   *
   * :param state: The window's state, with the check.
   * :return: The summary section.
   */
  static summary(state) {
    const card = BagWindow.element("section", "", "panel");
    card.setAttribute("aria-label", "The piece you are adding");
    const list = document.createElement("dl");
    for (const [label, value] of BagWindow.summaryRows(state.check)) {
      list.append(BagWindow.element("dt", label), BagWindow.element("dd", value));
    }
    card.append(list, BagWindow.element("p", state.check.fits, "fine"));
    return card;
  }

  /**
   * The rows of the summary, as label and text.
   *
   * :param check: The shop's check of the piece.
   * :return: The rows.
   */
  static summaryRows(check) {
    const rows = [
      ["Piece", check.name],
      ["Kind", `${check.kindLabel}: ${check.optionsText}`],
      ["Size", check.sizeLabel],
      ["Quantity", String(check.quantity)],
      ["Price", check.price],
    ];
    if (check.weeks) {
      rows.push(["Made in", `about ${check.weeks} weeks after you send your measurements`]);
    }
    return rows;
  }

  /**
   * Add the line with the shop's own method, then show the reference and the link to the
   * shop page with the line in its bag.
   *
   * :param state: The window's state.
   */
  static confirm(state) {
    if (state.done || state.result) {
      return;
    }
    // Another tab may have changed the saved bag while this window was open.
    state.page.reloadBag();
    const added = state.page.addToBag({
      pieceId: state.request.pieceId,
      ...sizeArgs(state.request.size),
      quantity: state.request.quantity,
    });
    if (!added.ok) {
      state.error.textContent = added.reason;
      state.error.hidden = false;
      return;
    }
    // True only when the browser really kept the bag with this line in it.
    state.saved = state.page.bagSaved;
    state.reference = BagWindow.reference();
    state.result = BagWindow.result(state, added.bag);
    state.box.replaceChildren(BagWindow.addedPanel(state));
    state.continueLink.focus();
  }

  /**
   * The caller's result, which says plainly whether the line is in a bag.
   *
   * :param state: The window's state, after the visitor confirmed.
   * :param bag: The bag after the add, from the shop's addToBag.
   * :return: The result.
   */
  static result(state, bag) {
    const line = {
      pieceId: state.request.pieceId,
      name: state.check.name,
      size: state.request.size,
      sizeLabel: state.check.sizeLabel,
      quantity: state.request.quantity,
      price: state.check.price,
    };
    const what = `${line.quantity} × ${line.name}, ${line.sizeLabel} (${line.price})`;
    if (state.saved) {
      return {
        ok: true,
        addedToBag: true,
        reference: state.reference,
        line,
        bag: { itemCount: bag.itemCount, subtotal: bag.subtotal },
        shopUrl: BagWindow.shopLink([state.request]),
        message: `${what} is in the visitor's bag at ${BagWindow.SITE_NAME}, saved in this browser. Bag: ${bag.itemCount} item${bag.itemCount === 1 ? "" : "s"}, ${bag.subtotal}. They can review it and check out at the shop page (shopUrl). Nothing is ordered or paid yet.`,
      };
    }
    return {
      ok: true,
      addedToBag: false,
      reference: state.reference,
      line,
      shopUrl: BagWindow.shopLink([state.request]),
      linkOpened: state.linkOpened,
      message: state.linkOpened
        ? `This browser keeps no bag for ${BagWindow.SITE_NAME}, so ${what} is not saved in a bag. The visitor opened the shop in a new tab with the link, which puts it in that tab's bag until they close it. The same link (shopUrl) adds it again. Nothing is ordered or paid.`
        : `Not in a bag yet: this browser keeps no bag for ${BagWindow.SITE_NAME}. To add ${what}, the visitor opens shopUrl, which opens the shop with it in the bag. Nothing is ordered or paid.`,
    };
  }

  /**
   * Show what was added, its reference, the link to the shop and a way back to the chat.
   * Either one answers the caller, which then closes this window.
   *
   * :param state: The window's state, with the result.
   * :return: The panel.
   */
  static addedPanel(state) {
    const panel = BagWindow.element("section", "", "panel");
    const link = BagWindow.element("a", state.saved
      ? `Open my bag at ${DESIGNER.shortName}`
      : "Open the shop with this in my bag", "btn btn-primary");
    link.href = state.result.shopUrl;
    link.target = "_blank";
    link.rel = "noopener";
    link.addEventListener("click", BagWindow.finishSoon.bind(null, state));
    state.continueLink = link;
    const back = BagWindow.element("button", state.saved ? "Back to the chat" : "Back to the chat without adding", "btn btn-quiet");
    back.type = "button";
    back.addEventListener("click", BagWindow.finish.bind(null, state));
    const actions = BagWindow.element("div", "", "actions");
    actions.append(link, back);
    const line = `${state.request.quantity} × ${state.check.name}, ${state.check.sizeLabel}: ${state.check.price}.`;
    if (state.saved) {
      panel.append(
        BagWindow.element("h2", "Added to your bag"),
        BagWindow.element("p", line),
        BagWindow.element("p", `It is saved in your bag on the ${BagWindow.SITE_NAME} shop in this browser, so it is still there if you go back to the chat. Check out there whenever you like.`),
        BagWindow.element("p", "Your reference"),
        BagWindow.element("p", state.reference, "reference"),
        BagWindow.element("p", "Either button closes this window and tells the chat what is in your bag."),
        actions,
      );
    } else {
      panel.append(
        BagWindow.element("h2", "Not in a bag yet: open the shop to add it"),
        BagWindow.element("p", line),
        BagWindow.element("p", "This browser is not keeping site data for us, so we could not save a bag. The link opens the shop in a new tab with this piece in its bag. If you go back to the chat without it, nothing is added; the chat gets the same link to give you later."),
        BagWindow.element("p", "Your reference"),
        BagWindow.element("p", state.reference, "reference"),
        actions,
      );
    }
    return panel;
  }

  /**
   * Build the link to the shop page that carries bag lines (#bag=...). The shop adds only
   * what its bag lacks, so the link is safe to open after the line was saved here, and it
   * still works in another browser.
   *
   * :param lines: The lines, each with pieceId, size and quantity.
   * :return: The link.
   */
  static shopLink(lines) {
    return `${BagWindow.SHOP_PAGE}${bagHash(lines)}`;
  }

  /**
   * Answer the caller just after the link's click, so the browser opens the shop page
   * before the caller closes this window.
   *
   * :param state: The window's state.
   */
  static finishSoon(state) {
    state.linkOpened = true;
    setTimeout(BagWindow.finish.bind(null, state), 300);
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
    // Rebuilt so it says whether the visitor opened the link.
    state.resolve(BagWindow.result(state, state.page.bagSummary()));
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
      BagWindow.finish(state);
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
    const notice = BagWindow.element("section", "", "panel");
    notice.append(
      BagWindow.element("h2", "Cancelled"),
      BagWindow.element("p", `Nothing was added. This window closes now, and the chat on ${state.caller} carries on.`),
    );
    state.box.replaceChildren(notice);
    state.resolve({
      ok: false,
      reason: "The visitor cancelled in the shop's window. Nothing was added.",
    });
  }

  /**
   * Answer the caller when the visitor leaves the window open too long: with the result
   * if they added the piece, else with a refusal.
   *
   * :param state: The window's state.
   */
  static timeUp(state) {
    if (state.done) {
      return;
    }
    state.done = true;
    state.resolve(state.result ? BagWindow.result(state, state.page.bagSummary()) : {
      ok: false,
      reason: "The visitor did not answer in the shop's window in time. Nothing was added.",
    });
  }

  /**
   * Make a reference the visitor can read out, such as "PIPB-7KQ2MX".
   *
   * :return: The reference.
   */
  static reference() {
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    let text = `${DESIGNER.referencePrefix}-`;
    for (const byte of bytes) {
      text += BagWindow.REFERENCE_LETTERS[byte % BagWindow.REFERENCE_LETTERS.length];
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
