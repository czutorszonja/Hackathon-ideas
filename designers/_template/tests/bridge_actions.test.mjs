// Runs bridge_actions.cases.mjs in a designer site. designers/sync.mjs copies this folder from
// designers/_template, where the cases cannot run (no catalogue or runtime), so there it
// reports one skipped test instead of failing.
// Run from the repository root: node --test "designers/<site>/tests/*.test.mjs"
import test from "node:test";
import { IN_SITE, SKIP_REASON } from "./in_site.mjs";

if (IN_SITE) await import("./bridge_actions.cases.mjs");
else test("bridge_actions tests run in each designer site", { skip: SKIP_REASON }, () => {});
