// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup from assistant-section.html.
// reviewDetails() below uses App, the class js/shop.js exports. This is the URL index.html
// loads it from, so both share the one page object. The greeting names this designer
// from js/catalogue.js, so every SZUGAR designer site shares this file.
import { App } from "./js/shop.js";
import { DESIGNER } from "./js/catalogue.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  /**
   * The first chat message once the visitor has a key: what the assistant can do here.
   */
  static GREETING = DESIGNER.assistant.greeting;

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings.
   */
  static DIALOGS = {
    "place_demo_order": {
      title: "Place this demo order?",
      sentence: "We will place this demo order for the pieces below. It is a demo: no payment is taken and nothing is made or posted.",
      confirm: "Place the demo order",
      decline: "Don't order yet",
    },
  };

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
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
      // Presentation only (js/ux.js): hide the loading line, close the settings when a key
      // is already saved, and drop the settings' repeat of the chat's first message.
      globalThis.UX?.tidyAssistant?.();
      // Without a key the chat cannot answer yet. This is the same test as the
      // runtime's "API key required" badge in runtime/ui.js.
      const needsKey = !booted.engine.mockLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings below."
        : "Assistant connected to this page.";
      if (needsKey) {
        AssistantMount.foldSettings();
      }
      if (!needsKey) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      status.textContent = "The assistant could not load. You can still use the page directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Replace the runtime's general first chat message with GREETING. "New chat" keeps the
   * first message, so the greeting stays for the whole visit.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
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
    AssistantMount.focusConsentCard();
    const decision = await answer;
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    return decision;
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
    if (action !== "place_demo_order") {
      return {};
    }
    // The same read-only check the order runs first, so the dialog shows what it would do.
    const check = App.page.checkOrder(args);
    if (!check.ok) {
      return {refusal: check.reason};
    }
    const lines = [];
    for (const line of check.lines) {
      lines.push(`${line.quantity} × ${line.name}, ${line.sizeLabel} (${line.lineTotal})`);
    }
    const details = {
      "Pieces": lines.join("; "),
      "Subtotal": check.subtotal,
      "Postage": check.delivery,
      "Total": check.total,
      "Name": check.name,
      "Email": check.email,
      "Post or collect": check.fulfilmentLabel,
    };
    if (check.address) {
      details["Postal address"] = check.address;
    }
    if (check.madeToMeasureWeeks) {
      details["Made to measure"] = `About ${check.madeToMeasureWeeks} weeks after you send your measurements (in a real order).`;
    }
    return details;
  }

  /**
   * Open the confirmation dialog: a question, a plain sentence, the readable details,
   * the exact call under "Technical details", and two buttons.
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
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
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
    dialog.append(exact, confirmButton, declineButton);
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
   * Presentation only: a first visit with no key saved starts with ⚙ AI model settings
   * closed, so the chat is not followed by a wall of setup forms. Its summary stays in
   * view, the chat's first message points to it, and Ask opens it while no key is saved.
   * Every control stays in the page; runtime/ is not changed.
   */
  static foldSettings() {
    const settings = () => document.querySelector("#agent-app details.ns-settings");
    const box = settings();
    if (box) {
      box.open = false;
    }
    document.addEventListener("click", (event) => {
      const ask = event.target?.closest?.("[data-ux-ask]");
      const section = document.getElementById("assistant");
      const open = settings();
      if (ask && open && section?.classList.contains("needs-key")) {
        open.open = true;
      }
    });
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
    // The messages scroll inside a fixed height, so a keyboard must be able to reach them.
    if (!msgs.hasAttribute("tabindex")) {
      msgs.tabIndex = 0;
      msgs.setAttribute("aria-label", "Chat messages");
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

/**
 * Keep a control reached with Tab clear of the sticky header and the phone's bottom bar.
 * A browser scrolls a control into view when it takes focus, but leaves one alone that is
 * already partly on screen, even when the bar covers it.
 *
 * :param event: The focusin event.
 */
export function keepFocusClear(event) {
  const target = event.target;
  if (!target || !target.getBoundingClientRect || target === document.body) {
    return;
  }
  const bar = document.getElementById("action-bar");
  const head = document.querySelector(".masthead");
  if ((bar && bar.contains(target)) || (head && head.contains(target)) || target.closest("dialog")) {
    return;
  }
  const box = target.getBoundingClientRect();
  if (!box.height) {
    return;
  }
  const top = head ? head.getBoundingClientRect().bottom + 8 : 0;
  const bottom = bar && !bar.hidden ? bar.getBoundingClientRect().top - 8 : window.innerHeight;
  if (box.bottom > bottom && box.top - (box.bottom - bottom) >= top) {
    window.scrollBy({ top: box.bottom - bottom, behavior: "instant" });
  } else if (box.top < top) {
    window.scrollBy({ top: box.top - top, behavior: "instant" });
  }
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  // Only for focus moved with Tab, after the browser's own focus scroll, so it corrects
  // what is still covered and never cuts short a scroll the page started itself.
  let tabbedAt = -1;
  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab") tabbedAt = performance.now();
  }, true);
  document.addEventListener("focusin", (event) => {
    if (performance.now() - tabbedAt < 400) requestAnimationFrame(() => keepFocusClear(event));
  });
  await AssistantMount.start();
}
