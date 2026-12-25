// A piece tapped on the mannequin: it lifts for a moment, the page's selection follows (so "make it
// longer" means that piece, and Change colour opens on it), and Show joins draws its zips.

/** How long a tapped capsule piece stays lifted on the figure (ms): a cue, not a state. */
export const HIGHLIGHT_CUE_MS = 600;

export class StagePick {
  /** opts.ctl(): the stage controller or null. */
  constructor(page, { ctl } = {}) {
    this.page = page;
    this.ctl = ctl || (() => page.previewController || null);
    this.shown = undefined;
  }

  /** The tapped piece's uid while it is worn, or null. */
  get uid() {
    const s = this.page.selection;
    const m = s && Number.isInteger(s.pieceIndex) ? this.page.modules[s.pieceIndex] : null;
    return m ? m.uid : null;
  }

  /** Select a worn piece; the one that is selected already is let go. */
  pick(uid) {
    const i = this.page.modules.findIndex((m) => m.uid === uid);
    if (i < 0) return;
    this.page.select(this.uid === uid ? null : { pieceIndex: i });
  }

  /**
   * The selected piece is lifted on the figure and its joins drawn; the camera stays. A capsule piece
   * already shows its joins as tonal zip tapes, so selecting it draws no extra join cord (a dark cord
   * read as a black ring on Pearl and floated off the cloth), and its lift is a short cue that fades
   * after 0.6 s (a lift kept on read an Ink piece as grey beside the piece it zips onto).
   */
  render() {
    const ctl = this.ctl();
    if (!ctl) return;
    const uid = this.uid, key = String(uid);
    if (key === this.shown) return;
    this.shown = key;
    clearTimeout(this.timer);
    const m = uid == null ? null : this.page.modules.find((x) => x.uid === uid);
    const capsule = !!(m && m.origin === "capsule");
    if (typeof ctl.highlight === "function") ctl.highlight(uid);
    if (typeof ctl.showJoins === "function") ctl.showJoins(capsule ? null : uid);
    if (capsule && typeof ctl.highlight === "function") this.timer = setTimeout(() => { if (this.shown === key) ctl.highlight(null); }, HIGHLIGHT_CUE_MS);
  }

  /** The stage was rebuilt (a new controller, new garments): draw the selection again. */
  restage() { this.shown = undefined; }
}
