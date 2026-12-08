import type { Adapter, AdapterContext, AdapterFile } from "../types.js";
import { compileCanonical } from "./index.js";
import { renderRouter } from "../router.js";

const HOOK_COMMAND = (hook: string) => `node .spare/hooks/run.mjs ${hook}`;

// Claude Code hook wiring: secret-scan runs before git commit commands,
// the four quality gates run at Stop so a task can't end in a broken state.
const SETTINGS = {
  hooks: {
    PreToolUse: [
      {
        matcher: "Bash",
        hooks: [{ type: "command", command: HOOK_COMMAND("secret-scan") }],
      },
    ],
    Stop: [
      {
        hooks: [{ type: "command", command: HOOK_COMMAND("test-gate") }],
      },
      {
        hooks: [{ type: "command", command: HOOK_COMMAND("diff-guard") }],
      },
      {
        hooks: [{ type: "command", command: HOOK_COMMAND("type-lint-gate") }],
      },
      {
        hooks: [{ type: "command", command: HOOK_COMMAND("drift-sync") }],
      },
    ],
  },
};

function compile(ctx: AdapterContext): AdapterFile[] {
  const router = renderRouter(ctx.skills, ctx.agents, {
    skillPattern: ".claude/skills/<module>/<skill>/SKILL.md",
    agentPattern: ".claude/agents/<name>.md",
  });
  return [
    ...compileCanonical(ctx, ".claude"),
    // Fresh-install CLAUDE.md; the installer merges with existing content
    // via mergeRouter when the file is already present.
    { path: "CLAUDE.md", contents: `${router}\n` },
    { path: ".claude/settings.json", contents: `${JSON.stringify(SETTINGS, null, 2)}\n` },
  ];
}

export const claude: Adapter = {
  id: "claude",
  label: "Claude Code",
  detectPaths: [".claude", "CLAUDE.md"],
  compile,
};
