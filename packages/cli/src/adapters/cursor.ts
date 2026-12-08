import type { Adapter, AdapterContext, AdapterFile } from "../types.js";
import { compileRules } from "./index.js";
import { renderRouter } from "../router.js";

function compile(ctx: AdapterContext): AdapterFile[] {
  const router = renderRouter(ctx.skills, ctx.agents, {
    skillPattern: ".cursor/rules/spare-<skill>.mdc",
    agentPattern: ".cursor/rules/spare-agent-<name>.mdc",
  });
  return [
    ...compileRules(ctx, ".cursor/rules", "mdc"),
    { path: ".cursor/rules/spare-router.mdc", contents: `${router}\n` },
  ];
}

export const cursor: Adapter = {
  id: "cursor",
  label: "Cursor IDE",
  detectPaths: [".cursor"],
  compile,
};
