// The workshop: a small pixel picture of the agents at work. The chat's button "See your agents
// at work" opens it beside the chat, with who is doing what now and what happened before.
//
// Four robots share one workplace. The assistant (the Studio's front agent) dresses the figure
// at a mannequin and picks colours at a swatch board; the cutting room (the Studio's second
// agent) measures and cuts at the pattern table; the fitting room (its third) finds a seamstress on
// its map and keeps the diary of fittings; across the wall, the shopkeeper of The Remnant
// Room (another website) searches its bolts, matches offcuts to small makes and wraps parcels.
// When one agent asks another, a tin-can telephone string joins the two, with the message
// travelling along it.
//
// It only watches. A live chat drives it from the runtime's trace (window.__nsweb.trace, the
// same events the runtime's own log shows); the no-key walkthrough drives it from its steps
// (the "szugar:ask-walk-start" event from ask-panel.js). Nothing here calls a tool or the model.
// Drawn on a 192 x 88 canvas with colours drawn from the paper patterns and fabric swatches.

export const W = 192;
export const H = 88;
const FLOOR = 66;
// First four colours shade the existing sprites.
const P = Object.freeze({
  ivory:'#fff3da', honey:'#e7b961', oak:'#98502f', ink:'#2e202a',
  paper:'#f5dfbd', sand:'#e7c999', peach:'#e3ae80', pine:'#bd784c', walnut:'#65372e',
  wine:'#792235', cherry:'#b93846', rose:'#d75b55', coral:'#f09278',
  indigo:'#334465', blue:'#456695', sky:'#8ca6c0', glass:'#bcd4d7', cloud:'#fff8e9',
  golden:'#e59226', light:'#ffdc80', ochre:'#b56823', pink:'#efb7aa',
  moss:'#4d6048', leaf:'#7d9269', mint:'#c3d0a6',
});
export const SHADES = Object.freeze(Object.values(P));

export const NAMES = Object.freeze({ stylist: "Assistant", fitter: "Fitting room", cutter: "Cutting room", shop: "The Remnant Room" });

// What each robot is doing, in plain words, for the labels under the picture.
export const DOING = Object.freeze({
  stylist: { idle: "waiting for you", drape: "dressing the figure", swatch: "choosing the colour", read: "reading the outfit", think: "thinking", talk: "on the line" },
  fitter: { idle: "keeping the diary", find: "looking for a seamstress", book: "booking the fitting", read: "reading the outfit", think: "thinking", talk: "on the line" },
  cutter: { idle: "at the table", measure: "measuring the fabric", cut: "cutting the pattern", read: "reading the outfit", think: "working it out", talk: "on the line" },
  shop: { idle: "minding the shop", browse: "searching the bolts", read: "checking the stock", sew: "matching offcuts to makes", wrap: "wrapping a parcel", think: "thinking", talk: "on the line" },
});

// Where each robot stands for each job (x of its middle, and which way it faces: -1 left,
// 1 right, 0 to the wall).
const SPOTS = {
  stylist: { idle: [36, 1], drape: [27, -1], swatch: [49, 0], read: [38, 1], think: [36, 1], talk: [40, 1] },
  fitter: { idle: [65, 1], find: [64, 1], book: [64, 1], read: [64, 1], think: [65, 1], talk: [66, -1] },
  cutter: { idle: [98, -1], measure: [92, 1], cut: [99, 1], read: [98, -1], think: [98, -1], talk: [97, -1] },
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
  restyle: ["stylist", "swatch"],
  set_fabric: ["cutter", "measure"],
  find_seamstress: ["fitter", "find"],
  book_fitting: ["fitter", "book"],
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

/** Which robot an agent span belongs to: stylist, fitter, cutter or shop (null for none). */
export function robotForAgent(ev) {
  const agent = String((ev && ev.agent) || "");
  const network = String((ev && ev.network) || "");
  if (/cutting_room/.test(agent)) return "cutter";
  if (/fitting_room/.test(agent)) return "fitter";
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
    else if (by === "shop" || by === "fitter") act = "read";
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
    this.line = "All quiet. Ask for something and watch who does what.";
    this.spans = new Map(); // agent span id -> robot
    this.last = "stylist";
    this.changed = 0;
    this.log = []; // the latest lines, newest first
    this.ending = ""; // the turn's last line, while a job is still being shown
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
    if (this.log[0] !== line) this.log = [line, ...this.log].slice(0, 12);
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
        if (who === "fitter") this.ring("stylist", "fitter", "The assistant rings the fitting room on the tin-can line.");
        if (who === "shop" && !this.calls.has(callKey("stylist", "shop"))) this.ring("stylist", "shop", "The assistant rings The Remnant Room, another website.");
        if (who !== "stylist") this.beat({ who, act: "think" });
      } else if (phase === "end") {
        if (who === "cutter") this.hangUp("stylist", "cutter", ev.status === "error" ? "The cutting room could not finish." : "The cutting room hangs up: the sums are done.");
        if (who === "fitter") this.hangUp("stylist", "fitter", ev.status === "error" ? "The fitting room could not finish." : "The fitting room hangs up.");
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
      this.ending = "";
      this.say("The assistant reads your message.");
      return;
    }
    if (kind === "run" && phase === "end") {
      this.thinking = null;
      for (const c of [...this.calls.values()]) this.hangUp(c.a, c.b);
      // said once the last job has been shown (tick), so the words and the robots agree
      this.ending = ev.status === "error" ? "Something went wrong; the chat says what." : "Done. The agents wait for your next message.";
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
    if (this.ending && !this.busy()) { this.say(this.ending); this.ending = ""; }
  }

  /** The agents and what each does now: [{who, name, doing, busy}]. */
  labels() {
    return Object.keys(SPOTS).map((who) => {
      const act = this.thinking === who && this.robots[who].act === "idle" ? "think" : this.robots[who].act;
      const call = act === "talk" && [...this.calls.values()].find((c) => c.a === who || c.b === who);
      const doing = call ? `talking to ${NAMES[call.a === who ? call.b : call.a].replace(/^(Assistant|Cutting|Fitting)/, (w) => `the ${w.toLowerCase()}`)}` : DOING[who][act] || DOING[who].idle;
      return { who, name: NAMES[who], doing, busy: act !== "idle" };
    });
  }

  /** True while any agent has something to do. */
  busy() {
    return Boolean(this.thinking) || this.calls.size > 0 || Object.values(this.robots).some((r) => r.act !== "idle");
  }
}

// ---------- drawing ----------

/* Painted on the original 192 × 88 stage. The first four colours also
   serve the little monochrome details in the existing animation. */
const fabric = [P.wine,P.rose,P.light,P.coral,P.indigo,P.honey,P.blue,P.peach,P.cherry];
function px(ctx,x,y,w,h,c) {
  ctx.fillStyle = typeof c==='number' ? SHADES[c] : c;
  ctx.fillRect(Math.round(x),Math.round(y),w,h);
}
function room(ctx) {
  const box=(x,y,w,h,c)=>px(ctx,x,y,w,h,c);
  box(0,0,W,H,P.paper);
  // Dotted pattern paper and a wooden picture rail.
  for(let y=5; y<57; y+=6)for(let x=y%4;x<122;x+=6)box(x,y,1,1,P.sand);
  box(0,0,124,2,P.walnut);box(0,2,124,1,P.pine);box(0,3,124,1,P.honey);
  // A sash window with a view over the roofs.
  box(65,7,23,32,P.walnut);box(66,8,21,30,P.ivory);box(67,9,19,28,P.glass);
  box(67,22,19,15,P.peach);box(67,17,19,6,P.sand);
  box(69,14,7,1,P.ivory);box(71,13,3,1,P.ivory);box(80,16,6,1,P.ivory);
  for (let i=0;i<3;i++){
    const x=67+7*i, y=[23,27,21][i];box(x,y,5,37-y,P.pine);
    box(x+1,y-1,3,1,P.wine);box(x,y,5,1,P.wine);box(x+3,y-3,1,3,P.walnut);
    for(let j=y+2;j<36;j+=4){box(x+1,j,1,2,P.light);box(x+3,j,1,2,P.walnut);}
  }
  box(76,8,1,29,P.ivory);box(66,19,20,1,P.ivory);box(64,38,25,2,P.oak);box(64,38,25,1,P.pine);
  // Veneered panelling.
  box(0,50,123,17,P.pine);box(0,50,123,1,P.walnut);box(0,51,123,1,P.peach);
  for(let i=0;i<123;i+=8){box(i,52,1,12,P.oak);box(i+1,52,1,12,P.peach)}
  box(0,64,126,2,P.walnut);
  // Cone spools, pins and thread above the dress form.
  box(4,17,30,1,P.walnut);box(5,18,28,1,P.pine);box(7,19,2,2,P.oak);box(29,19,2,2,P.oak);
  for(let i=0;i<5;i++){
    const x=5+i*6,ht=4+(i%3);
    box(x,16-ht,5,1,P.walnut);box(x+1,17-ht,3,ht-1,fabric[(i+2)%9]);box(x,16,5,1,P.walnut);box(x+1,17-ht,1,ht-1,P.ivory);
  }
  // The pattern hanging over the cutting table.
  box(103,14,12,17,P.sand);box(102,13,12,17,P.ivory);box(107,12,2,2,P.cherry);
  box(105,17,6,1,P.oak);box(106,18,4,4,P.peach);box(105,22,6,2,P.coral);box(104,24,8,3,P.rose);
  for(let i=0;i<3;i++)box(107,19+i*2,1,1,P.wine);
  // The Remnant Room sits on the other side of a wall.
  box(124,0,68,FLOOR,P.sky);box(126,0,66,FLOOR,P.glass);
  box(126,42,66,24,P.blue);box(126,42,66,1,P.indigo);box(126,43,66,1,P.sky);
  for(let x=127;x<192;x+=6)box(x,44,1,21,P.indigo);
  box(126,64,66,2,P.indigo);
  for(let x=126;x<192;x+=6){
    const c=(x/6)%2?P.wine:P.ivory;
    box(x,0,6,7,c);box(x+1,7,4,1,c);box(x,6,6,1,c===P.wine?P.cherry:P.sand);box(x+1,8,4,1,P.walnut);
  }
  box(122,0,4,FLOOR,P.walnut);box(122,0,1,FLOOR,P.ink);box(125,0,1,FLOOR,P.pine);
  box(123,16,2,2,P.honey);
  // Floorboards, with offset ends and wax highlights.
  box(0,FLOOR,W,H-FLOOR,P.ink);
  for(let j=0;j<3;j++){
    const y=FLOOR+1+7*j;
    box(0,y,W,6,j%2?P.pine:P.peach);box(0,y+6,W,1,P.oak);
    for(let x=(j*17+2)%31;x<W;x+=31){
      box(x,y,1,6,P.oak);box(x+1,y,Math.min(W-x-1,8),1,P.sand);
      if(x+21<W)box(x+14,y+3,7,1,P.pine);
    }
  }
  // Vintage runner under the fitting area.
  box(5,72,48,9,P.wine);box(7,73,44,7,P.rose);box(8,74,42,5,P.cherry);
  for(let x=10;x<50;x+=5){box(x,76,3,1,P.honey);box(x+1,75,1,3,P.honey);}
  for(const x of [3,53])for(let y=72;y<81;y+=2)box(x,y,2,1,P.ivory);
}
function mannequin(ctx,f,busy){
 const b=(...a)=>px(ctx,...a), x=14;
 b(13,25,3,3,P.ink);b(14,25,1,2,P.honey);b(12,28,5,3,P.walnut);
 for(let i=0;i<20;i++){
   const k=i<2?5+i:i<6?7:i<10?6: i<13?5:6+Math.floor((i-13)/2);
   const fabric=busy&&i>=9?P.indigo:P.wine;
   b(x-k,30+i,k*2+1,1,P.ink);b(x-k+1,30+i,k*2-1,1,fabric);
   b(x-k+2,30+i,Math.max(1,Math.floor(k/3)),1,fabric===P.wine?P.cherry:P.blue);
   if(i<5)b(x-3+Math.floor(i*.5),30+i,7-2*Math.floor(i*.5),1,P.peach);
 }
 b(9,40,11,1,P.honey);b(14,40,2,2,P.light);b(14,50,1,13,P.ink);
 b(9,62,11,1,P.ink);b(8,63,2,3,P.ink);b(19,63,2,3,P.ink);
 if(busy)for(let i=0;i<3;i++){
   const a=4+i*10, v=27+((f+i*2)%5);
   if((f+i)%4<2){b(a,v,1,3,P.golden);b(a-1,v+1,3,1,P.golden)}
 }
}
function swatchBoard(ctx,f,busy){
 const b=(...a)=>px(ctx,...a);
 b(39,12,22,22,P.walnut);b(40,13,20,20,P.pine);b(41,14,18,18,P.ivory);
 for(let i=0;i<9;i++){
   const lit=busy&&((f>>1)%9===i),x=42+(i%3)*6,y=15+Math.floor(i/3)*6;
   if(lit)b(x-1,y-1,6,6,P.ink);
   b(x,y,4,4,lit?P.light:fabric[i]);b(x+1,y,2,1,P.peach);
 }
}
function lamp(ctx){
 const b=(...a)=>px(ctx,...a);
 b(94,0,1,10,P.ink);b(93,9,3,2,P.ink);b(91,11,7,2,P.wine);
 b(90,12,9,2,P.cherry);b(89,14,11,1,P.wine);b(88,15,13,1,P.ink);
 b(90,16,9,1,P.honey);b(93,16,3,2,P.light);b(94,17,1,1,P.ivory);
}
function shelves(ctx,f,busy){
 const b=(...a)=>px(ctx,...a);
 for(const y of [22,35]){
   b(133,y,55,2,P.walnut);b(133,y,55,1,P.pine);
   for(let i=0;i<7;i++){
     const x=135+i*7,t=y-9-((busy&&((f>>1)%7===i)&&y===35)?2:0);
     b(x,t,6,9,P.indigo);b(x+1,t,4,8,fabric[(i+(y===35?4:0))%9]);
     b(x+1,t,1,7,P.sand);b(x+2,t+3,3,2,P.ivory);b(x+3,t+4,2,1,P.pine);
   }
 }
}
function table(ctx, f, act) {
  const top = 56;
  px(ctx, 77, top - 1, 43, 1, 0); // pattern paper
  px(ctx, 79, top - 2, 37, 1, 0);
  for (let x = 81; x < 114; x += 3) px(ctx, x, top - 2, 1, 1, 2);
  px(ctx, 75, top, 47, 3, 3);
  px(ctx,75,top+3,47,1,P.pine);px(ctx,75,top+4,47,1,P.walnut);
  px(ctx,76,top,45,1,P.honey);
  // A pair of folded fabric stacks and the pin cushion.
  for(let i=0;i<3;i++){px(ctx,78+i%2,52-i*2,8,2,[P.indigo,P.cherry,P.ivory][i]);}
  px(ctx,110,51,7,3,P.wine);px(ctx,111,50,5,2,P.rose);px(ctx,112,48,1,3,P.ink);px(ctx,115,49,1,2,P.ink);px(ctx,112,47,1,1,P.golden);
  px(ctx, 78, top + 5, 2, FLOOR - top - 5, 3);
  px(ctx, 117, top + 5, 2, FLOOR - top - 5, 3);
  if (act === "cut") {
    const x = 84 + ((f * 2) % 28);
    px(ctx, x, top - 6, 1, 1, 3); px(ctx, x + 1, top - 5, 1, 1, 3); px(ctx, x + 2, top - 4, 1, 1, 3);
    px(ctx, x + 2, top - 6, 1, 1, 3); px(ctx, x, top - 4, 1, 1, 3);
    px(ctx, x - 2, top - 3, 2, 1, 3);
    for (let i = 82; i < x; i += 2) px(ctx, i, top - 1, 1, 1, 3); // the cut so far
  }
  if (act === "measure") {
    const len = 6 + ((f * 3) % 20);
    for (let i = 0; i < len; i += 2) px(ctx, 98 + i, top - 3, 1, 1, i % 6 ? 2 : 3);
  }
}

function counter(ctx, f, act) {
  px(ctx, 150, 54, 40, 2, 3);
  px(ctx, 151, 56, 38, 10, P.indigo);px(ctx,150,54,40,1,P.pine);
  for (let x = 155; x < 189; x += 8) {px(ctx,x-1,57,6,8,P.blue);px(ctx,x+1,58,2,1,P.honey);}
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
// assistant wears a beret, the cutter a tape measure, the shopkeeper an apron, the fitter a headscarf
// and a pin cushion.
function robot(ctx, who, r, f, calls, thinking) {
  const x = Math.round(r.x);
  const busy = r.act !== "idle";
  const y = FLOOR - (busy && f % 2 ? 1 : 0);
  const [paint, shade, light] = { stylist: [P.cherry, P.wine, P.pink], fitter: [P.leaf, P.moss, P.mint], cutter: [P.blue, P.indigo, P.sky], shop: [P.golden, P.ochre, P.light] }[who];
  px(ctx,x-6,FLOOR,13,1,P.walnut);
  // wheels
  px(ctx, x - 5, y - 4, 4, 4, 3); px(ctx, x + 1, y - 4, 4, 4, 3);
  px(ctx, x - 4 + (f % 2), y - 3, 1, 1, 1); px(ctx, x + 2 + (f % 2), y - 3, 1, 1, 1);
  // body
  px(ctx, x - 5, y - 13, 10, 9, 3);
  px(ctx,x-4,y-12,8,7,paint);px(ctx,x-4,y-6,8,1,shade);px(ctx,x-4,y-12,1,6,light);
  px(ctx,x-2,y-11,4,3,shade);
  px(ctx, x - 1, y - 10, 1, 1, f % 4 < 2 ? 0 : 3);
  if (who === "shop") { px(ctx, x - 4, y - 9, 8, 4, 0); px(ctx, x - 1, y - 8, 2, 2, 1); }
  if (who === "cutter") { px(ctx, x - 4, y - 13, 1, 6, 0); px(ctx, x + 3, y - 13, 1, 6, 0); for (let i = 0; i < 6; i += 2) px(ctx, x + 3, y - 13 + i, 1, 1, 3); }
  // neck and head
  px(ctx, x - 1, y - 14, 2, 1, 3);
  px(ctx, x - 5, y - 22, 10, 8, 3);
  px(ctx,x-6,y-21,12,6,P.ink);px(ctx,x-5,y-21,10,6,paint);
  px(ctx,x-4,y-21,8,6,P.cloud);px(ctx,x-4,y-21,8,1,light);
  px(ctx,x-4,y-23,8,1,P.ink);px(ctx,x-3,y-22,6,1,paint);
  const look = r.face === 0 ? 0 : r.face;
  const blink = (f % 23) === 0;
  if (r.face !== 0) {
    px(ctx, x - 3 + look, y - 19, 2, blink ? 1 : 2, 3);
    px(ctx, x + 1 + look, y - 19, 2, blink ? 1 : 2, 3);
    px(ctx, x - 1 + look, y - 16, 2, 1, busy ? 3 : 2);
  } else {
    px(ctx,x-4,y-21,8,6,paint);px(ctx,x-2,y-19,4,2,shade); // the back of its head: it faces the wall
  }
  // antenna
  px(ctx, x, y - 25, 1, 3, 3);
  px(ctx,x-1,y-27,3,2,thinking&&f%2?P.ink:paint);px(ctx,x-1,y-27,1,1,P.ivory);
  if (who === "stylist") { px(ctx,x-6,y-24,10,2,P.wine);px(ctx,x-4,y-25,7,2,P.cherry);px(ctx,x-1,y-26,1,1,P.ink); }
  if (who === "fitter") { px(ctx,x-6,y-23,12,2,P.wine);px(ctx,x-5,y-24,10,1,P.rose);px(ctx,x-4,y-23,1,1,P.ivory);px(ctx,x-1,y-23,1,1,P.ivory);px(ctx,x+2,y-23,1,1,P.ivory);px(ctx,x-8,y-22,2,2,P.rose);px(ctx,x-8,y-20,1,2,P.wine); }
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
    // the fitter's map of seamstresses, with the pin that hops to the closest, and its diary
    if (r.act === "find") {
      px(ctx, x + 6, y - 19, 11, 9, P.ink); px(ctx, x + 7, y - 18, 9, 7, P.ivory); px(ctx, x + 8, y - 17, 3, 3, P.mint); px(ctx, x + 11, y - 15, 4, 3, P.mint); px(ctx, x + 10, y - 18, 1, 7, P.glass);
      const [ax, ay] = [[8, -16], [13, -14], [11, -17], [14, -17]][(f >> 2) % 4];
      px(ctx, x + ax, y + ay, 2, 2, P.cherry);
    }
    if (r.act === "book") {
      px(ctx, x + 6, y - 18, 10, 8, P.wine); px(ctx, x + 7, y - 17, 8, 6, P.cloud); px(ctx, x + 11, y - 17, 1, 6, P.sand);
      for (let i = 0; i < 2; i++) { px(ctx, x + 8, y - 16 + i * 2, 2, 1, P.pine); px(ctx, x + 12, y - 16 + i * 2, 2, 1, P.pine); }
      if (f % 6 > 1) { px(ctx, x + 12, y - 13, 1, 1, P.moss); px(ctx, x + 13, y - 12, 1, 1, P.moss); px(ctx, x + 14, y - 14, 1, 2, P.moss); }
    }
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
    px(ctx,qx,qy,1,1,P.light);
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
  robot(ctx, "fitter", R.fitter, f, d.calls, d.thinking === "fitter");
  robot(ctx, "shop", R.shop, f, d.calls, d.thinking === "shop");
  counter(ctx, f, R.shop.act);
  robot(ctx, "stylist", R.stylist, f, d.calls, d.thinking === "stylist");
  strings(ctx, R, d.calls, f);
}

// ---------- the panel in Ask ----------

/**
 * The workshop's scale and width in grid pixels for a phone: the whole room, W wide, as big as the space
 * allows and on whole screen pixels where that costs less than a quarter of the size. Upright the picture
 * is as wide as the screen; sideways it stands beside the words, so its height has a limit too.
 */
export function roomFit(width, dpr = 1, height = Infinity) {
  const d = dpr > 0 ? dpr : 1, most = Math.min(width / W, height / ROOM_HIGH), sharp = Math.floor(most * d) / d;
  const scale = sharp >= most * 0.75 ? sharp : most;
  return { scale, wide: Math.max(W, Math.ceil(width / scale - 1e-6)) };
}
/** Grid pixels from the floor's front edge to the top of the shop's sign, the least that shows the room whole. */
export const ROOM_HIGH = 98;

/**
 * What stands around the workshop when the picture is wider or taller than its 192 x 88: the pattern
 * paper up to the ceiling, a rail of finished clothes on the left, the shop's front and its rolls of
 * cloth on the right, and the floor to the bottom edge. drawScene paints the middle over it.
 *
 * :param view: {left, top, wide, high} in the scene's own pixels; left and top are negative
 */
export function drawAround(ctx, { left, top, wide, high }) {
  const b = (...a) => px(ctx, ...a);
  const right = left + wide, bottom = top + high;
  // the wall, its dots in step with the ones inside
  b(left, top, 124 - left, FLOOR - top, P.paper);
  for (let y = 5 - 6 * Math.ceil((5 - top) / 6); y < 57; y += 6) for (let x = (((y % 4) + 4) % 4) - 6 * Math.ceil((8 - left) / 6); x < 122; x += 6) if (x >= left) b(x, y, 1, 1, P.sand);
  b(left, 0, -left, 2, P.walnut); b(left, 2, -left, 1, P.pine); b(left, 3, -left, 1, P.honey);
  b(left, 50, -left, 17, P.pine); b(left, 50, -left, 1, P.walnut); b(left, 51, -left, 1, P.peach);
  for (let x = -8; x > left - 8; x -= 8) { b(x, 52, 1, 12, P.oak); b(x + 1, 52, 1, 12, P.peach); }
  b(left, 64, -left, 2, P.walnut);
  b(94, top, 1, -top, P.ink); // the lamp's cord
  // pattern rolls and boxes along the picture rail
  for (const [x, w, h, c] of [[99, 4, 13, P.sand], [104, 3, 16, P.ivory], [108, 4, 11, P.peach], [113, 7, 8, P.wine]]) {
    b(x, -h, w, h, P.walnut); b(x + 1, 1 - h, w - 2, h - 1, c); b(x + 1, 1 - h, 1, h - 1, P.ivory);
  }
  b(113, -9, 7, 2, P.ink); b(114, -8, 5, 1, P.cherry);
  // the rail of finished clothes
  for (let end = -5; end > left + 6; end -= 46) {
    const start = Math.max(left - 4, end - 38);
    b(start, 14, end - start, 1, P.ink); b(start, 15, end - start, 1, P.honey);
    b(end - 1, 14, 1, 51, P.ink); b(start + 1, 14, 1, 51, P.ink); b(end - 3, 64, 5, 2, P.ink); b(start - 1, 64, 5, 2, P.ink);
    let i = 0;
    for (let x = end - 9; x > start + 4; x -= 8, i++) garment(b, x, i);
  }
  // the shop's front: tiles, its name board, then the window, the panels and the awning
  b(122, top, right - 122, -top, P.indigo);
  for (let y = top - (((top % 5) + 5) % 5), k = 0; y < -13; y += 5, k++) {
    b(126, y, right - 126, 1, P.ink);
    for (let x = 126 + (k % 2) * 5; x < right; x += 10) b(x, y, 1, 5, P.ink);
  }
  b(122, top, 4, -top, P.walnut); b(122, top, 1, -top, P.ink); b(125, top, 1, -top, P.pine);
  b(126, -14, right - 126, 14, P.ink); b(126, -13, right - 126, 12, P.walnut); b(126, -13, right - 126, 1, P.pine); b(126, -2, right - 126, 1, P.oak);
  if (right > W) {
    const w = right - W;
    b(W, 0, w, FLOOR, P.glass); b(W, 42, w, 24, P.blue); b(W, 42, w, 1, P.indigo); b(W, 43, w, 1, P.sky);
    for (let x = 193; x < right; x += 6) b(x, 44, 1, 21, P.indigo);
    b(W, 64, w, 2, P.indigo);
    for (let x = W; x < right; x += 6) {
      const c = (x / 6) % 2 ? P.wine : P.ivory;
      b(x, 0, 6, 7, c); b(x + 1, 7, 4, 1, c); b(x, 6, 6, 1, c === P.wine ? P.cherry : P.sand); b(x + 1, 8, 4, 1, P.walnut);
    }
    // rolls of cloth on end
    for (let x = 194, i = 0; x < right; x += 7, i++) {
      const t = 26 + ((i * 7) % 11);
      b(x, t, 6, FLOOR - t, P.ink); b(x + 1, t + 1, 4, FLOOR - t - 2, fabric[(i * 4 + 1) % 9]); b(x + 1, t + 1, 1, FLOOR - t - 2, P.sand); b(x + 2, t, 2, 1, P.honey);
    }
  }
  // the floor
  b(left, FLOOR, wide, bottom - FLOOR, P.ink);
  for (let j = 0; FLOOR + 1 + 7 * j < bottom; j++) {
    const y = FLOOR + 1 + 7 * j;
    b(left, y, wide, 6, j % 2 ? P.pine : P.peach); b(left, y + 6, wide, 1, P.oak);
    for (let x = ((j * 17 + 2) % 31) - 31 * Math.ceil((40 - left) / 31); x < right; x += 31) { b(x, y, 1, 6, P.oak); b(x + 1, y, 8, 1, P.sand); b(x + 14, y + 3, 7, 1, P.pine); }
  }
}
/** One finished piece on the rail: a top, a skirt or trousers, on its hanger. */
function garment(b, x, i) {
  const c = fabric[(i * 2 + 4) % 9], kind = i % 3;
  b(x, 12, 1, 3, P.ink); b(x - 2, 16, 5, 1, P.walnut);
  if (kind === 0) { b(x - 4, 17, 9, 14, P.ink); b(x - 3, 18, 7, 12, c); b(x - 1, 17, 3, 3, P.paper); b(x - 3, 18, 1, 12, P.sand); }
  if (kind === 1) { for (let k = 0; k < 22; k++) { const r = 2 + Math.floor(k / 9); b(x - r - 1, 17 + k, 2 * r + 3, 1, P.ink); b(x - r, 17 + k, 2 * r + 1, 1, c); b(x - r, 17 + k, 1, 1, P.sand); } b(x - 5, 39, 11, 1, P.ink); }
  if (kind === 2) { b(x - 4, 17, 8, 34, P.ink); b(x - 3, 18, 6, 32, c); b(x, 26, 1, 24, P.ink); b(x - 3, 18, 1, 32, P.sand); }
}

const OPEN_ITEM = "szugar-agents-open";

function store(win) {
  try { return win.localStorage; } catch { return null; }
}

/**
 * The agents' panel: closed until the visitor presses "See your agents at work" on the chat. It
 * opens at the right of the chat (over it on a small screen) with the picture, what is happening
 * now, what each agent is doing and what happened before.
 *
 * :param opts.win, opts.doc: The page.
 */
export class Workshop {
  constructor({ win = globalThis.window, doc = globalThis.document } = {}) {
    this.win = win;
    this.doc = doc;
    this.director = new Director();
    this.root = null;
    this.open = false;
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
    box.setAttribute("aria-label", "Your agents at work");
    box.innerHTML = `<div class="workshop__bar"><h3 class="workshop__h" tabindex="-1">Your agents at work</h3>
<button type="button" class="workshop__close" aria-label="Close your agents at work">Close</button></div>
<canvas class="workshop__pic" width="${W}" height="${H}" role="img"></canvas>
<p class="workshop__now">Now</p>
<p class="workshop__line" aria-live="polite"></p>
<ul class="workshop__who"></ul>
<div class="workshop__past"><h4>Before that</h4><ol class="workshop__log" aria-label="What happened, newest first"></ol></div>
<p class="workshop__key">Each robot is one agent. When one asks another, a string joins their tin cans. The Remnant Room is another website: it is asked only after you allow it.</p>`;
    const app = doc.getElementById("agent-app");
    if (app && app.parentNode === section) section.insertBefore(box, app);
    else section.append(box);
    this.root = box;
    this.canvas = box.querySelector("canvas");
    this.ctx = this.canvas.getContext ? this.canvas.getContext("2d") : null;
    this.lineEl = box.querySelector(".workshop__line");
    this.whoEl = box.querySelector(".workshop__who");
    this.logEl = box.querySelector(".workshop__log");
    this.pastEl = box.querySelector(".workshop__past");
    this.btn = doc.getElementById("agents-open");
    if (this.btn) {
      this.btn.hidden = false;
      this.btn.addEventListener("click", () => this.setOpen(!this.open, { focus: true }));
    }
    box.querySelector(".workshop__close").addEventListener("click", () => this.setOpen(false, { focus: true }));
    // Esc in the panel closes the panel, before the chat's own Esc hears it
    this.win.addEventListener?.("keydown", (e) => {
      if (e.key !== "Escape" || !this.open || !box.contains(doc.activeElement)) return;
      e.stopImmediatePropagation();
      this.setOpen(false, { focus: true });
    }, true);
    // a visitor who left it open finds it open again, where it stands beside the chat
    let open = false;
    try { open = this.roomy() && store(this.win)?.getItem(OPEN_ITEM) === "1"; } catch { /* no storage */ }
    this.setOpen(open, { remember: false });
    this.render();
    this.loop();
    return this;
  }

  /** Open or close the panel. focus: move to its heading, or back to the button. */
  setOpen(open, { focus = false, remember = true } = {}) {
    if (!this.root) return;
    this.open = open;
    this.root.hidden = !open;
    this.doc.documentElement?.toggleAttribute?.("data-agents", open);
    this.btn?.setAttribute("aria-expanded", String(open));
    if (remember) { try { store(this.win)?.setItem(OPEN_ITEM, open ? "1" : "0"); } catch { /* no storage */ } }
    if (focus) (open ? this.root.querySelector(".workshop__h") : this.btn)?.focus?.({ preventScroll: true });
    if (open) this.render();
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

  /** True on a screen wide enough for the panel beside the chat (fitting.css's 1200 px). */
  roomy() {
    try { return Boolean(this.win.matchMedia && this.win.matchMedia("(min-width: 1200px)").matches); } catch { return false; }
  }

  calm() {
    try { return Boolean(this.win.matchMedia && this.win.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { return false; }
  }

  loop() {
    if (this.raf || typeof this.win.requestAnimationFrame !== "function") return;
    const step = (t) => {
      this.raf = 0;
      if (!this.root) return;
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
    const busy = d.busy();
    this.btn?.toggleAttribute("data-busy", busy); // the button's dot beats while an agent works
    if (!this.open) return;
    if (this.ctx) drawScene(this.ctx, d, this.frame);
    this.root.toggleAttribute("data-busy", busy);
    const labels = d.labels();
    const html = labels.map((l) => `<li data-who="${l.who}"${l.busy ? " data-busy" : ""}><b>${l.name}</b> <span>${l.doing}</span></li>`).join("");
    if (this.whoEl && this.whoEl.innerHTML !== html) this.whoEl.innerHTML = html;
    // while the chat's permission card waits, nothing has been sent yet: say whose turn it is
    const asks = this.doc.querySelector?.("#agent-app .ns-consent-actions button");
    const line = asks ? "Waiting for you: the assistant wants to ask The Remnant Room. Allow or decline in the chat." : d.line;
    if (this.lineEl && this.lineEl.textContent !== line) this.lineEl.textContent = line;
    if (this.logEl && this.logEl.dataset.n !== String(d.changed)) {
      this.logEl.dataset.n = String(d.changed);
      this.logEl.textContent = "";
      const past = d.log.filter((l, i) => i > 0 || l !== d.line);
      for (const l of past) {
        const li = this.doc.createElement("li");
        li.textContent = l;
        this.logEl.append(li);
      }
      if (this.pastEl) this.pastEl.hidden = !past.length;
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
