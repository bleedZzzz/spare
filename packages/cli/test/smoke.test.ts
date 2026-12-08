import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadCanonical } from "../src/loader.js";
import { renderRouter, routerTokenCount, mergeRouter, MAX_ROUTER_TOKENS } from "../src/router.js";
import { ADAPTERS } from "../src/adapters/index.js";
import { detect } from "../src/detect.js";

const SKILL = `---
name: spare-blueprint
command: /spare:blueprint
module: core
description: Turns vague feature requests into strict technical specifications.
triggers:
  - "spec this feature"
---

# /spare:blueprint

## Objective
Write the spec.
`;

const AGENT = `---
name: auditor
role: Adversarial reviewer
mode: read-only
description: Tries to break code written by the main agent.
tools:
  - read
  - grep
---

# Agent: Auditor

## Mandate
Find concrete bugs.
`;

function makeRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "spare-"));
  const skillDir = path.join(root, "skills", "core", "blueprint");
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, "SKILL.md"), SKILL);
  fs.mkdirSync(path.join(root, "agents"), { recursive: true });
  fs.writeFileSync(path.join(root, "agents", "auditor.md"), AGENT);
  return root;
}

describe("canonical pipeline", () => {
  it("loads and validates skills and agents", () => {
    const { skills, agents, errors } = loadCanonical(makeRoot());
    expect(errors).toEqual([]);
    expect(skills).toHaveLength(1);
    expect(skills[0]!.name).toBe("spare-blueprint");
    expect(agents).toHaveLength(1);
    expect(agents[0]!.name).toBe("auditor");
  });

  it("reports validation errors instead of throwing", () => {
    const root = makeRoot();
    const bad = path.join(root, "skills", "core", "broken");
    fs.mkdirSync(bad, { recursive: true });
    fs.writeFileSync(path.join(bad, "SKILL.md"), "---\nname: nope\n---\nbody");
    expect(loadCanonical(root).errors.length).toBeGreaterThan(0);
  });

  it("renders a router under the token budget", () => {
    const { skills, agents } = loadCanonical(makeRoot());
    const router = renderRouter(skills, agents, {
      skillPattern: ".claude/skills/<module>/<skill>/SKILL.md",
      agentPattern: ".claude/agents/<name>.md",
    });
    expect(router).toContain("<!-- spare:router:start -->");
    expect(router).toContain("`core` (blueprint)");
    expect(router).not.toContain("vanguard");
    expect(routerTokenCount(router)).toBeLessThanOrEqual(MAX_ROUTER_TOKENS);
  });

  it("merges the router idempotently into existing markdown", () => {
    const { skills, agents } = loadCanonical(makeRoot());
    const router = renderRouter(skills, agents, {
      skillPattern: ".claude/skills/<module>/<skill>/SKILL.md",
      agentPattern: ".claude/agents/<name>.md",
    });
    const once = mergeRouter("# My Notes\n", router);
    const twice = mergeRouter(once, router);
    expect(twice).toBe(once);
    expect(twice).toContain("# My Notes");
  });

  it("wires the claude settings to the spare hook runner", () => {
    const { skills, agents } = loadCanonical(makeRoot());
    const claude = ADAPTERS.find((a) => a.id === "claude")!;
    const settings = claude.compile({ skills, agents, baseDir: "/" }).find((f) => f.path === ".claude/settings.json");
    expect(settings).toBeDefined();
    expect(settings!.contents).toContain(".spare/hooks/run.mjs secret-scan");
    expect(settings!.contents).toContain(".spare/hooks/run.mjs test-gate");
  });

  it("every adapter compiles files for the target harness", () => {
    const { skills, agents } = loadCanonical(makeRoot());
    const ctx = { skills, agents, baseDir: "/" };
    for (const adapter of ADAPTERS) {
      const files = adapter.compile(ctx);
      expect(files.length, adapter.id).toBeGreaterThan(0);
      for (const file of files) {
        expect(/^(\.|CLAUDE\.md$|AGENTS\.md$|GEMINI\.md$)/.test(file.path), file.path).toBe(true);
        expect(file.contents.length).toBeGreaterThan(0);
      }
    }
  });

  it("detects harnesses and stack by marker", () => {
    const root = makeRoot();
    fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
    fs.writeFileSync(path.join(root, "package.json"), "{}");
    const d = detect(root);
    expect(d.harnesses).toContain("claude");
    expect(d.stack).toContain("node");
  });
});
