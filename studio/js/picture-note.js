// The note a chat message carries for its pictures (chat-tools.js adds it): the pictures stay in the
// visitor's tab, so the agents and the no-key script read only that they are there. No DOM: the
// script on the server uses it too.
const NOTE = /\s*\(With my reference pictures? [\d, and]+\.\)\s*$/;

/** "(With my reference pictures 1 and 2.)", or "" for none. */
export function pictureNote(numbers) {
  if (!numbers.length) return "";
  const list = numbers.length === 1 ? `${numbers[0]}` : `${numbers.slice(0, -1).join(", ")} and ${numbers[numbers.length - 1]}`;
  return `(With my reference picture${numbers.length === 1 ? "" : "s"} ${list}.)`;
}
export const withoutPictureNote = (text) => String(text || "").replace(NOTE, "");
export const hasPictureNote = (text) => NOTE.test(String(text || ""));

/** What a picture sent without a word asks for. */
export const PICTURE_ONLY = "Design something like this for me.";
/** Without an AI key: the script reads words, and says so. */
export const PICTURE_NO_KEY = "I can’t see pictures without an AI key. Choose your AI under AI setup in the menu, then send the picture again and your AI will read it.";
export const PICTURE_TELL_ME = "Or tell me its neckline, sleeves, length and colour, such as “a square neck, puff sleeves, a midi skirt, dark green”, and I will design from your words.";
export const PICTURE_BY_WORDS = "I can’t see pictures without an AI key (you can add one under AI setup in the menu), so this goes by your words alone.";
