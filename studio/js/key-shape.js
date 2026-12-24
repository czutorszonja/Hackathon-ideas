// key-shape.js: does a text hold what looks like an AI key, an access token or a password?
// Used three times, so a key typed into the chat never becomes part of it: in the browser before
// a message is sent (ask-panel.js), at the no-key script's door (fallback/handler.mjs), and in the
// script's own reading of a sentence (understand.js). Pure functions, no DOM.

// how the providers' keys begin; ordinary words, piece ids and page figures never look like this
const KEYS = [
  /\b(?:sk|pk|rk|gsk|xai|otk|pplx|nvapi)[-_][\w-]{10,}/i,
  /\b(?:hf|gh[opsu]|github_pat|r8)_\w{10,}/i,
  /\bAIza[\w-]{20,}/, /\bAQ\.[\w-]{20,}/, /\bAKIA[A-Z0-9]{12,}/,
  /\bbearer\s+[\w.~+/=-]{16,}/i,
];
// what a visitor may type besides: "my key is …", "password: …", a signed token, one long run of
// letters and figures that is no part of a link
const TYPED = [
  /\b(?:key|token|secret)\s*(?:is|[:=])\s*["'“]?[\w.-]{20,}/i,
  /\bpassword\s*(?:is|[:=])\s*\S+/i,
  /\beyJ[\w-]{10,}\.[\w-]{6,}[\w.-]*/,
  /(?<![\w/=#%.:-])(?=[A-Za-z]*\d)(?=\d*[A-Za-z])[A-Za-z0-9]{32,}(?![\w/=%])/,
];

/** True when the text holds a provider's key, wherever it comes from. */
export const holdsKey = (text) => KEYS.some((re) => re.test(String(text)));

/** True when a visitor's own words hold a key, a token or a password. */
export const typedKey = (text) => holdsKey(text) || TYPED.some((re) => re.test(String(text)));

/** The text with each of them taken out, for showing it again. */
export const withoutKeys = (text) => [...KEYS, ...TYPED].reduce((t, re) => t.replace(new RegExp(re.source, `${re.flags}g`), "[removed]"), String(text));

/** What the chat answers when it kept such a message back. */
export const KEY_REPLY = "Please don’t paste keys or passwords here. I did not send that message, and this chat does not keep it. A key goes in Your AI setups: it stays in your browser and goes only to your provider.";
