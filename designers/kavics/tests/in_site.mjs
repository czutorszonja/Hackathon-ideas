// Says whether these tests sit in a generated designer site (designers/<site>/tests/),
// which has a catalogue, the runtime and a manifest. designers/_template/ has none of
// them, so its copy of each test file skips instead of failing on a missing import.
import { existsSync } from "node:fs";

const NEEDS = ["../js/catalogue.js", "../runtime/kernel.js", "../agent-manifest.json"];

export const IN_SITE = NEEDS.every((file) => existsSync(new URL(file, import.meta.url)));

export const SKIP_REASON = "designers/_template is not a site. Run node designers/sync.mjs, then node --test \"designers/<site>/tests/*.test.mjs\".";
