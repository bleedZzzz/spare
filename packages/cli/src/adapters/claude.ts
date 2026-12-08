import type { Adapter, AdapterContext, AdapterFile } from "../types.js";
import { compileCanonical } from "./index.js";
import { renderRouter } from "../router.js";

function compile(ctx: AdapterContext): AdapterFile[] {
  const router = renderRouter(ctx.skills, ctx.agents, {
    skillPattern: ".claude/skills/<module>/<skill>/SKILL.md",
    agentPattern: ".claude/agents/<name>.md",
  });
  const files: AdapterFile[] = [
    ...compileCanonical(ctx, ".claude"),
    // Fresh-install CLAUDE.md; the installer merges with existing content
    // via mergeRouter when the file is already present.
    { path: "CLAUDE.md", contents: `${router}\n` },
    {
      path: ".claude/settings.json",
      // shortcut: hooks wiring lands in Phase 2; keep the file valid now
      contents: `${JSON.stringify({ hooks: {} }, null, 2)}\n`,
    },
  ];
  return files;
}

export const claude: Adapter = {
  id: "claude",
  label: "Claude Code",
  detectPaths: [".claude", "CLAUDE.md"],
  compile,
};
