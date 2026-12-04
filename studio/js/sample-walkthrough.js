// sample-walkthrough.js — the prepared example's own conversation, with no AI provider (BUILD C7).
// In sample mode the brief box sends what the visitor types here instead of to a model.
//
// This is the wave 2 skeleton: say() answers every sentence with the help text, and changes
// nothing. Wave 3 (3B) fills in the matcher: each recognised sentence runs the same page actions
// the Pieces buttons use (page.assemble, page.editPiece) and returns the steps it took.
//
//   createSample(page, actions) -> { say(text) -> {handled, reply, steps} }
//     handled  true when a sentence was recognised and its steps ran (never in the skeleton)
//     reply    the line to show under the brief box
//     steps    [{do, piece?, ok, message}] for the dock to list (empty in the skeleton)
import { SAMPLE } from "./copy.js";

/** The prepared example's assistant for `page` (a StudioPage); `actions` is kept for the full matcher. */
export function createSample(page, actions = {}) {
  return {
    page,
    actions,
    /** Answer one sentence typed in sample mode. */
    say(text) {
      void text;
      return { handled: false, reply: SAMPLE.help, steps: [] };
    },
  };
}
