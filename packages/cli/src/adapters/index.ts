import matter from "gray-matter";
import type {
  Adapter,
  AdapterContext,
  AdapterFile,
  Agent,
  Skill,
} from "../types.js";
import { claude } from "./claude.js";
import { cursor } from "./cursor.js";
import { codex } from "./codex.js";
import { gemini } from "./gemini.js";
import { opencode } from "./opencode.js";
import { windsurf } from "./windsurf.js";

/** Registry of all 6 harness adapters, in install order. */
export const ADAPTERS: readonly Adapter[] = [
  claude,
  cursor,
  codex,
  gemini,
  opencode,
  windsurf,
];

export function getAdapter(id: string): Adapter | undefined {
  return ADAPTERS.find((adapter) => adapter.id === id);
}

/** Re-serialize a canonical Skill to its `---` frontmatter + body form. */
export function serializeSkill(skill: Skill): string {
  const data: Record<string, unknown> = {
    name: skill.name,
    command: skill.command,
    module: skill.module,
    description: skill.description,
    triggers: skill.triggers,
  };
  if (skill.hooks?.pre || skill.hooks?.post) {
    const hooks: Record<string, string> = {};
    if (skill.hooks.pre) hooks.pre = skill.hooks.pre;
    if (skill.hooks.post) hooks.post = skill.hooks.post;
    data.hooks = hooks;
  }
  if (skill.script) data.script = skill.script;
  return matter.stringify(skill.body, data);
}

/** Re-serialize a canonical Agent to its `---` frontmatter + body form. */
export function serializeAgent(agent: Agent): string {
  return matter.stringify(agent.body, {
    name: agent.name,
    role: agent.role,
    mode: agent.mode,
    description: agent.description,
    tools: agent.tools,
  });
}

/**
 * Compile every skill into `<dir>/<module>/<skill>/SKILL.md` and every agent
 * into `<dir>/agents/<name>.md`. Shared by adapters that keep the canonical
 * on-disk layout (claude, codex, opencode).
 */
export function compileCanonical(ctx: AdapterContext, dir: string): AdapterFile[] {
  const files: AdapterFile[] = ctx.skills.map((skill) => ({
    path: `${dir}/skills/${skill.module}/${skill.command.replace("/spare:", "")}/SKILL.md`,
    contents: serializeSkill(skill),
  }));
  files.push(
    ...ctx.agents.map((agent) => ({
      path: `${dir}/agents/${agent.name}.md`,
      contents: serializeAgent(agent),
    })),
  );
  return files;
}

/** Compile every skill/agent into flat rules files under one directory. */
export function compileRules(
  ctx: AdapterContext,
  dir: string,
  extension: string,
): AdapterFile[] {
  const files: AdapterFile[] = ctx.skills.map((skill) => ({
    path: `${dir}/spare-${skill.command.replace("/spare:", "")}.${extension}`,
    contents: serializeSkill(skill),
  }));
  files.push(
    ...ctx.agents.map((agent) => ({
      path: `${dir}/spare-agent-${agent.name}.${extension}`,
      contents: serializeAgent(agent),
    })),
  );
  return files;
}
