import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyPlan, planInstall, readManifest, type Manifest } from "../src/install.js";
import { runDoctorChecks } from "../src/commands/doctor.js";
import { targetFilter } from "../src/commands/add.js";
import { loadCanonical } from "../src/loader.js";
import { ROUTER_END, ROUTER_START } from "../src/router.js";
import { VERSION } from "../src/paths.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

let root: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "spare-install-"));
  fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "fixture" }));
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

const MINIMAL = (skill: { module: string }) => skill.module === "core" || skill.module === "verify";
const CLAUDE = ["claude"];

function install(opts: { harnesses?: string[]; filter?: (s: { module: string }) => boolean; dryRun?: boolean } = {}) {
  const plan = planInstall({
    root,
    canonical: REPO_ROOT,
    harnessIds: opts.harnesses ?? CLAUDE,
    skillFilter: opts.filter,
  });
  const result = applyPlan(root, plan, { dryRun: opts.dryRun, previous: readManifest(root) });
  return { plan, result };
}

describe("init", () => {
  it("writes skills, router, hooks, scripts and manifest", () => {
    const { plan, result } = install({ filter: MINIMAL });

    expect(plan.skills).toHaveLength(16); // core + verify
    expect(plan.agents).toHaveLength(12);
    expect(result.dryRun).toBe(false);

    expect(fs.existsSync(path.join(root, ".claude/skills/core/blueprint/SKILL.md"))).toBe(true);
    expect(fs.existsSync(path.join(root, ".claude/agents/auditor.md"))).toBe(true);
    expect(fs.existsSync(path.join(root, ".spare/hooks/run.mjs"))).toBe(true);
    expect(fs.existsSync(path.join(root, ".spare/hooks/secret-scan.mjs"))).toBe(true);
    expect(fs.existsSync(path.join(root, ".spare/scripts/verify-api.mjs"))).toBe(true);

    const claudeMd = fs.readFileSync(path.join(root, "CLAUDE.md"), "utf8");
    expect(claudeMd).toContain(ROUTER_START);
    expect(claudeMd).toContain("- core:");

    const manifest = readManifest(root)!;
    expect(manifest.skills).toHaveLength(16);
    expect(manifest.agents).toHaveLength(12);
    expect(manifest.harnesses).toEqual(["claude"]);
    expect(Object.keys(manifest.files).length).toBeGreaterThan(30);
  });

  it("dry-run writes nothing", () => {
    install({ filter: MINIMAL, dryRun: true });
    expect(fs.existsSync(path.join(root, ".claude"))).toBe(false);
    expect(fs.existsSync(path.join(root, ".spare"))).toBe(false);
    expect(readManifest(root)).toBeNull();
  });

  it("merges the router into an existing CLAUDE.md and preserves user content", () => {
    fs.writeFileSync(path.join(root, "CLAUDE.md"), "# My project\n\nCustom rules live here.\n");
    install({ filter: MINIMAL });
    const claudeMd = fs.readFileSync(path.join(root, "CLAUDE.md"), "utf8");
    expect(claudeMd).toContain("# My project");
    expect(claudeMd).toContain("Custom rules live here.");
    expect(claudeMd.indexOf(ROUTER_START)).toBeGreaterThan(claudeMd.indexOf("Custom rules"));
  });

  it("merges hooks into an existing .claude/settings.json without dropping keys", () => {
    fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
    fs.writeFileSync(
      path.join(root, ".claude/settings.json"),
      JSON.stringify({ model: "sonnet", hooks: { old: true } }),
    );
    install({ filter: MINIMAL });
    const settings = JSON.parse(fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8"));
    expect(settings.model).toBe("sonnet");
    expect(settings.hooks.PreToolUse).toBeDefined();
  });

  it("preserves an unparseable settings.json instead of clobbering it", () => {
    fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
    fs.writeFileSync(path.join(root, ".claude/settings.json"), "{ broken json !!");
    const { result } = install({ filter: MINIMAL });
    expect(result.skipped).toContain(".claude/settings.json");
    expect(fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8")).toBe("{ broken json !!");
  });

  it("never follows symlinked targets (F-4)", (t) => {
    const outside = path.join(os.tmpdir(), `spare-outside-${Date.now()}.json`);
    fs.writeFileSync(outside, "{\"user\":\"global-config\"}");
    fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
    const link = path.join(root, ".claude", "settings.json");
    try {
      fs.symlinkSync(outside, link, "file");
    } catch {
      // Windows without Developer Mode/admin cannot create file symlinks
      t.skip();
      return;
    }

    const { result } = install({ filter: MINIMAL });
    expect(result.skipped).toContain(".claude/settings.json");
    // the global-config file the link pointed at must be untouched
    expect(fs.readFileSync(outside, "utf8")).toBe("{\"user\":\"global-config\"}");
    fs.rmSync(outside, { force: true });
  });
});

describe("add", () => {
  it("extends an install and keeps the router listing both sets", () => {
    install({ filter: MINIMAL });
    const { skills } = loadCanonical(REPO_ROOT);
    const filter = targetFilter(["shield"], skills);

    const manifest = readManifest(root)!;
    const installed = new Set(manifest.skills.map((s) => s.name));
    const plan = planInstall({
      root,
      canonical: REPO_ROOT,
      harnessIds: ["claude"],
      skillFilter: (skill) => filter(skill) || installed.has(skill.name),
    });
    applyPlan(root, plan, { previous: manifest });

    expect(fs.existsSync(path.join(root, ".claude/skills/shield/sentinel/SKILL.md"))).toBe(true);
    const claudeMd = fs.readFileSync(path.join(root, "CLAUDE.md"), "utf8");
    expect(claudeMd).toContain("sentinel");
    expect(claudeMd).toContain("blueprint"); // still listed
    expect(readManifest(root)!.skills).toHaveLength(24);
  });

  it("rejects unknown targets", () => {
    const { skills } = loadCanonical(REPO_ROOT);
    expect(() => targetFilter(["nope"], skills)).toThrow(/unknown target/);
  });
});

describe("upgrade", () => {
  it("preserves locally-modified files and reports them", () => {
    install({ filter: MINIMAL });
    const skillPath = path.join(root, ".claude/skills/core/blueprint/SKILL.md");
    const manifest = readManifest(root) as Manifest;

    fs.writeFileSync(skillPath, "---\nname: spare-blueprint\ncommand: /spare:blueprint\nmodule: core\ndescription: locally edited\ntriggers: [x]\n---\n# edited");
    const { skills } = loadCanonical(REPO_ROOT);
    const installed = new Set(manifest.skills.map((s) => s.name));
    const plan = planInstall({
      root,
      canonical: REPO_ROOT,
      harnessIds: ["claude"],
      skillFilter: (skill) => installed.has(skill.name),
    });
    const result = applyPlan(root, plan, { previous: { ...manifest, version: VERSION } });

    expect(result.skipped).toContain(".claude/skills/core/blueprint/SKILL.md");
    expect(fs.readFileSync(skillPath, "utf8")).toContain("locally edited");
  });

  it("updates files the user did not touch", () => {
    install({ filter: MINIMAL });
    const manifest = readManifest(root)!;
    const before = fs.readFileSync(path.join(root, ".claude/agents/auditor.md"), "utf8");
    const { skills } = loadCanonical(REPO_ROOT);
    const installed = new Set(manifest.skills.map((s) => s.name));
    const plan = planInstall({
      root,
      canonical: REPO_ROOT,
      harnessIds: ["claude"],
      skillFilter: (skill) => installed.has(skill.name),
    });
    const result = applyPlan(root, plan, { previous: manifest });
    expect(result.skipped).toHaveLength(0);
    expect(fs.readFileSync(path.join(root, ".claude/agents/auditor.md"), "utf8")).toBe(before);
  });
});

describe("doctor", () => {
  it("reports a healthy install", () => {
    install({ filter: MINIMAL });
    const checks = runDoctorChecks(root, REPO_ROOT);
    const failing = checks.filter((check) => check.status === "fail");
    expect(failing).toEqual([]);
    expect(checks.find((c) => c.name === "canonical tree")!.status).toBe("ok");
    expect(checks.find((c) => c.name === "hooks")!.status).toBe("ok");
    expect(checks.find((c) => c.name === "router (claude)")!.status).toBe("ok");
  });

  it("flags missing hooks", () => {
    install({ filter: MINIMAL });
    fs.rmSync(path.join(root, ".spare/hooks/test-gate.mjs"));
    const checks = runDoctorChecks(root, REPO_ROOT);
    expect(checks.find((c) => c.name === "hooks")!.status).toBe("fail");
  });

  it("warns when nothing is installed", () => {
    const checks = runDoctorChecks(root, REPO_ROOT);
    expect(checks.find((c) => c.name === "install")!.status).toBe("warn");
  });
});
