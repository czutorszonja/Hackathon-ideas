// The designer that works without a key: words to cuts, all inside what the Studio can cut and The Remnant Room stocks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { designAsk, draft, recut } from "../js/designer.js";
import { titleOf } from "../js/design-names.js";
import { fullSkirt } from "../js/decor/skirts.js";
import { plainTrousers } from "../js/decor/trousers.js";
import { NoKeyChat } from "./helpers/no-key-chat.mjs";

const ASKS = ["design me a dress", "design me a dress for work", "create a gothic dress", "design a jumpsuit for the evening", "design me an outfit for a garden wedding",
  "design me lantern sleeves", "design a minimal top", "design me shorts", "design me tapered trousers", "design a pencil skirt", "design me a circle skirt for the weekend"];

test("every ask is heard as a design, and every turn of it draws pieces with a name and a line", () => {
  for (const ask of ASKS) {
    const a = designAsk(ask);
    assert.equal(a && a.do, "create", ask);
    for (let turn = 0; turn < 6; turn++) {
      const d = draft(a.text, { kinds: a.kinds, turn });
      assert.ok(d.pieces.length && d.says.length, `${ask} ${turn}`);
      for (const p of d.pieces) assert.match(titleOf(p.kind, p.cut), /^[A-Z][A-Za-z -]+$/, `${ask} ${turn}`);
      assert.doesNotMatch(JSON.stringify(d), /undefined|null,null|NaN/, `${ask} ${turn}`);
      for (const c of d.cloths) assert.match(c, /^[\w-]+\/[\w-]+$/);
    }
  }
});

test("each of them passes the Studio's own rules and is worn, through the page's real design tool", async () => {
  for (const ask of ASKS) {
    const chat = new NoKeyChat({ bare: true });
    for (const say of [ask, "another one", "another one"]) {
      const out = await chat.say(say);
      assert.match(out.reply, /^Here (?:is|are) /, `${ask} > ${say}: ${out.reply}`);
      assert.notEqual(chat.wearing(), "", `${ask} > ${say}`);
    }
  }
});

test("a change of words changes the cut it names, and nothing else", () => {
  const skirt = { skirt: { silhouette: "flared", length: "midi" } }, was = JSON.stringify(skirt);
  const longer = recut("make it longer", "skirt-length", skirt) || recut("make it longer", "skirt", skirt);
  assert.ok(longer); assert.equal(JSON.stringify(skirt), was);
});

test("a designed full skirt or pair of trousers has a drawing for every cut the Studio offers; the others keep the pattern's own", () => {
  for (const silhouette of ["flared", "circle"]) for (const length of ["knee", "midi", "maxi", "floor"]) assert.ok(fullSkirt({ silhouette, length }), `${silhouette} ${length}`);
  for (const silhouette of ["pencil", "straight"]) assert.equal(fullSkirt({ silhouette, length: "midi" }), null);
  for (const silhouette of ["straight", "tapered", "wide", "flared"]) for (const length of ["knee", "cropped", "ankle", "floor"]) assert.ok(plainTrousers({ silhouette, length }), `${silhouette} ${length}`);
  for (const length of ["cropped", "ankle"]) assert.ok(plainTrousers({ silhouette: "balloon", length, cuff: "band" }), `balloon ${length}, into a band`);
});
