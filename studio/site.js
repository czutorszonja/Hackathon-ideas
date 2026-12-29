// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup from assistant-section.html.
// One action is irreversible, because it reaches another person: booking a fitting with a
// seamstress. Its dialog says who, when, what they get and the price, from the fitting room's
// own check (js/fitting-room.js) on the page state js/app.js holds.
//
// The runtime mounts once the page has loaded, into the closed Ask sheet (js/ask-panel.js), or
// sooner on the first Ask, a live send, or a return from a provider sign-in. The page's own
// first paint and load never wait for it. window.SZUGAR_ASK is how the rest of the Studio opens
// Ask or sends to it.
import { AskPanel } from "./js/ask-panel.js";
import { installWorkshop } from "./js/workshop.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  /**
   * The first chat message: what the assistant can do here, a line for each thing.
   */
  static GREETING = "Hello. What would you like to wear?\nTell me in your own words, or ask what this website is for and how to start.\nIf you allow it, I ask another shop, The Remnant Room, for fabric; its bag is confirmed by you in that site's own window.";

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings.
   */
  static DIALOGS = {
    book_fitting: {
      title: "Book this seamstress?",
      sentence: "Your chat and your address are not sent. This is a demo: the booking is kept in this browser and nobody is contacted.",
      confirm: "Yes, book it",
      decline: "Not now",
    },
  };

  /** The fitting room's check of a booking, set in start(); null until the page is up. */
  static desk = null;

  /** How a seamstress's profile looks (js/seamstress-profiles.js), set in start(). */
  static profiles = null;

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // what a booking says before the visitor confirms it
      const [{ checkFitting }, { App }, profiles] = await Promise.all([import("./js/fitting-room.js"), import("./js/app.js"), import("./js/seamstress-profiles.js")]);
      AssistantMount.desk = (args) => checkFitting(App.page, args);
      AssistantMount.profiles = profiles;
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      // The runtime's chat input has only a placeholder for a name: give it a real one.
      document.querySelector("#ns-input")?.setAttribute("aria-label", "Message the assistant");
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      AssistantMount.makeChatAccessible();
      const needsKey = AssistantMount.needsKey(booted.engine);
      // The provider settings stay closed until a send without a provider (js/ux.js), so the
      // first Ask shows the chat with the greeting, key or not.
      status.textContent = needsKey
        ? "Ask is ready. It asks you to connect an AI provider when you send."
        : "Ask is connected to this page.";
      AssistantMount.greet();
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      status.textContent = "Ask could not load. You can still use the page directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Tell whether the chat needs the visitor's key before it can answer. This is the same
   * test as the runtime's "API key required" badge in runtime/ui.js.
   *
   * :param engine: The runtime's engine.
   * :return: True when the site uses a real model, does not pay for it, and has no key.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /**
   * Replace the runtime's general first chat message with GREETING. "New chat" keeps the
   * first message, so the greeting stays for the whole visit.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.classList.add("ask-hello");
      first.replaceChildren(...AssistantMount.GREETING.split("\n").flatMap((line) => {
        const p = document.createElement("p");
        p.textContent = line;
        return [p, "\n"];
      }));
    }
  }

  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions listed
   * in DIALOGS gets this page's dialog. Anything else, such as a partner site's action,
   * gets the runtime's own dialog.
   *
   * :param items: The actions waiting for confirmation, each with action, origin, effect
   *   and arguments.
   * :return: True when the visitor confirms.
   * :raises Error: The site's reason, when its own check refuses the action, or when a
   *   chat form bundles one of this page's DIALOGS actions with other actions.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // This page's dialog shows one action with its details and runs the site's own check.
    // A chat form that bundles such an action with others would skip both, so nothing
    // runs.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    // A partner's action can have the same name as one of this page's. It gets the
    // runtime's dialog, which names the partner's origin, and this page's check never runs.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // A dialog would offer a button that cannot work. The runtime runs nothing
        // and gives the agent this reason as an "Error from tool" message.
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Ask the visitor, with the runtime's consent card, whether to contact a partner site.
   * Focus the card while it waits, then put focus back in the chat.
   *
   * :param info: What the card shows, such as the partner's label and host and the request.
   * :return: The card's answer, unchanged: "allow", "always" or "decline". The runtime
   *   allows the call when this returns nothing.
   */
  static async consent(info) {
    // defaultConsent() adds the card at once. The card has no role, and the stylesheet
    // hides the status line while it waits, so name the card and focus its title.
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.showWholeRequest(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Show the whole message on the newest consent card: the runtime cuts it at 140 characters,
   * and nobody should allow a text they cannot read.
   *
   * :param info: What the card shows, with the request.
   */
  static showWholeRequest(info) {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const line = cards.length ? cards[cards.length - 1].querySelector(".ns-consent-req") : null;
    if (line && info.requestText) {
      line.textContent = `“${info.requestText}”`;
    }
  }

  /**
   * Name the newest consent card after its title, for screen readers. Move focus to that
   * title when focus is in the chat or on the page body, not from the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // A visitor typing in the page's own form keeps focus, and their keystrokes.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    // tabIndex -1 lets the title take focus. Enter cannot activate a title, so a stray
    // Enter answers nothing.
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Work out what the dialog says for one action: its words from DIALOGS, the readable
   * details and the exact call. This is plain data, so tests can check it.
   *
   * :param item: An action waiting for confirmation, with action, origin, effect and
   *   arguments.
   * :return: The title, sentence, button labels, details, exact call text and the
   *   site's refusal, if any.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      person: details.refusal ? null : AssistantMount.reviewPerson(item.action, item.arguments),
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action, such as items, total, name,
   * email and what undoing it would cost, from the page's own read-only operations, so
   * no rule is copied here. When the operation's own check refuses the call, return
   * {refusal: reason}, and review() opens no dialog.
   *
   * :param action: The action name.
   * :param args: The action's arguments.
   * :return: Details by label, {refusal: reason}, or {} when the action has none.
   */
  static reviewDetails(action, args) {
    // Every change to the outfit can be undone on the page, so only a booking gets this
    // dialog. A partner's write, such as adding a cut to The Remnant Room's bag, opens in
    // the partner's own window instead.
    if (action !== "book_fitting" || !AssistantMount.desk) {
      return {};
    }
    const check = AssistantMount.desk(args);
    if (!check.ok) {
      return { refusal: check.reason };
    }
    return {
      Who: `${check.person.name}, ${check.person.town}`,
      When: `${check.slot.said}, ${check.kind === "fitting" ? "a fitting in person" : "a video call"}`,
      ...(check.outfit ? { Outfit: check.outfit.name } : {}),
      "They get": check.theyGet,
      Price: check.price,
    };
  }

  /** The seamstress a booking is with, or null. */
  static reviewPerson(action, args) {
    const check = action === "book_fitting" && AssistantMount.desk ? AssistantMount.desk(args) : null;
    return check && check.ok ? check.person : null;
  }

  /**
   * The top of a booking: the seamstress's own room and their label, as on their profile.
   *
   * :param person: The seamstress.
   * :return: The element, or null when the profiles are not there.
   */
  static personHead(person) {
    const { dress, label, lookOf } = AssistantMount.profiles || {};
    if (!person || !dress) {
      return null;
    }
    const look = lookOf(person);
    const head = dress(document.createElement("div"), look);
    head.classList.add("assistant-who");
    if (look.cover) {
      const room = document.createElement("img");
      room.src = look.cover;
      room.alt = "";
      head.append(room);
    }
    head.append(label(person, "strong"));
    return head;
  }

  /** A detail with its answer in bold: the time of "Wed 30 Dec, 14:00, a video call", the sum of "£221 to sew it". */
  static fillDetail(cell, value) {
    const text = String(value).replace(/^[a-z]/, (letter) => letter.toUpperCase());
    const [lead] = /^(?:£[\d,.]*\d|\w{3} \d{1,2} \w{3,9}, \d{1,2}:\d{2})/.exec(text) || [""];
    if (lead) {
      const strong = document.createElement("strong");
      strong.textContent = lead;
      cell.append(strong);
    }
    cell.append(text.slice(lead.length));
  }

  /**
   * Open the confirmation dialog: who it is with, a question, the readable details on a
   * card, a plain sentence, two buttons, and the exact call under "Technical details".
   *
   * :param content: What the dialog says, from dialogContent().
   * :param resolve: Receives true when the visitor confirms, and false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    // Start on the heading, which Enter cannot activate, so a stray Enter confirms nothing.
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    const head = AssistantMount.personHead(content.person);
    dialog.append(...(head ? [head] : []), heading);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    // the label at the top says who it is already
    const entries = Object.entries(content.details).filter(([label]) => !(head && label === "Who"));
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        AssistantMount.fillDetail(description, value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      // Without readable details, open the exact call, so the visitor still sees it.
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    // Escape also closes the dialog, without "confirm".
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(sentence, confirmButton, declineButton, exact);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Remove the closed dialog and report the visitor's choice.
   *
   * :param dialog: The dialog that just closed.
   * :param resolve: Receives true when the visitor pressed the confirm button.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Make the chat usable with a screen reader and a keyboard. The runtime appends replies,
   * consent cards and "will open its own window" prompts to #ns-msgs without a live region,
   * and its agent cards are clickable divs. This mirrors each finished reply and each prompt
   * into a polite live region, focuses a new window prompt (as consent() does for cards),
   * and turns the agent cards into buttons.
   */
  static makeChatAccessible() {
    const msgs = document.querySelector("#ns-msgs");
    if (!msgs || typeof MutationObserver === "undefined") {
      return;
    }
    const live = document.createElement("p");
    live.id = "assistant-live";
    live.setAttribute("aria-live", "polite");
    live.setAttribute("aria-atomic", "true");
    live.style.cssText = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";
    msgs.after(live);
    const say = (text) => {
      // Cleared first, so the same words said twice are still read.
      live.textContent = "";
      setTimeout(() => { live.textContent = text.slice(0, 1200); }, 60);
    };
    const pending = new Map();
    // A reply streams in: read it once its text has stopped changing.
    const settle = (node) => {
      clearTimeout(pending.get(node));
      pending.set(node, setTimeout(() => {
        pending.delete(node);
        const text = node.textContent.trim();
        if (text && node.isConnected && node.dataset.said !== text) {
          node.dataset.said = text;
          say(`Assistant: ${text}`);
          // The brief block shows the last reply as one line ("Open Ask").
          window.dispatchEvent(new CustomEvent("szugar:ask-reply", { detail: { text, error: /^⚠/.test(text) } }));
        }
      }, 900));
    };
    const message = (node) => (node && node.nodeType === 1 ? node.closest(".ns-msg") : node?.parentElement?.closest(".ns-msg"));
    new MutationObserver((records) => {
      for (const record of records) {
        const nodes = record.type === "childList" ? [...record.addedNodes] : [record.target];
        for (const node of nodes) {
          const item = message(node);
          if (!item || !msgs.contains(item) || item.classList.contains("ns-turn-status") || !item.classList.contains("bot")) {
            continue;
          }
          if (item.classList.contains("ns-consent")) {
            if (item.dataset.announced) {
              continue;
            }
            item.dataset.announced = "1";
            const title = item.querySelector(".ns-consent-title");
            const buttons = [...item.querySelectorAll("button")].map((b) => b.textContent.trim());
            say(`${title ? title.textContent.trim() : "The assistant needs your answer."} ${buttons.length ? `Choose ${buttons.join(", ")}.` : ""}`);
            if (item.classList.contains("ns-action-window")) {
              AssistantMount.focusCard(item);
            }
            continue;
          }
          settle(item);
        }
      }
    }).observe(msgs, { childList: true, subtree: true, characterData: true });
    const nodes = document.querySelector("#ns-anodes");
    if (nodes) {
      const decorate = () => {
        for (const card of nodes.querySelectorAll(".ns-anode:not([role])")) {
          const name = card.querySelector(".ns-aname")?.textContent.trim() || "Agent";
          card.setAttribute("role", "button");
          card.tabIndex = 0;
          card.setAttribute("aria-label", `${name}: show its instructions and actions`);
          card.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              card.click();
            }
          });
        }
      };
      decorate();
      new MutationObserver(decorate).observe(nodes, { childList: true });
    }
  }

  /**
   * Name a card in the chat after its title and focus the title, when focus is in the chat
   * or on the page body (a visitor typing in the page's own form keeps focus).
   *
   * :param card: The card element.
   */
  static focusCard(card) {
    const title = card.querySelector(".ns-consent-title");
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Put focus back in the chat input when a dialog or the consent card left it on the
   * page body. A chat form disables its controls when it is sent, so focus can fall to
   * the body, and the next Tab would start at the top of the page.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot only in a browser, once the page has loaded (AskPanel.install). Node tests import this
// file to check the dialog's words.
if (typeof window !== "undefined" && typeof document !== "undefined") {
  const panel = new AskPanel({ start: () => AssistantMount.start() });
  window.SZUGAR_ASK = panel.api();
  // the pixel workshop beside the chat: it listens for the panel's events, so it goes first
  installWorkshop({ win: window, doc: document });
  panel.install();
}
