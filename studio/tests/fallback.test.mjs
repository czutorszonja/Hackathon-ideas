// The no-key script behind llm_router.base_url (/fallback/v1): it answers the real agent
// network one step at a time, never calls a tool the agent was not given, takes no key and
// speaks the OpenAI event stream the runtime reads.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { turnOf, agentOf, pieceNamed, stepToward, scriptedStep, asEventStream, NOTE } from "../fallback/script-model.mjs";
import { handleFallback } from "../fallback/handler.mjs";

const tool = (name) => ({ type: "function", function: { name, parameters: { type: "object" } } });
const FRONT = ["szugar_cutting_room", "remnant_room", "website_get_studio_state", "website_change_outfit"].map(tool);
const SHOP = ["website_search_fabrics", "website_suggest_offcut_makes"].map(tool);
const receipt = (action, result) => JSON.stringify({ action, requestId: "r1", status: "succeeded", result });

const ASSEMBLY = {
  pieces: [
    { uid: "n-tee", name: "Tee", kind: "top" },
    { uid: "n-mini", name: "Mini", kind: "skirt-base" },
  ],
  available: [
    { uid: "n-sleeves", name: "Long sleeves", kind: "sleeve", ok: true },
    { uid: "n-shorts", name: "Shorts", kind: "shorts-base", ok: false, code: "occupied", swap: { uid: "n-mini", name: "Mini" } },
    { uid: "n-wide", name: "Wide legs", kind: "trouser-leg", ok: false, code: "place", reason: "Legs zip onto shorts." },
  ],
};

const STATE = { outfit: {}, fabric: { perFace: [] }, assembly: ASSEMBLY };

test("a site action's receipt is unwrapped to its result", () => {
  const { text, results } = turnOf([
    { role: "system", content: "x" },
    { role: "user", content: "Add the long sleeves" },
    { role: "assistant", tool_calls: [{ id: "c1", function: { name: "website_get_studio_state" } }] },
    { role: "tool", tool_call_id: "c1", content: receipt("get_studio_state", STATE) },
  ]);
  assert.equal(text, "Add the long sleeves");
  assert.equal(results[0].name, "website_get_studio_state");
  assert.equal(results[0].status, "succeeded");
  assert.deepEqual(results[0].data, STATE);
});

test("the agent is told apart by its tools", () => {
  assert.equal(agentOf(FRONT, ""), "front");
  assert.equal(agentOf(SHOP, ""), "shop");
  assert.equal(agentOf([tool("website_get_studio_state")], "You are the cutting room."), "cutter");
});

test("pieces are found by name, and trouser legs go on by way of the shorts", () => {
  assert.equal(pieceNamed("make these wide-leg trousers", ASSEMBLY.available).uid, "n-wide");
  assert.equal(pieceNamed("add the long sleeves", ASSEMBLY.available).uid, "n-sleeves");
  const wide = ASSEMBLY.available[2];
  assert.deepEqual(stepToward(wide, ASSEMBLY), { do: "swap", piece: "n-mini", with: "n-shorts" });
  assert.deepEqual(stepToward(ASSEMBLY.available[0], ASSEMBLY), { do: "attach", piece: "n-sleeves" });
});

test("the front agent reads the outfit first, then zips the piece on, then replies", () => {
  const user = [{ role: "user", content: "Add the long sleeves" }];
  const first = scriptedStep({ messages: user, tools: FRONT });
  assert.equal(first.toolCalls[0].function.name, "website_get_studio_state");
  const second = scriptedStep({
    tools: FRONT,
    messages: [...user,
      { role: "assistant", tool_calls: [{ id: "c1", function: { name: "website_get_studio_state" } }] },
      { role: "tool", tool_call_id: "c1", content: receipt("get_studio_state", STATE) }],
  });
  assert.equal(second.toolCalls[0].function.name, "website_change_outfit");
  assert.deepEqual(JSON.parse(second.toolCalls[0].function.arguments), { do: "attach", piece: "n-sleeves" });
  const third = scriptedStep({
    tools: FRONT,
    messages: [...user,
      { role: "assistant", tool_calls: [{ id: "c1", function: { name: "website_get_studio_state" } }] },
      { role: "tool", tool_call_id: "c1", content: receipt("get_studio_state", STATE) },
      { role: "assistant", tool_calls: [{ id: "c2", function: { name: "website_change_outfit" } }] },
      { role: "tool", tool_call_id: "c2", content: receipt("change_outfit", { ok: true, message: "Long sleeves zipped on.", assembly: { ...ASSEMBLY, pieces: [...ASSEMBLY.pieces, ASSEMBLY.available[0]] } }) }],
  });
  assert.ok(typeof third.content === "string" && third.content.includes("Long sleeves"), third.content);
  assert.ok(third.content.includes(NOTE));
});

test("try and fit use catalogue IDs only for named designs and keep the numbered route", () => {
  const ask = content => scriptedStep({tools: FRONT, messages: [{role:"user", content}]});
  for (const [request, expected] of [
    ["Try the Vesper sleeves", {do:"try", piece:"vesper"}],
    ["Fit the Opera maxi panel in emerald", {do:"try", piece:"opera-zip", with:"cotton-velvet/emerald"}],
    ["Try the first one", {do:"try", piece:"1"}],
  ]) {
    const call=ask(request).toolCalls[0].function;
    assert.equal(call.name,"website_change_outfit");
    assert.deepEqual(JSON.parse(call.arguments),expected);
  }
  for (const [request, args] of [["try the midi",{}], ["fit the long sleeves",{}], ["try the gothic blouse",{browse:"try the gothic blouse"}]]) {
    const call=ask(request).toolCalls[0].function;
    assert.equal(call.name,"website_get_studio_state");
    assert.deepEqual(JSON.parse(call.arguments),args);
  }
  const fit=ask("fit the waistcoat looser");
  assert.ok(!fit.toolCalls);
  assert.match(fit.content,/change to the cut/);
});

test("capsule and cloth requests keep their no-key network routes", () => {
  const state={
    ...STATE,
    assembly:{...ASSEMBLY,available:[...ASSEMBLY.available,{uid:"n-midi",name:"Midi length",kind:"skirt-length",ok:true}]},
    fabric:{perFace:[{metres:1.2,fabric:"wool-crepe",colour:"ink"}],leftovers:{offcutsCm:[[28,32]]}}
  };
  for (const [content, expected] of [
    ["try the midi", {do:"attach",piece:"n-midi"}],
    ["make it a midi", {do:"attach",piece:"n-midi"}],
    ["add the long sleeves", {do:"attach",piece:"n-sleeves"}],
    ["make these wide-leg trousers", {do:"swap",piece:"n-mini",with:"n-shorts"}],
    ["reverse the top", {do:"reverse",piece:"n-tee"}],
    ["undo", {do:"undo"}],
    ["how much cloth do I need?", "szugar_cutting_room"],
    ["does The Remnant Room have the cloth?", "remnant_room"],
    ["what can I make from the leftovers?", "remnant_room"],
  ]) {
    const messages=[{role:"user",content}];
    const first=scriptedStep({messages,tools:FRONT}).toolCalls[0];
    assert.equal(first.function.name,"website_get_studio_state",content);
    messages.push({role:"assistant",tool_calls:[first]},
      {role:"tool",tool_call_id:first.id,content:receipt("get_studio_state",state)});
    const next=scriptedStep({messages,tools:FRONT}).toolCalls[0].function;
    assert.equal(next.name,typeof expected==="string" ? expected : "website_change_outfit",content);
    if (typeof expected!=="string") assert.deepEqual(JSON.parse(next.arguments),expected,content);
  }
});

test("the script never calls a tool the agent was not given", () => {
  const step = scriptedStep({ messages: [{ role: "user", content: "Add the long sleeves" }], tools: [tool("render_cruse")] });
  assert.ok(!step.toolCalls, "no tool call");
  assert.match(step.content, /Without an AI key/);
});

test("the shop searches its deadstock for the cloth the studio names", () => {
  const step = scriptedStep({ messages: [{ role: "user", content: "Do you have this deadstock fabric: 0.8 m wool-crepe pearl" }], tools: SHOP });
  const c = step.toolCalls[0].function;
  assert.equal(c.name, "website_search_fabrics");
  const args = JSON.parse(c.arguments);
  assert.equal(args.colour, "pearl");
  assert.equal(args.minMetres, 0.8);
});

test("the cloth goes in the shop's bag: asked for by the front agent, one confirmed cut at a time by the shop", () => {
  const fabric = { perFace: [{ metres: 0.7, fabric: "wool-crepe", colour: "ink" }, { metres: 0.6, fabric: "wool-crepe", colour: "camel" }, { metres: 0.6, fabric: "wool-crepe", colour: "pearl" }] };
  const turn = (id, name, content) => [{ role: "assistant", tool_calls: [{ id, function: { name } }] }, { role: "tool", tool_call_id: id, content }];
  const stock = [{ role: "user", content: "does The Remnant Room have the cloth?" }, { role: "assistant", content: "The Remnant Room says: yes" }];
  const wants = (before, content) => scriptedStep({ tools: FRONT, messages: [...before, { role: "user", content }, ...turn("s", "website_get_studio_state", receipt("get_studio_state", { ...STATE, fabric }))] });
  const all = "Please add this deadstock fabric to my bag: 0.7 m wool-crepe ink, 0.6 m wool-crepe camel, 0.6 m wool-crepe pearl";
  for (const [before, words] of [[stock, "Please order it"], [stock, "buy the cloth"], [stock, "buy the fabric"], [[], "add it to my bag"], [[], "put these in my basket"]]) {
    const c = wants(before, words).toolCalls[0].function;
    assert.equal(c.name, "remnant_room", words);
    assert.equal(JSON.parse(c.arguments).request, all, words);
  }
  assert.match(JSON.parse(wants([], "add 2 m of rust viscose to my basket").toolCalls[0].function.arguments).request, /: 2 m viscose-challis rust$/);
  assert.match(wants([], "add rust viscose to my bag").content, /How many metres/);
  // with nothing said about cloth, "buy it" is still about finished clothes
  assert.match(scriptedStep({ tools: FRONT, messages: [{ role: "user", content: "buy it" }] }).content, /doesn’t sew, sell or post/);

  const BAG = [...SHOP, tool("website_add_to_basket")];
  const added = (metres, colourName, subtotal) => receipt("add_to_basket", { ok: true, addedToBasket: true, added: { metres, fabricName: "Wool crepe", colourName, price: "£19.60" }, basket: { lineCount: 1, subtotal }, shopUrl: "https://shop.test/#basket=x" });
  const shop = (...results) => scriptedStep({ tools: BAG, messages: [{ role: "user", content: all }, ...results.flatMap((r, i) => turn(`b${i}`, "website_add_to_basket", r))] });
  assert.deepEqual(JSON.parse(shop().toolCalls[0].function.arguments), { fabricId: "wool-crepe", colourId: "ink", metres: 0.7 });
  // a page opened before the wording changed still says cloth
  assert.equal(scriptedStep({ tools: BAG, messages: [{ role: "user", content: all.replace("fabric", "cloth") }] }).toolCalls[0].function.name, "website_add_to_basket");
  assert.deepEqual(JSON.parse(shop(added(0.7, "Ink", "£19.60")).toolCalls[0].function.arguments), { fabricId: "wool-crepe", colourId: "camel", metres: 0.6 });
  const done = shop(added(0.7, "Ink", "£19.60"), added(0.6, "Camel", "£36.40"), added(0.6, "Pearl", "£53.20")).content;
  assert.match(done, /comes to £53\.20\. Nothing is ordered or paid: .*\(https:\/\/shop\.test\/\)/);
  // a cancelled window ends it: no more windows, and the answer says so
  const stopped = shop(added(0.7, "Ink", "£19.60"), receipt("add_to_basket", { ok: false, reason: "The visitor cancelled in the shop's window. Nothing was added." }));
  assert.ok(!stopped.toolCalls);
  assert.match(stopped.content, /so the other fabric was not added/);
});

test("the step is an OpenAI event stream ending in [DONE]", () => {
  const s = asEventStream({ content: "Hello" });
  const chunks = s.trim().split("\n\n").map((l) => l.replace(/^data: /, ""));
  assert.equal(chunks.at(-1), "[DONE]");
  const parsed = chunks.slice(0, -1).map((c) => JSON.parse(c));
  assert.equal(parsed[1].choices[0].delta.content, "Hello");
  assert.equal(parsed.at(-1).choices[0].finish_reason, "stop");
});

test("the endpoint takes no key, answers CORS and streams", async () => {
  const url = "https://example.test/fallback/v1/chat/completions";
  const withKey = await handleFallback(new Request(url, { method: "POST", headers: { Authorization: "Bearer sk-x", "Content-Type": "application/json" }, body: "{}" }));
  assert.equal(withKey.status, 400);
  const pre = await handleFallback(new Request(url, { method: "OPTIONS" }));
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get("Access-Control-Allow-Origin"), "*");
  const ok = await handleFallback(new Request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: [{ role: "user", content: "hi" }], tools: FRONT }) }));
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get("Content-Type"), /text\/event-stream/);
  assert.match(await ok.text(), /data: \[DONE\]/);
});

test("the no-key router refuses credential fields on both routes without echoing the value", async () => {
  const base="https://example.test/fallback/v1/";
  const secret="test-value-only";
  for (const [path,opts] of [
    ["models",{headers:{Authorization:"Bearer "+secret}}],
    ["models?key="+secret,{}],
    ["chat/completions",{method:"POST",headers:{"X-API-Key":secret},body:"{}"}],
    ["chat/completions",{method:"POST",headers:{"x-goog-api-key":secret},body:"{}"}],
    ["chat/completions",{method:"POST",body:JSON.stringify({api_key:secret})}],
    ["chat/completions",{method:"POST",body:JSON.stringify({apiKey:secret})}],
  ]) {
    const r=await handleFallback(new Request(base+path,opts));
    assert.equal(r.status,400);
    assert.ok(!(await r.text()).includes(secret));
  }
  assert.equal((await handleFallback(new Request(base+"models"))).status,200);
});

test("the no-key router refuses a credential under any name, and in a nested field", async () => {
  const url = "https://example.test/fallback/v1/chat/completions";
  const secret = "test-value-only";
  const chat = { messages: [{ role: "user", content: "hi" }], tools: FRONT };
  const post = (headers, body = chat, query = "") => handleFallback(new Request(url + query, { method: "POST", headers, body: JSON.stringify(body) }));
  for (const name of ["Proxy-Authorization", "X-Auth-Token", "X-Access-Token", "Token", "openai-api-key", "anthropic_api_key", "X-Secret"]) {
    const r = await post({ [name]: secret });
    assert.equal(r.status, 400, name);
    assert.ok(!(await r.text()).includes(secret), name);
  }
  for (const query of [`?token=${secret}`, `?auth=${secret}`, "?q=sk-placeholder-not-a-real-key"]) assert.equal((await post({}, chat, query)).status, 400, query);
  for (const cookie of [`nsweb_byok_profiles_v1=${secret}`, `a=1; api_key=${secret}`]) assert.equal((await post({ Cookie: cookie })).status, 400, cookie);
  for (const field of [{ extra_headers: { Authorization: secret } }, { metadata: { api_key: secret } }, { metadata: { a: [{ accessToken: secret }] } }]) assert.equal((await post({}, { ...chat, ...field })).status, 400, JSON.stringify(field));
  // what every browser and the page itself send is no credential
  assert.equal((await post({ Cookie: "theme=light; __cf_bm=abc.def", "Content-Type": "application/json", "User-Agent": "x", Origin: "https://example.test" }, { ...chat, model: "m", stream: true, max_tokens: 900, stream_options: { include_usage: true } })).status, 200);
});

test("the no-key router refuses a chat with a key in it, now or earlier, without repeating it", async () => {
  const ask = (messages) => handleFallback(new Request("https://example.test/fallback/v1/chat/completions", { method: "POST", body: JSON.stringify({ messages, tools: FRONT }) }));
  const user = (content) => ({ role: "user", content });
  for (const said of ["Here is my key: sk-placeholder-not-a-real-key", "my password is placeholder-password-0", "api key = placeholder.placeholder.placeholder"]) {
    for (const messages of [[user(said)], [user(said), { role: "assistant", content: "Hello." }, user("make the top emerald")], [user([{ type: "text", text: said }])]]) {
      const r = await ask(messages);
      assert.equal(r.status, 400, said);
      assert.doesNotMatch(await r.text(), /placeholder/);
    }
  }
  for (const said of ["is the key colour here black?", "what happens to my key?", "bust 96, waist 78, hips 104", "http://127.0.0.1:8081/#basket=cotton-velvet:midnight:2.3", "I forgot my password", "which piece is the key to this look?"]) assert.equal((await ask([user(said)])).status, 200, said);
});

test("the manifest points no-key visitors at the script and keys at the provider", () => {
  const m = JSON.parse(readFileSync(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  assert.equal(m.llm_router.base_url, "/fallback/v1");
  assert.equal(m.llm_router.publisher_funded, true);
  assert.equal(m.llm_router.mock, false);
  assert.match(m.llm_router.byok_router, /^https:\/\/api\.otari\.ai\//);
  const routes = JSON.parse(readFileSync(new URL("../_routes.json", import.meta.url), "utf8"));
  assert.deepEqual(routes.include, ["/fallback/v1/*"]);
});

test("the no-key script answers even when a sentence makes it fail", async () => {
  const log = console.error;
  const seen = [];
  console.error = (e) => seen.push(e);
  try {
    const r = await handleFallback(new Request("http://localhost/fallback/v1/chat/completions", { method: "POST", body: JSON.stringify({ messages: [null] }) }));
    assert.equal(r.status, 200);
    assert.match(await r.text(), /Try it in other words/);
    assert.equal(seen.length, 1, "the reason is logged");
  } finally { console.error = log; }
});
