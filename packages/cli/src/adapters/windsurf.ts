import type { Adapter, AdapterContext, AdapterFile } from "../types.js";
import { compileRules } from "./index.js";
import { renderRouter } from "../router.js";

function compile(ctx: AdapterContext): AdapterFile[] {
  const router = renderRouter(ctx.skills, ctx.agents, {
    skillPattern: ".windsurf/rules/spare-<skill>.md",
    agentPattern: ".windsurf/rules/spare-agent-<name>.md",
  });
  return [
    ...compileRules(ctx, ".windsurf/rules", "md"),
    { path: ".windsurf/rules/spare-router.md", contents: `${router}\n` },
  ];
}

export const windsurf: Adapter = {
  id: "windsurf",
  label: "Windsurf",
  detectPaths: [".windsurf"],
  compile,
};
