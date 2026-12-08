import { estimateTokens } from "./tokens.js";
import type { Agent, Skill } from "./types.js";
import { MODULES, type ModuleName } from "./types.js";

export const ROUTER_START = "<!-- spare:router:start -->";
export const ROUTER_END = "<!-- spare:router:end -->";
export const MAX_ROUTER_TOKENS = 200;

export interface RouterOptions {
  /**
   * Where a skill's file lives for this harness, with `<module>` and/or
   * `<skill>` placeholders, e.g. `.claude/skills/<module>/<skill>/SKILL.md`.
   */
  skillPattern: string;
  /** Same shape for subagent files, e.g. `.claude/agents/<name>.md`. */
  agentPattern?: string;
}

function slug(command: string): string {
  return command.replace("/spare:", "");
}

/**
 * Render the progressive lazy-loading router. Only installed modules are
 * listed; paths appear once, keeping the injected block ~150 tokens
 * (hard cap 200) even with all 56 skills installed.
 */
export function renderRouter(skills: Skill[], agents: Agent[], opts: RouterOptions): string {
  const byModule = new Map<ModuleName, string[]>();
  for (const module of MODULES) byModule.set(module, []);
  for (const skill of skills) byModule.get(skill.module)!.push(slug(skill.command));

  const lines: string[] = [
    ROUTER_START,
    "# spare router",
    "On `/spare:<name>` or matching intent, read ONLY the matching file. Never preload:",
  ];

  for (const module of MODULES) {
    const slugs = byModule.get(module)!;
    if (slugs.length === 0) continue;
    lines.push(`- ${module}: ${slugs.join(", ")}`);
  }

  const paths = [`Skills: ${opts.skillPattern}`];
  if (agents.length > 0 && opts.agentPattern) paths.push(`Subagents: ${opts.agentPattern}`);
  lines.push(`- ${paths.join(" · ")}`);

  lines.push(ROUTER_END);
  return lines.join("\n");
}

export function routerTokenCount(router: string): number {
  return estimateTokens(router);
}

/**
 * Inject the router into an existing markdown file between the idempotent
 * markers, preserving all user content outside the block.
 */
export function mergeRouter(existing: string, router: string): string {
  const start = existing.indexOf(ROUTER_START);
  const end = existing.indexOf(ROUTER_END);
  if (start !== -1 && end !== -1 && end > start) {
    return existing.slice(0, start) + router + existing.slice(end + ROUTER_END.length);
  }
  const prefix = existing.trimEnd();
  return prefix.length > 0 ? `${prefix}\n\n${router}\n` : `${router}\n`;
}
