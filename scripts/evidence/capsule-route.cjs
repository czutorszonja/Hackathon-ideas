#!/usr/bin/env node
// Presses the By hand controls, which left the site on 25 December 2026 (docs/PROGRESS.md D17): run it from a checkout of 19b9caa or earlier.
// The 90-second capsule demo (BUILD-CAPSULE §1.8), run in a real browser frame by frame at 1440 x 900
// and 390 x 844, with a timed schedule, the garment label checked at every step, console errors and
// sideways scroll recorded. Two ways to answer the assistant turns:
//
//   --mode nokey     the prepared example (studio/samples/capsule-walkthrough.json): the sentences are
//                    typed into the brief ("Describe a change") with no AI provider; the look is saved
//                    by typing "save it as Weekend".
//   --mode scripted  the live assistant runtime with a SCRIPTED MODEL: the tab is given a provider at
//                    https://relay.invalid (never contacted; every request is answered here), the
//                    sentences go through the Ask sheet to the Studio's real front agent (its real
//                    instructions and tool schemas), and each model call is answered with the next
//                    call of the plan below; the tools run in the page as they would for a real model.
//                    The model's answers are canned, not generated: this proves the site side (tools,
//                    two separate calls, the stage between them), not a model's judgement. Saved by
//                    hand with Save look (BUILD-CAPSULE §1.9 #10). A third turn, after the saved look is
//                    reopened, crosses to the second site: "How much Ink and Pearl crepe do I need, and
//                    could The Remnant Room supply it?" -> website_get_studio_state -> the remnant_room
//                    partner tool (its consent card is allowed here; The Remnant Room's own network then
//                    runs in this browser, its model calls answered by the same scripted model, and its
//                    check_stock runs through the shop's bridge) -> a reply with the metres and the
//                    shop link.
//
//   node scripts/evidence/capsule-route.cjs --mode nokey|scripted [--sizes 1440,390] [--out docs/archive/hero/demo]
//        [--tree <checkout>] [--live] [--video <dir>] [--no-pace] [--no-frames]
//
// The run follows the §1.8 clock (--no-pace: as fast as the page answers). --no-frames is a timing run:
// the same steps and checks without screenshots (a screenshot of a live WebGL stage takes seconds in
// software rendering), written to route-<size>-timing.json.
//
// Writes <out>/<mode>/<NN>-<step>-<size>.jpg, <out>/<mode>/route-<size>.json (times, labels, calls,
// errors) and, in scripted mode, <out>/scripted/model-calls-<size>.md (what each model request held and
// what the scripted model answered). Exit code 1 when a label is wrong or the page logs an error.
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const opt = L.args();
const MODE = opt.mode || 'nokey';
if (!['nokey', 'scripted'].includes(MODE)) throw new Error('--mode nokey|scripted');
const SIZES = String(opt.sizes || '1440,390').split(',');
const OUT = path.resolve(opt.out || path.join(L.ROOT, 'docs/archive/hero/demo'), MODE);
const PACE = !opt['no-pace'];
const FRAMES = !opt['no-frames']; // --no-frames: a timing run (no screenshots, nothing written but route-<size>-timing.json)
const STUDIO = L.SITES.studio.origin;

// The two assistant sentences of §1.8 (K11) and what the scripted model answers to each, call by call.
const ASK_SWAP = 'Swap the skirt for trousers.';
const ASK_WIDE = 'Make these wide-leg trousers.';
const ASK_CLOTH = 'How much Ink and Pearl crepe do I need, and could The Remnant Room supply it?';
const PLAN = {
  [ASK_SWAP]: {
    calls: [['get_studio_state', {}], ['change_outfit', { do: 'remove', piece: 'n-mini' }], ['change_outfit', { do: 'attach', piece: 'n-shorts' }], ['change_outfit', { do: 'attach', piece: 'n-trouser' }]],
    reply: 'Done: I unzipped the mini (its midi length came off with it), zipped on the Ink shorts and then the slim ankle legs. With the Ink top and sleeves it reads as a long-sleeve jumpsuit.',
  },
  [ASK_WIDE]: {
    calls: [['get_studio_state', {}], ['change_outfit', { do: 'remove', piece: 'n-trouser' }], ['change_outfit', { do: 'attach', piece: 'n-wide' }]],
    reply: 'Same shorts, new legs: I unzipped the slim ankle legs and zipped on the wide legs.',
  },
  // the cross-site turn: the partner request and the reply are written from the tool results (cloth* below)
  [ASK_CLOTH]: {
    calls: [['get_studio_state', {}], ['remnant_room', (results) => ({ request: clothRequest(clothNeed(results[0])) })]],
    reply: (results) => clothReply(clothNeed(results[0]), results[1]),
  },
};

// ---------- the cross-site turn: what the scripted models say, from the real tool results ----------
const jsonOf = (text) => { try { const r = JSON.parse(text); return r && Object.prototype.hasOwnProperty.call(r, 'result') ? r.result : r; } catch { return null; } };
// The shop's name for each capsule colour. The Studio's state names a face by its colour's own name,
// and its Ink face is the colour id black, named "Black" there (the page shows it as Ink).
const SHOP_COLOUR = { black: 'Ink', ink: 'Ink', pearl: 'Pearl', caramel: 'Camel', camel: 'Camel', oxblood: 'Oxblood' };
/** Metres of each capsule colour in the look (get_studio_state fabric.perFace) and the shop link (pageFacts). */
function clothNeed(stateText) {
  const st = jsonOf(stateText) || {};
  const faces = (st.fabric && st.fabric.perFace) || [];
  const by = {};
  for (const f of faces) {
    const raw = String(f.colour || f.cloth || '').replace(/^wool crepe,?\s*/i, '').replace(/\s*crepe$/i, '').trim();
    const name = SHOP_COLOUR[raw.toLowerCase()] || raw;
    if (name && typeof f.metres === 'number') by[name] = +((by[name] || 0) + f.metres).toFixed(1);
  }
  const shop = (st.pageFacts && st.pageFacts.fabricShop) || {};
  return { by, width: (st.fabric && st.fabric.widthCm) || 150, shopName: shop.name || 'The Remnant Room', shopUrl: shop.url || '' };
}
const clothList = (by) => Object.entries(by).map(([c, m]) => `${m} m ${c}`).join(' + ');
const clothRequest = (need) => `${clothList(need.by)} wool crepe, ${need.width} cm wide: in stock, and the price?`;
function clothReply(need, partnerText) {
  const r = jsonOf(partnerText);
  const said = typeof r === 'string' ? r : (r && (r.text || r.answer || r.response)) || String(partnerText || '');
  const parts = Object.entries(need.by).map(([c, m]) => `${m} m of ${c}`);
  return `For this look you need ${parts.join(' and ')} (${need.width} cm wide). ${need.shopName} says: ${said.replace(/\s+/g, ' ').trim().slice(0, 260)} You can add it to your bag there: ${need.shopUrl}`;
}
/** The Remnant Room's own front agent (called as a partner): check each colour, then answer from the checks. */
function partnerAnswer(msgs, tools, info) {
  let u = msgs.length - 1;
  while (u >= 0 && msgs[u].role !== 'user') u--;
  const asked = u >= 0 ? textOf(msgs[u]) : '';
  const want = [...asked.matchAll(/(\d+(?:\.\d+)?) m (Ink|Pearl|Camel|Oxblood)/gi)].map((m) => ({ metres: +m[1], colourId: m[2].toLowerCase() }));
  const results = msgs.slice(u + 1).filter((m) => m.role === 'tool').map(textOf);
  const tool = tools.find((t) => t.endsWith('check_stock'));
  if (tool && results.length < want.length) {
    const w = want[results.length];
    return { info, content: '', calls: [{ id: `call_${Date.now().toString(36)}_p${results.length}`, name: tool, args: { fabricId: w.colourId === 'oxblood' ? 'oxblood-crepe' : 'wool-crepe', colourId: w.colourId, metres: w.metres } }] };
  }
  const lines = results.map(jsonOf).filter((x) => x && x.ok).map((x) => `${x.fabricName} in ${x.colourName}: ${x.metres} m ${x.available ? 'in stock' : 'not in stock'} (${x.inStockMetres} m on the roll), ${x.price} at ${x.pricePerMetre} a metre.`);
  return { info, content: lines.length ? lines.join(' ') : 'I could not check the stock.', calls: [] };
}

// §1.8: [start second, step id, what the step does, the garment label after it]
const STEPS = [
  [0, 'home', 'Home: the headline, the hero loop and the 6 x 8 garment grid', null],
  [6, 'try-sample', 'Tap Try the sample', 'Tee + mini'],
  [14, 'long-sleeves', 'Attach Long sleeves (shelf, Sleeves row)', 'Long-sleeve top + mini'],
  [20, 'midi', 'Attach Midi length (shelf, Skirt lengths row)', 'Long-sleeve top + midi skirt'],
  [26, 'reverse-top', 'Reverse the crew top to Ink (Pieces in this look)', 'Long-sleeve top + midi skirt'],
  [29, 'reverse-sleeves', 'Reverse the sleeves to Ink: the dress', 'Long-sleeve midi dress'],
  [33, 'apart', 'Pieces apart', '4 pieces'],
  [37, 'apart-closed', 'Pieces apart again: closed', 'Long-sleeve midi dress'],
  [38, 'ask-swap', `Ask: "${ASK_SWAP}"`, 'Long-sleeve jumpsuit'],
  [55, 'ask-wide', `Ask: "${ASK_WIDE}"`, 'Long-sleeve wide-leg jumpsuit'],
  [72, 'save', MODE === 'nokey' ? 'Save it as "Weekend" (typed: save it as Weekend)' : 'Save look (by hand; saved under the garment name)', 'Long-sleeve wide-leg jumpsuit'],
  [78, 'new-tab', 'Open the Studio in a new tab (a fresh Create: Tee + mini; saved looks stay in this browser)', 'Tee + mini'],
  [82, 'your-looks', 'Open Your looks', 'Tee + mini'],
  [86, 'reopen', 'Reopen the saved look: the same pieces and faces return', 'Long-sleeve wide-leg jumpsuit'],
  // scripted mode only: the cross-site beat, after the 90-second route
  ...(MODE === 'scripted' ? [[92, 'ask-cloth', `Ask: "${ASK_CLOTH}" (consent card, then The Remnant Room)`, 'Long-sleeve wide-leg jumpsuit']] : []),
];
const SAVED_NAME = MODE === 'nokey' ? 'Weekend' : 'Long-sleeve wide-leg jumpsuit';

// ---------- the scripted model ----------
function sse(model, { content, calls }) {
  const base = { id: `scripted-${Date.now()}`, object: 'chat.completion.chunk', created: Math.floor(Date.now() / 1000), model };
  const chunks = [];
  if (content) chunks.push({ ...base, choices: [{ index: 0, delta: { role: 'assistant', content } }] });
  calls.forEach((c, i) => chunks.push({ ...base, choices: [{ index: 0, delta: { ...(chunks.length ? {} : { role: 'assistant' }), tool_calls: [{ index: i, id: c.id, type: 'function', function: { name: c.name, arguments: JSON.stringify(c.args) } }] } }] }));
  chunks.push({ ...base, choices: [{ index: 0, delta: {}, finish_reason: calls.length ? 'tool_calls' : 'stop' }] });
  return chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join('') + 'data: [DONE]\n\n';
}
const textOf = (m) => (typeof m.content === 'string' ? m.content : Array.isArray(m.content) ? m.content.map((p) => p.text || '').join('') : '');

/** One line for a tool result: its status and the site's own message (or what it returned). */
function resultLine(text) {
  if (!text) return '';
  let r;
  try { r = JSON.parse(text); } catch { return text.slice(0, 200); }
  const res = r && Object.prototype.hasOwnProperty.call(r, 'result') ? r.result : r;
  const action = r && r.action ? String(r.action).split('#').pop() : '';
  const what = res && typeof res === 'object' ? (res.message || (res.look && res.look.name ? `look: ${res.look.name}` : `${Object.keys(res).slice(0, 6).join(', ')}`)) : String(res);
  return `${action}${r && r.status ? ` ${r.status}` : ''}: ${String(what).slice(0, 160)}`;
}

/** True when a tool result says the action failed or the site refused it (top level only). */
function refused(text) {
  let r;
  try { r = JSON.parse(text); } catch { return /^(Error|Skipped)/.test(text.trim()); }
  if (r && r.status && r.status !== 'succeeded') return true;
  const res = r && Object.prototype.hasOwnProperty.call(r, 'result') ? r.result : r;
  return !!(res && typeof res === 'object' && res.ok === false);
}

/** The scripted model: the next call of the plan for the visitor's last message, or the reply. */
function scriptedAnswer(body) {
  const msgs = body.messages || [];
  const tools = (body.tools || []).map((t) => t.function && t.function.name).filter(Boolean);
  let u = msgs.length - 1;
  while (u >= 0 && msgs[u].role !== 'user') u--;
  const said = u >= 0 ? textOf(msgs[u]).trim() : '';
  const key = Object.keys(PLAN).find((k) => said.includes(k));
  const results = msgs.slice(u + 1).filter((m) => m.role === 'tool');
  const last = results.length ? textOf(results[results.length - 1]) : '';
  const info = { said, tools: tools.length, system: textOf(msgs[0] || {}).length, chars: JSON.stringify(msgs).length, lastResult: resultLine(last) };
  // The Remnant Room's agent, run in this browser as the Studio's partner: it offers the shop's tools, not the Studio's
  if (!tools.some((t) => t.endsWith('get_studio_state')) && tools.some((t) => t.endsWith('check_stock'))) return partnerAnswer(msgs, tools, { ...info, agent: 'remnant_room' });
  if (!key) return { info, content: 'The scripted model has no plan for this message.', calls: [] };
  // a refused call ends the turn with the site's own words (a real model would say what went wrong)
  if (last && refused(last)) return { info, content: `That did not work: ${last.slice(0, 300)}`, calls: [] };
  const step = results.length;
  const plan = PLAN[key];
  const texts = results.map(textOf);
  if (step >= plan.calls.length) return { info, content: typeof plan.reply === 'function' ? plan.reply(texts) : plan.reply, calls: [] };
  const [name, argsOf] = plan.calls[step];
  const a = typeof argsOf === 'function' ? argsOf(texts) : argsOf;
  const tool = tools.find((t) => t === `website_${name}`) || tools.find((t) => t.endsWith(name));
  if (!tool) return { info, content: `The scripted model found no ${name} tool in the request.`, calls: [] };
  return { info, content: '', calls: [{ id: `call_${Date.now().toString(36)}_${step}`, name: tool, args: a }] };
}

// ---------- one run at one size ----------
async function run(browser, size) {
  const tag = L.SIZES[size].tag;
  const log = { mode: MODE, size: tag, startedAt: new Date().toISOString(), steps: [], modelCalls: [], errors: [], missing: [], sideways: [] };
  let page = null;
  let onModelCall = null; // (n, call) => Promise, set while a turn runs (the frame between remove and attach)
  const extraRoute = MODE === 'scripted' ? async (route, url) => {
    if (!url.startsWith('https://relay.invalid/')) return false;
    const req = route.request();
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS' };
    if (req.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers: cors }); return true; }
    if (!/\/chat\/completions$/.test(new URL(url).pathname)) { await route.fulfill({ status: 404, headers: cors, body: 'not found' }); return true; }
    let body = {};
    try { body = JSON.parse(req.postData() || '{}'); } catch { /* empty */ }
    const a = scriptedAnswer(body);
    const n = log.modelCalls.length + 1;
    const rec = { n, t: +(((Date.now() - t0) / 1000).toFixed(1)), ...a.info, answer: a.calls.length ? a.calls.map((c) => `${c.name} ${JSON.stringify(c.args)}`).join('; ') : a.content };
    log.modelCalls.push(rec);
    if (onModelCall) await onModelCall(n, a);
    await route.fulfill({ status: 200, headers: { ...cors, 'Content-Type': 'text/event-stream' }, body: sse(body.model || 'scripted-model', a) });
    return true;
  } : null;
  const context = await L.newContext(browser, size, { tree: opt.tree, live: opt.live, video: opt.video ? path.resolve(opt.video) : null, extraRoute });
  if (MODE === 'scripted') {
    await context.addInitScript(() => {
      try {
        sessionStorage.setItem('nsweb-byok-tab-key', 'scripted-not-a-real-key');
        sessionStorage.setItem('nsweb-byok-model', 'scripted-model');
        sessionStorage.setItem('nsweb-byok-router', 'https://relay.invalid/v1');
      } catch { /* blocked storage */ }
    });
  }
  const p = await L.newPage(context);
  page = p.page;
  let first = p; let p2 = { errors: [], missing: [] };
  const t0 = Date.now();
  const at = () => (Date.now() - t0) / 1000;
  const frames = [];
  let frameNo = 0;
  const frame = async (id, o = {}) => {
    if (!FRAMES) return null;
    frameNo += 1;
    const file = path.join(OUT, `${String(frameNo).padStart(2, '0')}-${id}-${tag}.jpg`);
    if (o.stageInView !== false && size === '390') {
      await page.locator('.ws-stage').scrollIntoViewIfNeeded().catch(() => {});
      // the stage pauses drawing while it is off screen and draws again on its next frame once it is back;
      // a screenshot taken in the same instant as the jump shows an empty stage, which no one scrolling sees
      await L.settle(page, 250);
    }
    await L.shot(page, file, o);
    frames.push(path.relative(L.ROOT, file));
    return file;
  };
  const toShelf = async () => { if (size === '390') await page.locator('#pieces-shelf').scrollIntoViewIfNeeded(); };
  const label = async (want, timeout = 20000) => {
    if (want == null) return null;
    try {
      await page.waitForFunction((w) => { const el = document.querySelector('#stage-garment'); return el && el.textContent.trim() === w; }, want, { timeout });
    } catch { /* recorded below */ }
    return (await L.stageLabel(page)).name;
  };
  const msg = (re) => page.waitForFunction((src) => new RegExp(src, 'i').test(document.querySelector('#outfit-msg').textContent), re.source, { timeout: 20000 }).catch(() => {});

  // a turn typed into the brief (prepared example) or sent through the Ask sheet (scripted model)
  const say = async (text) => {
    if (MODE === 'nokey') {
      if (size === '390') await page.locator('#brief').scrollIntoViewIfNeeded();
      const prev = await page.evaluate(() => { const r = document.querySelector('#brief-reply'); return r && !r.hidden ? document.querySelector('#brief-reply-text').textContent.trim() : ''; });
      await page.fill('#brief', text);
      await page.click('#brief-go');
      await page.waitForFunction((prev) => { const r = document.querySelector('#brief-reply'); const t = r && !r.hidden ? document.querySelector('#brief-reply-text').textContent.trim() : ''; return t && t !== prev; }, prev, { timeout: 20000 });
      return page.textContent('#brief-reply-text');
    }
    const before = await page.evaluate(() => (window.__runs || []).length);
    const open = await page.evaluate(() => { const s = document.querySelector('#assistant'); return !!(s && s.matches('[data-open], .is-open, [open]')) || (s && s.getBoundingClientRect().width > 0 && getComputedStyle(s).visibility !== 'hidden' && !s.hidden && document.documentElement.classList.contains('sheet-open')); });
    if (!open) await page.click('#ask-open');
    await page.waitForSelector('#ns-input', { state: 'visible', timeout: 30000 });
    await page.fill('#ns-input', text);
    await page.click('#ns-send');
    await page.waitForFunction((n) => (window.__runs || []).length > n, before, { timeout: 120000 });
    return page.evaluate(() => { const r = window.__runs[window.__runs.length - 1]; return `${r.status}: ${r.answer}`; });
  };
  // the assistant runtime loads as the Ask button would load it; its trace bus says when a turn ends
  const armAsk = async () => {
    await page.waitForFunction(() => !!window.SZUGAR_ASK, null, { timeout: 30000 });
    await page.evaluate(() => window.SZUGAR_ASK.ready());
    await page.waitForFunction(() => !!(window.__nsweb && window.__nsweb.trace), null, { timeout: 60000 });
    await page.evaluate(() => {
      window.__runs = [];
      window.__nsweb.trace.addEventListener('event', (e) => { const ev = e.detail; if (ev.kind === 'run' && ev.phase === 'end') window.__runs.push({ status: ev.status || 'ok', error: ev.error || null, answer: ev.answerPreview || '' }); });
    });
  };
  const closeAsk = async () => {
    if (MODE !== 'scripted') return;
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(500);
  };

  const record = async (i, extra = {}) => {
    const [startS, id, what, want] = STEPS[i];
    const got = want == null ? null : (await L.stageLabel(page)).name;
    const side = await L.sideways(page);
    if (side) log.sideways.push(id);
    const entry = { id, what, scheduledS: startS, atS: +at().toFixed(1), label: got, want, ok: want == null || got === want, ...extra };
    log.steps.push(entry);
    console.log(`[${tag} ${MODE}] ${entry.atS.toFixed(1).padStart(5)}s ${id.padEnd(16)} ${got == null ? '' : `"${got}"`}${entry.ok ? '' : `  WANT "${want}"`}${extra.reply ? `  | ${String(extra.reply).slice(0, 110)}` : ''}`);
    return entry;
  };
  const wait = async (i) => { if (!PACE) return; const ms = STEPS[i][0] * 1000 - (Date.now() - t0); if (ms > 0) await page.waitForTimeout(ms); };

  // 0 Home
  await page.goto(`${STUDIO}/`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await frame('home', { stageInView: false });
  await record(0);
  // 1 Try the sample
  await wait(1);
  await page.click('.hero-actions .btn.primary');
  await page.waitForFunction(() => document.documentElement.dataset.currentView === 'create' && document.querySelector('#look-card') && document.querySelector('#look-card').childElementCount > 0, null, { timeout: 60000 });
  await L.waitStage(page);
  if (MODE === 'scripted') await armAsk();
  await label('Tee + mini', 60000);
  await L.settle(page, 800);
  await frame('tee-mini');
  await record(1);
  // 2 Long sleeves
  await wait(2);
  await toShelf();
  await page.click('#pieces-shelf [data-attach="n-sleeves"]');
  await msg(/Long sleeves zipped on/);
  await label(STEPS[2][3]); await L.settle(page, 900);
  await frame('long-sleeves');
  await record(2, { msg: await page.textContent('#outfit-msg') });
  // 3 Midi
  await wait(3);
  await toShelf();
  await page.click('#pieces-shelf [data-attach="n-midi"]');
  await msg(/Midi length zipped on/);
  await label(STEPS[3][3]); await L.settle(page, 900);
  await frame('midi');
  await record(3, { msg: await page.textContent('#outfit-msg') });
  // 4-5 Reverse the top, then the sleeves
  await wait(4);
  if (size === '390') await page.locator('#outfit-list').scrollIntoViewIfNeeded();
  await page.click('#outfit-list [data-pick][data-uid="n-tee"]');
  await page.click('#outfit-list [data-act="reverse"][data-uid="n-tee"]');
  await msg(/Same piece, second face/);
  await label(STEPS[4][3]); await L.settle(page, 700);
  await frame('reverse-top');
  await record(4, { msg: await page.textContent('#outfit-msg') });
  await wait(5);
  if (size === '390') await page.locator('#outfit-list').scrollIntoViewIfNeeded();
  await page.click('#outfit-list [data-pick][data-uid="n-sleeves"]');
  await page.click('#outfit-list [data-act="reverse"][data-uid="n-sleeves"]');
  await msg(/Same piece, second face/);
  await label(STEPS[5][3]); await L.settle(page, 700);
  await frame('dress');
  await record(5, { worn: await L.worn(page) });
  // 6-7 Pieces apart, then closed
  await wait(6);
  if (size === '390') await page.locator('.ws-stage').scrollIntoViewIfNeeded();
  await page.click('#pieces-apart');
  await label(STEPS[6][3]);
  await page.waitForFunction(() => document.querySelectorAll('#stage-labels .apart-tag').length === 4, null, { timeout: 15000 }).catch(() => {});
  await L.settle(page, 900);
  await frame('pieces-apart');
  await record(6, { tags: await page.evaluate(() => [...document.querySelectorAll('#stage-labels .apart-tag')].map((n) => n.textContent.trim())) });
  await wait(7);
  await page.click('#pieces-apart');
  await label(STEPS[7][3]); await L.settle(page, 900);
  await record(7);

  // 8 Ask: swap the skirt for trousers
  await wait(8);
  let reply = await say(MODE === 'nokey' ? 'swap the skirt for trousers' : ASK_SWAP);
  await label(STEPS[8][3]); await L.settle(page, 900);
  if (MODE === 'scripted') { await frame('ask-swap-sheet', { stageInView: false }); await closeAsk(); }
  else await frame('ask-swap-reply', { stageInView: false });
  await L.settle(page, 300);
  await frame('long-jumpsuit');
  await record(8, { reply, steps: await page.evaluate(() => [...document.querySelectorAll('#brief-steps li')].map((n) => n.textContent.trim())) });

  // 9 Ask: make these wide-leg trousers (remove, then attach: two calls, two frames)
  await wait(9);
  let between = null;
  if (MODE === 'scripted') {
    // the model request that follows the remove call: the slim legs are off, the wide legs not yet on
    onModelCall = async (n, a) => {
      if (between || !a.calls.length || !/change_outfit/.test(a.calls[0].name) || a.calls[0].args.piece !== 'n-wide') return;
      await page.waitForTimeout(900);
      between = { label: (await L.stageLabel(page)).name, worn: await L.worn(page) };
      await frame('wide-step1-legs-off', { stageInView: false });
    };
  }
  reply = await say(MODE === 'nokey' ? 'make these wide-leg trousers' : ASK_WIDE);
  onModelCall = null;
  await label(STEPS[9][3]); await L.settle(page, 1200);
  if (MODE === 'scripted') { await frame('ask-wide-sheet', { stageInView: false }); await closeAsk(); }
  else {
    if (size === '390') await page.locator('#brief-steps').scrollIntoViewIfNeeded().catch(() => {});
    await frame('ask-wide-two-steps', { stageInView: false });
  }
  await L.settle(page, 300);
  await frame('wide-jumpsuit');
  await record(9, { reply, between, steps: await page.evaluate(() => [...document.querySelectorAll('#brief-steps li')].map((n) => n.textContent.trim())) });

  // 10 Save
  await wait(10);
  const savedState = await L.worn(page);
  if (MODE === 'nokey') reply = await say('save it as Weekend');
  else {
    if (size === '390') await page.locator('#pieces-foot').scrollIntoViewIfNeeded();
    await page.click('#pieces-foot [data-foot="save"]');
    await page.waitForFunction(async () => (await import('./js/app.js')).App.page.savedLooks().length >= 1, null, { timeout: 15000 });
    reply = await page.textContent('#outfit-msg');
  }
  const saved = await page.evaluate(async () => (await import('./js/app.js')).App.page.savedLooks().map((x) => x.name));
  await frame('saved', { stageInView: MODE !== 'nokey' });
  await record(10, { reply, saved });

  // 11 A new tab: a fresh Create (Tee + mini); the saved look is in this browser (a reload would keep
  // the tab's own outfit, which the Studio keeps in sessionStorage)
  await wait(11);
  p2 = await L.newPage(context);
  page = p2.page;
  await first.page.close();
  await page.goto(`${STUDIO}/#create`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('#look-card') && document.querySelector('#look-card').childElementCount > 0, null, { timeout: 60000 });
  await L.waitStage(page);
  await label(STEPS[11][3], 60000); await L.settle(page, 600);
  await record(11);
  // 12 Your looks
  await wait(12);
  if (size === '390') await page.locator('#look-card').scrollIntoViewIfNeeded();
  await page.click('#look-card [data-fk="your-looks"]');
  await page.waitForSelector('#look-card [data-open-saved]', { timeout: 15000 });
  await page.waitForTimeout(400);
  await frame('your-looks', { stageInView: false });
  await record(12, { list: await page.evaluate(() => [...document.querySelectorAll('#look-card [data-open-saved]')].map((n) => (n.closest('li') || n).textContent.trim().replace(/\s+/g, ' ').slice(0, 80))) });
  // 13 Reopen
  await wait(13);
  const openBtn = page.locator('#look-card [data-open-saved]', { hasText: SAVED_NAME }).first();
  if (await openBtn.count()) await openBtn.click(); else await page.locator('#look-card [data-open-saved]').first().click();
  await label(STEPS[13][3]); await L.settle(page, 1200);
  const reopened = await L.worn(page);
  await frame('reopened');
  await record(13, { worn: reopened, sameAsSaved: JSON.stringify(reopened) === JSON.stringify(savedState) });

  // 14 (scripted only) Ask across the two sites: the Studio's state, the consent card, The Remnant Room
  if (MODE === 'scripted') {
    await wait(14);
    await armAsk();
    let consent = null;
    const allow = page.waitForSelector('.ns-consent button[data-d="allow"]', { timeout: 90000 }).then(async (btn) => {
      const card = page.locator('.ns-consent').last();
      consent = { text: (await card.innerText()).replace(/\s+/g, ' ').trim().slice(0, 300), at: +at().toFixed(1) };
      await frame('ask-cloth-consent', { stageInView: false });
      await btn.click();
    }).catch((e) => { consent = consent || { error: String(e).slice(0, 200) }; });
    reply = await say(ASK_CLOTH);
    await allow;
    await page.waitForTimeout(600);
    await frame('ask-cloth-reply', { stageInView: false });
    const partnerCalls = log.modelCalls.filter((c) => c.agent === 'remnant_room').length;
    const shopUrl = await page.evaluate(async () => { const s = (await import('./js/app.js')).App.page.getState(); return (s.pageFacts && s.pageFacts.fabricShop && s.pageFacts.fabricShop.url) || ''; });
    // the reply as the chat shows it (the trace keeps only its start)
    const shown = await page.evaluate(() => { const b = [...document.querySelectorAll('.ns-msg.bot:not(.ns-consent)')].pop(); return b ? b.innerText.replace(/\s+/g, ' ').trim() : ''; });
    await closeAsk();
    const entry = await record(14, { reply, shown, consent, partnerCalls });
    // the step passes only when the card was shown and allowed, the partner answered and the reply gives the shop link
    entry.ok = entry.ok && !!(consent && consent.text) && partnerCalls >= 2 && !!shopUrl && shown.includes(shopUrl);
    if (!entry.ok) console.log(`[${tag} ${MODE}] ask-cloth NOT OK: consent ${JSON.stringify(consent)}, partner calls ${partnerCalls}, shop ${shopUrl}, shown "${shown.slice(0, 200)}"`);
  }

  log.totalS = +at().toFixed(1);
  log.errors = [...first.errors, ...p2.errors];
  log.missing = [...first.missing, ...p2.missing];
  log.ok = log.steps.every((s) => s.ok) && !log.errors.length && !log.sideways.length && log.steps.find((s) => s.id === 'reopen').sameAsSaved === true;
  log.frames = FRAMES ? frames : 'timing run: no frames';
  fs.writeFileSync(path.join(OUT, `route-${tag}${FRAMES ? '' : '-timing'}.json`), JSON.stringify(log, null, 1));
  if (MODE === 'scripted' && FRAMES) fs.writeFileSync(path.join(OUT, `model-calls-${tag}.md`), modelCallsMd(log));
  console.log(`[${tag} ${MODE}] total ${log.totalS}s; ${log.ok ? 'OK' : 'NOT OK'}; errors ${log.errors.length}${log.errors.length ? ' ' + JSON.stringify(log.errors.slice(0, 4)) : ''}; sideways ${log.sideways.join(',') || 'none'}`);
  await context.close();
  return log;
}

function modelCallsMd(log) {
  const rows = log.modelCalls.map((c) => `| ${c.n} | ${c.t} | ${c.agent ? `(${c.agent}) ` : ''}${c.said.replace(/\|/g, '/')} | ${c.tools} | ${c.system} | ${c.chars} | ${c.answer.replace(/\|/g, '/')} | ${c.lastResult ? c.lastResult.replace(/\s+/g, ' ').replace(/\|/g, '/').slice(0, 160) : ''} |`);
  return [
    `# Scripted-model run at ${log.size}: every model request of the three assistant turns`,
    '',
    'Written by `scripts/evidence/capsule-route.cjs --mode scripted`. The Studio\'s real assistant runtime',
    'sent each request to a provider at `https://relay.invalid/v1`; the script answered it with the next call',
    'of a fixed plan (a scripted model, not a generated answer) and the page ran each tool itself. Rows marked',
    '(remnant_room) are The Remnant Room\'s own agent, run in this browser as the Studio\'s partner after the',
    'consent card was allowed; its stock checks ran through the shop\'s bridge.',
    '',
    '| # | at s | visitor message | tools offered | system chars | request chars | scripted answer | last tool result (start) |',
    '|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await L.launch({ live: opt.live });
  const logs = [];
  try { for (const s of SIZES) logs.push(await run(browser, s)); } finally { await browser.close(); }
  process.exit(logs.every((l) => l.ok) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
