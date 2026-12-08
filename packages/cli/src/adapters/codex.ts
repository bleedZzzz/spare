import type { Adapter, AdapterContext, AdapterFile } from "../types.js";
import { compileCanonical } from "./index.js";
import { renderRouter } from "../router.js";

function compile(ctx: AdapterContext): AdapterFile[] {
  const router = renderRouter(ctx.skills, ctx.agents, {
    skillPattern: ".codex/skills/<module>/<skill>/SKILL.md",
    agentPattern: ".codex/agents/<name>.md",
  });
  return [
    ...compileCanonical(ctx, ".codex"),
    // Fresh-install AGENTS.md; the installer merges with existing content
    // via mergeRouter when the file is already present.
    { path: "AGENTS.md", contents: `${router}\n` },
  ];
}

export const codex: Adapter = {
  id: "codex",
  label: "Codex CLI",
  detectPaths: ["AGENTS.md", ".codex"],
  compile,
};
