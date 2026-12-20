// The workshop: a small pixel picture of the agents at work, beside the chat in Ask.
//
// Three robots share one workplace. The assistant (the Studio's front agent) dresses the figure
// at a mannequin and picks colours at a swatch board; the cutting room (the Studio's second
// agent) measures and cuts at the pattern table; across the wall, the shopkeeper of The Remnant
// Room (another website) searches its bolts, matches offcuts to small makes and wraps parcels.
// When one agent asks another, a tin-can telephone string joins the two, with the message
// travelling along it.
//
// It only watches. A live chat drives it from the runtime's trace (window.__nsweb.trace, the
// same events the runtime's own log shows); the no-key walkthrough drives it from its steps
// (the "szugar:ask-walk-start" event from ask-panel.js). Nothing here calls a tool or the model.
// Drawn on a 192 x 88 canvas in four shades, an original 90s handheld pixel style.

export const W = 192;
export const H = 88;
const FLOOR = 66;
// lightest, light, dark, darkest
export const SHADES = Object.freeze(["#e4e9d2", "#a9ba8c", "#56704d", "#1e2a21"]);

export const NAMES = Object.freeze({ stylist: "Assistant", cutter: "Cutting room", shop: "The Remnant Room" });

// What each robot is doing, in plain words, for the labels under the picture.
export const DOING = Object.freeze({
  stylist: { idle: "waiting for you", drape: "dressing the figure", swatch: "choosing the colour", read: "reading the outfit", think: "thinking", talk: "on the line" },
  cutter: { idle: "at the table", measure: "measuring the cloth", cut: "cutting the pattern", read: "reading the outfit", think: "working it out", talk: "on the line" },
  shop: { idle: "minding the shop", browse: "searching the bolts", read: "checking the stock", sew: "matching offcuts to makes", wrap: "wrapping a parcel", think: "thinking", talk: "on the line" },
});

// Where each robot stands for each job (x of its middle, and which way it faces: -1 left,
// 1 right, 0 to the wall).
const SPOTS = {
  stylist: { idle: [36, 1], drape: [27, -1], swatch: [49, 0], read: [38, 1], think: [36, 1], talk: [40, 1] },
  cutter: { idle: [94, -1], measure: [86, 1], cut: [96, 1], read: [94, -1], think: [94, -1], talk: [92, -1] },
  shop: { idle: [170, -1], browse: [151, 0], read: [164, 0], sew: [172, -1], wrap: [166, -1], think: [170, -1], talk: [164, -1] },
};

// Site actions: who does it (when the span does not say) and what it looks like.
const TOOLS = {
  change_outfit: ["stylist", "drape"],
  make_design: ["stylist", "drape"],
  start_design: ["stylist", "drape"],
  set_fit: ["stylist", "drape"],
  set_preview: ["stylist", "drape"],
  set_measurements: ["stylist", "read"],
  set_cloth: ["stylist", "swatch"],
  set_fabric: ["stylist", "swatch"],
  get_studio_state: ["stylist", "read"],
  estimate_outfit: ["cutter", "measure"],
  draft_pattern: ["cutter", "cut"],
  search_fabrics: ["shop", "browse"],
  check_stock: ["shop", "read"],
  get_shop_state: ["shop", "read"],
  suggest_offcut_makes: ["shop", "sew"],
  add_to_basket: ["shop", "wrap"],
  set_basket_metres: ["shop", "wrap"],
  place_demo_order: ["shop", "wrap"],
};

/** The action name without the runtime's prefixes ("website_change_outfit" -> "change_outfit"). */
export function bareTool(name) {
  return String(name || "").replace(/^.*website_/, "").replace(/^.*__/, "");
}

/** Which robot an agent span belongs to: stylist, cutter or shop (null for none). */
export function robotForAgent(ev) {
  const agent = String((ev && ev.agent) || "");
  const network = String((ev && ev.network) || "");
  if (/cutting_room/.test(agent)) return "cutter";
  if (/remnant/.test(agent) || /remnant/.test(network)) return "shop";
  if (/szugar_studio/.test(agent) || /szugar_studio/.test(network)) return "stylist";
  return null;
}

/**
 * What a site action looks like: {who, act}, or null for a tool that is not a site action (an
 * agent asked as a tool shows as a call instead). A tool run by the cutting room or the shop
 * stays with that robot: the cutting room reading the outfit reads, it does not dress it.
 */
export function beatForTool(name, by = null) {
  const hit = TOOLS[bareTool(name)];
  if (!hit) return null;
  let [who, act] = hit;
  if (by && by !== who) {
    if (by === "cutter") act = who === "shop" ? "think" : act === "cut" || act === "measure" ? act : "read";
    else if (by === "shop") act = who === "shop" ? act : "read";
    else if (by === "stylist" && who !== "stylist") return { who, act }; // the shop's own robot does its job
    who = by;
  }
  return { who, act };
}

const callKey = (a, b) => [a, b].sort().join("+");

/**
 * The workshop's state, moved by beats and trace events; drawn by drawScene. No DOM.
 *
 * :param opts.now: () -> ms (defaults to performance.now / Date.now).
 * :param opts.hold: How long a job shows before the robot goes back to idle (ms).
 */
export class Director {
  constructor({ now = null, hold = 2600 } = {}) {
    this.now = now || (() => (typeof performance !== "undefined" ? performance.now() : Date.now()));
    this.hold = hold;
    this.robots = {};
    for (const who of Object.keys(SPOTS)) {
      const [x, face] = SPOTS[who].idle;
      this.robots[who] = { act: "idle", x, tx: x, face, until: 0 };
    }
    this.calls = new Map(); // key -> {a, b, since, until}
    this.thinking = null;
    this.line = "The workshop is quiet. Ask for a change and watch the agents work.";
    this.spans = new Map(); // agent span id -> robot
    this.last = "stylist";
    this.changed = 0;
    this.log = []; // the latest lines, newest first
  }

  /** Put a robot to a job: {who, act, line?, holdMs?}. */
  beat({ who, act, line = "", holdMs = 0 }) {
    const r = this.robots[who];
    if (!r) return;
    const spot = SPOTS[who][act] || SPOTS[who].idle;
    r.act = SPOTS[who][act] ? act : "idle";
    r.tx = spot[0];
    r.face = spot[1];
    r.until = act === "idle" ? 0 : this.now() + (holdMs || this.hold);
    this.last = who;
    if (line) this.say(line);
  }

  say(line) {
    this.line = line;
    this.changed++;
    if (this.log[0] !== line) this.log = [line, ...this.log].slice(0, 6);
  }

  /** Join two robots with the tin-can string. */
  ring(a, b, line = "") {
    this.calls.set(callKey(a, b), { a, b, since: this.now(), until: this.now() + 30000 });
    for (const who of [a, b]) if (this.robots[who].act === "idle") this.beat({ who, act: "talk", holdMs: 30000 });
    if (line) this.say(line);
  }

  hangUp(a, b, line = "") {
    this.calls.delete(callKey(a, b));
    for (const who of [a, b]) {
      const r = this.robots[who];
      if (r.act === "talk" && ![...this.calls.values()].some((c) => c.a === who || c.b === who)) this.beat({ who, act: "idle" });
    }
    if (line) this.say(line);
  }

  /** Words for a job: "Cutting room: cutting the pattern." */
  words(who, act) {
    return `${NAMES[who]}: ${(DOING[who] && DOING[who][act]) || "working"}.`;
  }

  /** Read one runtime trace event (the detail of a TraceBus "event"). */
  onTrace(ev) {
    if (!ev || !ev.kind) return;
    const { phase, kind } = ev;
    if (kind === "agent") {
      const who = robotForAgent(ev);
      if (!who) return;
      if (phase === "start") {
        this.spans.set(ev.id, who);
        if (who === "cutter") this.ring("stylist", "cutter", "The assistant rings the cutting room on the tin-can line.");
        if (who === "shop" && !this.calls.has(callKey("stylist", "shop"))) this.ring("stylist", "shop", "The assistant rings The Remnant Room, another website.");
        if (who !== "stylist") this.beat({ who, act: "think" });
      } else if (phase === "end") {
        if (who === "cutter") this.hangUp("stylist", "cutter", ev.status === "error" ? "The cutting room could not finish." : "The cutting room hangs up: the sums are done.");
        if (who === "shop") this.hangUp("stylist", "shop", "The Remnant Room hangs up.");
        if (this.thinking === who) this.thinking = null;
      }
      return;
    }
    if (kind === "remote_call") {
      if (phase === "start") this.ring("stylist", "shop", "The assistant rings The Remnant Room, another website.");
      else if (phase === "end") this.hangUp("stylist", "shop", ev.status === "error" ? "The line to The Remnant Room dropped." : "The Remnant Room answers and hangs up.");
      return;
    }
    if (kind === "tool" && phase === "start") {
      const by = this.spans.get(ev.parent) || null;
      const b = beatForTool(ev.tool, by);
      if (!b) return;
      this.beat({ ...b, line: this.words(b.who, b.act) });
      return;
    }
    if (kind === "tool" && phase === "end" && ev.status === "error") {
      this.say("A step did not work; the chat says why.");
      return;
    }
    if (kind === "model_call") {
      const who = this.spans.get(ev.parent) || this.last || "stylist";
      if (phase === "start") {
        this.thinking = who;
        this.changed++;
      } else if (phase === "end" && this.thinking === who) {
        this.thinking = null;
        this.changed++;
      }
      return;
    }
    if (kind === "consent" && ev.decision === "declined") {
      this.hangUp("stylist", "shop", "You said no, so the line to The Remnant Room stays quiet.");
      return;
    }
    if (kind === "run" && phase === "start") {
      this.thinking = "stylist";
      this.say("The assistant reads your message.");
      return;
    }
    if (kind === "run" && phase === "end") {
      this.thinking = null;
      for (const c of [...this.calls.values()]) this.hangUp(c.a, c.b);
      this.say(ev.status === "error" ? "Something went wrong; the chat says what." : "Done. The agents wait for your next message.");
    }
  }

  /**
   * The no-key walkthrough's steps as beats, one per step ([{at, beat}] with at in ms).
   *
   * :param steps: [{tool, ok}] as the sample walkthrough returns them.
   * :param gap: ms between steps.
   */
  static plan(steps, gap = 900) {
    const out = [];
    for (const s of Array.isArray(steps) ? steps : []) {
      const b = beatForTool(s && s.tool);
      if (!b) continue;
      out.push({ at: out.length * gap, beat: { ...b, line: s.ok === false ? "That step could not be done; the chat says why." : "" } });
    }
    return out;
  }

  /** Move the robots one tick (dt in ms) and end jobs that have run their time. */
  tick(dt) {
    const t = this.now();
    for (const [who, r] of Object.entries(this.robots)) {
      if (r.until && t > r.until) {
        const onCall = [...this.calls.values()].some((c) => c.a === who || c.b === who);
        this.beat({ who, act: onCall ? "talk" : "idle", holdMs: 30000 });
        if (!onCall) r.until = 0;
      }
      const step = Math.max(1, Math.round((dt / 1000) * 40));
      if (r.x < r.tx) r.x = Math.min(r.tx, r.x + step);
      else if (r.x > r.tx) r.x = Math.max(r.tx, r.x - step);
    }
    for (const [k, c] of this.calls) if (t > c.until) this.calls.delete(k);
  }

  /** The labels under the picture: [{who, name, doing}]. */
  labels() {
    return Object.keys(SPOTS).map((who) => {
      const act = this.thinking === who && this.robots[who].act === "idle" ? "think" : this.robots[who].act;
      return { who, name: NAMES[who], doing: DOING[who][act] || DOING[who].idle };
    });
  }
}

// ---------- drawing ----------

function px(ctx, x, y, w, h, c) {
  ctx.fillStyle = SHADES[c];
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function room(ctx) {
  px(ctx, 0, 0, W, FLOOR, 0); // the studio wall
  for (let y = 6; y < FLOOR - 4; y += 10) for (let x = (y / 2) % 8; x < 122; x += 8) px(ctx, x, y, 1, 1, 1);
  px(ctx, 126, 0, W - 126, FLOOR, 1); // the shop next door has its own wall
  for (let x = 126; x < W; x += 6) px(ctx, x, 0, 3, 7, (x / 6) % 2 ? 2 : 0); // its awning
  px(ctx, 126, 7, W - 126, 1, 3);
  px(ctx, 122, 0, 4, FLOOR, 3); // the wall between two websites
  px(ctx, 123, 16, 2, 2, 1); // a hole the string goes through
  px(ctx, 0, FLOOR, W, H - FLOOR, 1); // floor
  px(ctx, 0, FLOOR, W, 1, 3);
  for (let y = FLOOR + 6; y < H; y += 7) for (let x = (y * 3) % 23; x < W; x += 23) px(ctx, x, y, 9, 1, 2);
}

function mannequin(ctx, f, busy) {
  const cx = 14;
  px(ctx, cx - 1, 27, 3, 3, 3); // neck knob
  for (let i = 0; i <= 16; i++) {
    const w = 12 - Math.round(4 * Math.sin((Math.PI * i) / 16));
    px(ctx, cx - (w >> 1) - 1, 30 + i, w + 2, 1, 3);
    px(ctx, cx - (w >> 1), 30 + i, w, 1, busy && (f >> 1) % 2 ? 0 : 2);
  }
  px(ctx, cx, 47, 1, 15, 3);
  px(ctx, cx - 5, 62, 11, 1, 3);
  px(ctx, cx - 6, 63, 2, 3, 3);
  px(ctx, cx + 5, 63, 2, 3, 3);
  if (busy) for (let i = 0; i < 3; i++) if ((f + i) % 3 === 0) px(ctx, cx - 9 + i * 8, 26 + ((f + i * 2) % 6), 1, 1, 3); // sparkle
}

function swatchBoard(ctx, f, busy) {
  px(ctx, 40, 13, 20, 20, 3);
  px(ctx, 41, 14, 18, 18, 0);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const lit = busy && (f >> 1) % 9 === r * 3 + c;
    px(ctx, 42 + c * 6, 15 + r * 6, 4, 4, lit ? 0 : 1 + ((r + c) % 3 === 0 ? 2 : (r + c) % 2));
    if (lit) { px(ctx, 41 + c * 6, 14 + r * 6, 6, 1, 3); px(ctx, 41 + c * 6, 19 + r * 6, 6, 1, 3); }
  }
}

function lamp(ctx) {
  px(ctx, 94, 0, 1, 12, 3);
  px(ctx, 90, 12, 9, 2, 3);
  px(ctx, 88, 14, 13, 2, 2);
}

function table(ctx, f, act) {
  const top = 56;
  px(ctx, 66, top - 1, 54, 1, 0); // pattern paper
  px(ctx, 68, top - 2, 48, 1, 0);
  for (let x = 70; x < 114; x += 3) px(ctx, x, top - 2, 1, 1, 2);
  px(ctx, 64, top, 58, 3, 3);
  px(ctx, 64, top + 3, 58, 2, 2);
  px(ctx, 67, top + 5, 2, FLOOR - top - 5, 3);
  px(ctx, 117, top + 5, 2, FLOOR - top - 5, 3);
  if (act === "cut") {
    const x = 74 + ((f * 2) % 38);
    px(ctx, x, top - 6, 1, 1, 3); px(ctx, x + 1, top - 5, 1, 1, 3); px(ctx, x + 2, top - 4, 1, 1, 3);
    px(ctx, x + 2, top - 6, 1, 1, 3); px(ctx, x, top - 4, 1, 1, 3);
    px(ctx, x - 2, top - 3, 2, 1, 3);
    for (let i = 72; i < x; i += 2) px(ctx, i, top - 1, 1, 1, 3); // the cut so far
  }
  if (act === "measure") {
    const len = 6 + ((f * 3) % 30);
    for (let i = 0; i < len; i += 2) px(ctx, 92 + i, top - 3, 1, 1, i % 6 ? 2 : 3);
  }
}

function shelves(ctx, f, busy) {
  for (const y of [21, 33]) {
    px(ctx, 136, y, 52, 2, 3);
    for (let i = 0; i < 6; i++) {
      const x = 138 + i * 8;
      const shade = (i + y) % 3 === 0 ? 0 : (i + y) % 3 === 1 ? 2 : 0;
      const lift = busy && (f >> 1) % 6 === i && y === 33 ? 1 : 0;
      px(ctx, x, y - 9 - lift, 7, 9, 3);
      px(ctx, x + 1, y - 8 - lift, 5, 7, shade);
      px(ctx, x + 3, y - 5 - lift, 1, 1, 3);
    }
  }
}

function counter(ctx, f, act) {
  px(ctx, 150, 54, 40, 2, 3);
  px(ctx, 151, 56, 38, 10, 2);
  for (let x = 155; x < 189; x += 8) px(ctx, x, 58, 4, 6, 1);
  if (act === "wrap") {
    const h = (f >> 1) % 2;
    px(ctx, 158, 46 + h, 10, 8 - h, 3);
    px(ctx, 159, 47 + h, 8, 6 - h, 0);
    px(ctx, 162, 47 + h, 1, 6 - h, 3);
    px(ctx, 159, 50, 8, 1, 3);
  }
  if (act === "sew") {
    const r = 3 + ((f >> 1) % 2);
    for (let a = 0; a < 12; a++) px(ctx, 182 + Math.round(r * Math.cos((a * Math.PI) / 6)), 49 + Math.round(r * Math.sin((a * Math.PI) / 6)), 1, 1, 3);
  }
}

// Each robot: a box head with a face screen, an antenna, a round body on two wheels. The
// assistant wears a beret, the cutter a tape measure, the shopkeeper an apron.
function robot(ctx, who, r, f, calls, thinking) {
  const x = Math.round(r.x);
  const busy = r.act !== "idle";
  const y = FLOOR - (busy && f % 2 ? 1 : 0);
  // wheels
  px(ctx, x - 5, y - 4, 4, 4, 3); px(ctx, x + 1, y - 4, 4, 4, 3);
  px(ctx, x - 4 + (f % 2), y - 3, 1, 1, 1); px(ctx, x + 2 + (f % 2), y - 3, 1, 1, 1);
  // body
  px(ctx, x - 5, y - 13, 10, 9, 3);
  px(ctx, x - 4, y - 12, 8, 7, 2);
  px(ctx, x - 2, y - 11, 4, 3, 1);
  px(ctx, x - 1, y - 10, 1, 1, f % 4 < 2 ? 0 : 3);
  if (who === "shop") { px(ctx, x - 4, y - 9, 8, 4, 0); px(ctx, x - 1, y - 8, 2, 2, 1); }
  if (who === "cutter") { px(ctx, x - 4, y - 13, 1, 6, 0); px(ctx, x + 3, y - 13, 1, 6, 0); for (let i = 0; i < 6; i += 2) px(ctx, x + 3, y - 13 + i, 1, 1, 3); }
  // neck and head
  px(ctx, x - 1, y - 14, 2, 1, 3);
  px(ctx, x - 5, y - 22, 10, 8, 3);
  px(ctx, x - 4, y - 21, 8, 6, 0);
  const look = r.face === 0 ? 0 : r.face;
  const blink = (f % 23) === 0;
  if (r.face !== 0) {
    px(ctx, x - 3 + look, y - 19, 2, blink ? 1 : 2, 3);
    px(ctx, x + 1 + look, y - 19, 2, blink ? 1 : 2, 3);
    px(ctx, x - 1 + look, y - 16, 2, 1, busy ? 3 : 2);
  } else {
    px(ctx, x - 4, y - 21, 8, 6, 1); // the back of its head: it faces the wall
  }
  // antenna
  px(ctx, x, y - 25, 1, 3, 3);
  px(ctx, x - 1, y - 27, 3, 2, thinking && f % 2 ? 0 : 3);
  if (who === "stylist") { px(ctx, x - 5, y - 24, 9, 2, 3); px(ctx, x - 6, y - 23, 2, 1, 3); }
  // arms
  const call = [...calls.values()].find((c) => c.a === who || c.b === who);
  const side = r.face === 0 ? 1 : r.face;
  const reach = busy && r.act !== "talk" && r.act !== "think";
  if (call) {
    const other = call.a === who ? call.b : call.a;
    const toward = other === "stylist" ? -1 : other === "shop" ? 1 : who === "stylist" ? 1 : -1;
    const cx = x + toward * 7;
    px(ctx, x + toward * 5, y - 15, 2, 4, 3); // arm up
    px(ctx, cx - 1, y - 21, 3, 5, 3); // the tin can at its ear
    px(ctx, cx, y - 20, 1, 3, 1);
    px(ctx, x - toward * 6, y - 12, 1, 5, 3);
  } else if (reach) {
    const wave = f % 2;
    if (r.face === 0) { px(ctx, x - 6, y - 17 - wave, 1, 6, 3); px(ctx, x + 5, y - 17 - (1 - wave), 1, 6, 3); }
    else { px(ctx, x + side * 5, y - 11 - wave, side * 5, 1, 3); px(ctx, x - side * 6, y - 12, 1, 5, 3); }
    if (r.act === "read") { px(ctx, x + side * 8 - 1, y - 16, 5, 6, 3); px(ctx, x + side * 8, y - 15, 3, 4, 0); px(ctx, x + side * 8, y - 13, 3, 1, 2); }
    if (r.act === "swatch") px(ctx, x - 7, y - 20 - wave, 3, 3, 2);
  } else {
    px(ctx, x - 6, y - 12, 1, 5, 3); px(ctx, x + 5, y - 12, 1, 5, 3);
  }
  if (thinking) bubble(ctx, x, y, f);
}

function bubble(ctx, x, y, f) {
  const s = x > 150 ? -1 : 1;
  px(ctx, x + s * 5, y - 29, 2, 2, 3);
  px(ctx, x + s * 8, y - 32, 2, 2, 3);
  const bx = s > 0 ? x + 8 : x - 24;
  px(ctx, bx, y - 42, 16, 8, 3);
  px(ctx, bx + 1, y - 41, 14, 6, 0);
  for (let i = 0; i < 3; i++) px(ctx, bx + 3 + i * 4, y - 39, 2, 2, i <= f % 3 ? 3 : 1);
}

function canAt(r, other) {
  const toward = other === "stylist" ? -1 : other === "shop" ? 1 : r.who === "stylist" ? 1 : -1;
  return [Math.round(r.x) + toward * 7, FLOOR - 19];
}

// The tin-can line: a string that sags between the two cans (over the table when it crosses
// to the shop), with the message running along it.
function strings(ctx, robots, calls, f) {
  for (const c of calls.values()) {
    const [ax, ay] = canAt({ ...robots[c.a], who: c.a }, c.b);
    const [bx, by] = canAt({ ...robots[c.b], who: c.b }, c.a);
    const far = c.a === "shop" || c.b === "shop";
    const mx = (ax + bx) / 2;
    const my = far ? 17 : Math.max(ay, by) + 6;
    const n = Math.max(8, Math.abs(bx - ax));
    const pt = (t) => [(1 - t) * (1 - t) * ax + 2 * (1 - t) * t * mx + t * t * bx, (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * my + t * t * by];
    for (let i = 0; i <= n; i++) { const [x, y] = pt(i / n); px(ctx, x, y, 1, 1, 3); }
    const k = (f % 16) / 16;
    const [qx, qy] = pt((f >> 4) % 2 ? 1 - k : k);
    px(ctx, qx - 1, qy - 1, 3, 3, 3);
    px(ctx, qx, qy, 1, 1, 0);
  }
}

/**
 * Draw the workshop.
 *
 * :param ctx: A 2D context on a W x H canvas.
 * :param d: The Director.
 * :param f: Frame number (the picture moves in steps, about 6 a second).
 */
export function drawScene(ctx, d, f) {
  const R = d.robots;
  room(ctx);
  mannequin(ctx, f, R.stylist.act === "drape");
  swatchBoard(ctx, f, R.stylist.act === "swatch");
  lamp(ctx);
  shelves(ctx, f, R.shop.act === "browse");
  robot(ctx, "cutter", R.cutter, f, d.calls, d.thinking === "cutter");
  table(ctx, f, R.cutter.act);
  robot(ctx, "shop", R.shop, f, d.calls, d.thinking === "shop");
  counter(ctx, f, R.shop.act);
  robot(ctx, "stylist", R.stylist, f, d.calls, d.thinking === "stylist");
  strings(ctx, R, d.calls, f);
}

// ---------- the panel in Ask ----------

const HIDE_ITEM = "szugar-workshop-hidden";
const WIDE_ITEM = "szugar-workshop-wide";

function store(win) {
  try { return win.localStorage; } catch { return null; }
}

/**
 * The workshop panel: the picture, three labels and a line, with Side by side and Hide.
 *
 * :param opts.win, opts.doc: The page.
 */
export class Workshop {
  constructor({ win = globalThis.window, doc = globalThis.document } = {}) {
    this.win = win;
    this.doc = doc;
    this.director = new Director();
    this.root = null;
    this.frame = 0;
    this.raf = 0;
    this.lastT = 0;
    this.trace = null;
    this.timers = [];
    this.onEvent = (e) => this.director.onTrace(e && e.detail);
  }

  /** Build the panel into the Ask section, before #agent-app. Idempotent. */
  mount(section = this.doc.getElementById("assistant")) {
    if (this.root || !section) return this;
    const { doc } = this;
    const box = doc.createElement("section");
    box.className = "workshop";
    box.id = "workshop";
    box.setAttribute("aria-label", "The workshop: what the agents are doing");
    box.innerHTML = `<div class="workshop__bar"><h3 class="workshop__h">The workshop</h3>
<span class="workshop__btns"><button type="button" class="linklike workshop__wide" aria-pressed="false">Side by side</button>
<button type="button" class="linklike workshop__hide" aria-expanded="true" aria-controls="workshop-body">Hide</button></span></div>
<div class="workshop__body" id="workshop-body">
<canvas class="workshop__pic" width="${W}" height="${H}" role="img"></canvas>
<ul class="workshop__who"></ul>
<p class="workshop__line" aria-live="polite"></p>
<p class="workshop__key">Each robot is one agent. When one asks another, a string joins their tin cans. The Remnant Room is another website, behind the wall: it is asked only after you allow it.</p>
<ol class="workshop__log" aria-label="What happened, newest first"></ol></div>`;
    const app = doc.getElementById("agent-app");
    if (app && app.parentNode === section) section.insertBefore(box, app);
    else section.append(box);
    this.root = box;
    this.canvas = box.querySelector("canvas");
    this.ctx = this.canvas.getContext ? this.canvas.getContext("2d") : null;
    this.lineEl = box.querySelector(".workshop__line");
    this.whoEl = box.querySelector(".workshop__who");
    this.logEl = box.querySelector(".workshop__log");
    const hideBtn = box.querySelector(".workshop__hide");
    const wideBtn = box.querySelector(".workshop__wide");
    hideBtn.addEventListener("click", () => this.setHidden(!box.hasAttribute("data-hidden")));
    wideBtn.addEventListener("click", () => this.setWide(section.getAttribute("data-workshop") !== "wide"));
    const s = store(this.win);
    let hidden = false;
    let wide = false;
    // side by side is the first view on a wide screen, until the visitor picks chat only
    let wideSaved = null;
    try { hidden = s ? s.getItem(HIDE_ITEM) === "1" : false; wideSaved = s ? s.getItem(WIDE_ITEM) : null; } catch { /* no storage */ }
    wide = wideSaved === null ? this.roomy() : wideSaved === "1";
    this.setHidden(hidden, false);
    this.setWide(wide, false);
    this.render();
    this.loop();
    return this;
  }

  setHidden(hidden, remember = true) {
    const box = this.root;
    if (!box) return;
    box.toggleAttribute("data-hidden", hidden);
    const btn = box.querySelector(".workshop__hide");
    btn.textContent = hidden ? "Show" : "Hide";
    btn.setAttribute("aria-expanded", String(!hidden));
    box.querySelector(".workshop__body").hidden = hidden;
    if (hidden) this.setWide(false, remember);
    if (remember) { try { store(this.win)?.setItem(HIDE_ITEM, hidden ? "1" : "0"); } catch { /* no storage */ } }
    if (!hidden) this.loop();
  }

  setWide(wide, remember = true) {
    const section = this.root && this.root.parentNode;
    if (!section || !section.setAttribute) return;
    if (wide && this.root.hasAttribute("data-hidden")) this.setHidden(false, remember);
    if (wide) section.setAttribute("data-workshop", "wide");
    else section.removeAttribute("data-workshop");
    const btn = this.root.querySelector(".workshop__wide");
    btn.setAttribute("aria-pressed", String(wide));
    btn.textContent = wide ? "Back to the chat only" : "Side by side";
    if (remember) { try { store(this.win)?.setItem(WIDE_ITEM, wide ? "1" : "0"); } catch { /* no storage */ } }
  }

  /** Watch a runtime TraceBus. Once per bus. */
  watch(trace) {
    if (!trace || trace === this.trace || typeof trace.addEventListener !== "function") return;
    if (this.trace) this.trace.removeEventListener("event", this.onEvent);
    this.trace = trace;
    trace.addEventListener("event", this.onEvent);
  }

  /** Act out the no-key walkthrough's steps. */
  replay(steps, gap = 900) {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    const plan = Director.plan(steps, gap);
    if (!plan.length) return;
    this.director.thinking = null;
    this.director.say("No AI key: the sample plays the agents' steps.");
    for (const { at, beat } of plan) {
      this.timers.push(setTimeout(() => this.director.beat({ ...beat, line: beat.line || this.director.words(beat.who, beat.act) }), at));
    }
    this.timers.push(setTimeout(() => this.director.say("Done. Add an AI key to see the agents call each other for real."), plan.length * gap + 400));
  }

  /** True on a screen wide enough for the picture beside the chat (ask.css's 1024 px). */
  roomy() {
    try { return Boolean(this.win.matchMedia && this.win.matchMedia("(min-width: 1024px)").matches); } catch { return false; }
  }

  calm() {
    try { return Boolean(this.win.matchMedia && this.win.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { return false; }
  }

  loop() {
    if (this.raf || typeof this.win.requestAnimationFrame !== "function") return;
    const step = (t) => {
      this.raf = 0;
      if (!this.root || this.root.hasAttribute("data-hidden")) return;
      const section = this.root.parentNode;
      const shown = !this.doc.hidden && !(section && section.classList && section.classList.contains("ux-sheet") && !section.hasAttribute("data-open"));
      const dt = this.lastT ? Math.min(400, t - this.lastT) : 0;
      if (shown && (!this.lastT || dt >= 160)) {
        this.lastT = t;
        this.director.tick(dt);
        if (!this.calm()) this.frame++;
        this.render();
      } else if (!shown) this.lastT = 0;
      this.raf = this.win.requestAnimationFrame(step);
    };
    this.raf = this.win.requestAnimationFrame(step);
  }

  render() {
    const d = this.director;
    if (this.ctx) drawScene(this.ctx, d, this.frame);
    const labels = d.labels();
    const html = labels.map((l) => `<li data-who="${l.who}"><b>${l.name}</b> <span>${l.doing}</span></li>`).join("");
    if (this.whoEl && this.whoEl.innerHTML !== html) this.whoEl.innerHTML = html;
    if (this.lineEl && this.lineEl.textContent !== d.line) this.lineEl.textContent = d.line;
    if (this.logEl && this.logEl.dataset.n !== String(d.changed)) {
      this.logEl.dataset.n = String(d.changed);
      this.logEl.textContent = "";
      for (const l of d.log.slice(1)) {
        const li = this.doc.createElement("li");
        li.textContent = l;
        this.logEl.append(li);
      }
    }
    if (this.canvas) this.canvas.setAttribute("aria-label", `${labels.map((l) => `${l.name} ${l.doing}`).join("; ")}. ${d.line}`);
  }
}

/**
 * Put the workshop in Ask once the assistant has loaded, and drive it from the live trace and
 * the no-key walkthrough.
 *
 * :return: The Workshop.
 */
export function installWorkshop({ win = globalThis.window, doc = globalThis.document } = {}) {
  const ws = new Workshop({ win, doc });
  win.addEventListener("szugar:ask-ready", (e) => {
    ws.mount();
    const engine = e.detail && e.detail.engine;
    ws.watch((engine && engine.trace) || (win.__nsweb && win.__nsweb.trace));
  });
  win.addEventListener("szugar:ask-walk-start", (e) => ws.replay(e.detail && e.detail.steps, e.detail && e.detail.gap));
  return ws;
}
