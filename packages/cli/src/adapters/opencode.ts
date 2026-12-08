import type { Adapter, AdapterContext, AdapterFile } from "../types.js";
import { compileCanonical } from "./index.js";
import { renderRouter } from "../router.js";

function compile(ctx: AdapterContext): AdapterFile[] {
  const router = renderRouter(ctx.skills, ctx.agents, {
    skillPattern: ".opencode/skills/<module>/<skill>/SKILL.md",
    agentPattern: ".opencode/agents/<name>.md",
  });
  return [
    ...compileCanonical(ctx, ".opencode"),
    // Router lives in .opencode/AGENTS.md so it never collides with the
    // codex adapter's root AGENTS.md when both harnesses are installed.
    { path: ".opencode/AGENTS.md", contents: `${router}\n` },
  ];
}

export const opencode: Adapter = {
  id: "opencode",
  label: "OpenCode",
  detectPaths: [".opencode"],
  compile,
};
