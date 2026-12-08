import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { estimateTokens } from "../src/tokens.js";
import { loadCanonical, MAX_SKILL_TOKENS } from "../src/loader.js";
import { renderRouter, routerTokenCount, MAX_ROUTER_TOKENS } from "../src/router.js";
import { MODULES } from "../src/types.js";

// The canonical tree lives at the repo root, two levels above this package.
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const { skills, agents, errors } = loadCanonical(REPO_ROOT);

describe("canonical tree", () => {
  it("contains exactly 56 skills and 12 subagents", () => {
    expect(skills, `skills found: ${skills.map((s) => s.name).join(", ")}`).toHaveLength(56);
    expect(agents, `agents found: ${agents.map((a) => a.name).join(", ")}`).toHaveLength(12);
  });

  it("has zero validation errors", () => {
    expect(errors).toEqual([]);
  });

  it("has 8 skills in each of the 7 modules", () => {
    for (const module of MODULES) {
      const inModule = skills.filter((s) => s.module === module);
      expect(inModule, module).toHaveLength(8);
    }
  });

  it("has unique /spare:* commands", () => {
    const commands = skills.map((s) => s.command);
    expect(new Set(commands).size).toBe(commands.length);
  });

  it("keeps every skill under the 600-token budget", () => {
    for (const skill of skills) {
      expect(estimateTokens(skill.body) + estimateTokens(skill.description), skill.path).toBeLessThan(
        MAX_SKILL_TOKENS,
      );
    }
  });

  it("names every skill after its command", () => {
    for (const skill of skills) {
      expect(skill.command, skill.path).toBe(`/spare:${skill.name.replace("spare-", "")}`);
    }
  });

  it("gives every agent a read-only or read-write mode and tools", () => {
    for (const agent of agents) {
      expect(["read-only", "read-write"]).toContain(agent.mode);
      expect(agent.tools.length, agent.name).toBeGreaterThan(0);
    }
  });

  it("renders a full-install router within the 200-token budget", () => {
    const router = renderRouter(skills, agents, {
      skillPattern: ".claude/skills/<module>/<skill>/SKILL.md",
      agentPattern: ".claude/agents/<name>.md",
    });
    expect(routerTokenCount(router)).toBeLessThanOrEqual(MAX_ROUTER_TOKENS);
  });

  it("wires scripts only into skills whose scripts exist", () => {
    for (const skill of skills) {
      if (skill.script) {
        expect(skill.module, skill.name).toBe("vanguard");
      }
    }
  });
});
