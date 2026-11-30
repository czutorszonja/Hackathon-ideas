// Finds the agentify-website skill from the challenge's starter kit
// (https://github.com/cognizant-ai-labs/agentic-web), which holds build_network.mjs,
// check_partner.mjs, serve_site.mjs and the browser runtime.
//
// Looked for, in order: the AGENTIFY_SKILL_DIR environment variable, then a clone of the
// kit next to this repository (../agentic-web, as the root README says), then
// ../cognizant-ai-labs/agentic-web. Returns null when none has build_network.mjs.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

export function skillDir(env = process.env) {
  const candidates = [
    env.AGENTIFY_SKILL_DIR,
    path.join(REPO, "..", "agentic-web", "skills", "agentify-website"),
    path.join(REPO, "..", "cognizant-ai-labs", "agentic-web", "skills", "agentify-website"),
  ].filter(Boolean);
  return candidates.find((dir) => existsSync(path.join(dir, "scripts", "build_network.mjs"))) || null;
}

/** The skill folder, or an error that says how to get it. */
export function requireSkillDir(env = process.env) {
  const dir = skillDir(env);
  if (!dir) {
    throw new Error("Cannot find the agentify-website skill. Clone https://github.com/cognizant-ai-labs/agentic-web next to this repository (as ../agentic-web), or set AGENTIFY_SKILL_DIR to its skills/agentify-website folder.");
  }
  return dir;
}
