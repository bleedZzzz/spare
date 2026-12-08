import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyPlan, planInstall, readManifest } from "../src/install.js";
import { ROUTER_END, ROUTER_START } from "../src/router.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

let root: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "spare-coexist-"));
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

const ALL = () => undefined;

function install(previous = readManifest(root)) {
  const plan = planInstall({ root, canonical: REPO_ROOT, harnessIds: ["claude"], skillFilter: ALL() });
  return applyPlan(root, plan, { previous });
}

// A third-party prompt pack's typical footprint: prose outside our markers
// plus its own hook wiring in settings.json.
const USER_CLAUDE_MD = `# Project rules

## Superpowers
At the start of a task, check the installed skills and invoke the matching one.

## Ponytail
You are a lazy senior developer. The best code is the code never written.

<!-- some-other-tool:start -->
custom block that must survive
<!-- some-other-tool:end -->
`;

const USER_SETTINGS = JSON.stringify(
  {
    model: "sonnet",
    hooks: {
      PreToolUse: [
        { matcher: "Bash", hooks: [{ type: "command", command: "node ~/.agents/hooks/superpowers.mjs" }] },
      ],
      Stop: [{ hooks: [{ type: "command", command: "node ~/.agents/hooks/ponytail-gate.mjs" }] }],
    },
  },
  null,
  2,
);

describe("coexistence with third-party packs", () => {
  it("init preserves foreign prose and tool blocks in CLAUDE.md", () => {
    fs.writeFileSync(path.join(root, "CLAUDE.md"), USER_CLAUDE_MD);
    install();
    const md = fs.readFileSync(path.join(root, "CLAUDE.md"), "utf8");
    expect(md).toContain("## Superpowers");
    expect(md).toContain("lazy senior developer");
    expect(md).toContain("custom block that must survive");
    expect(md).toContain(ROUTER_START);
    // router block appears exactly once even across repeated installs
    install();
    const twice = fs.readFileSync(path.join(root, "CLAUDE.md"), "utf8");
    expect(twice.split(ROUTER_START)).toHaveLength(2);
    expect(twice).toContain("## Superpowers");
  });

  it("init unions spare hooks with existing third-party hooks", () => {
    fs.mkdirSync(path.join(root, ".claude"), { recursive: true });
    fs.writeFileSync(path.join(root, ".claude/settings.json"), USER_SETTINGS);
    install();
    const settings = JSON.parse(fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8"));

    expect(settings.model).toBe("sonnet");
    const commands = (event: string) =>
      settings.hooks[event].flatMap((entry: { hooks: { command: string }[] }) =>
        entry.hooks.map((hook: { command: string }) => hook.command),
      );
    expect(commands("PreToolUse")).toContain("node ~/.agents/hooks/superpowers.mjs");
    expect(commands("Stop")).toContain("node ~/.agents/hooks/ponytail-gate.mjs");
    expect(commands("PreToolUse").join("\n")).toContain(".spare/hooks/run.mjs");
    expect(commands("Stop").filter((c: string) => c.includes(".spare/hooks/run.mjs"))).toHaveLength(4);

    // reinstall is idempotent: no duplicate spare hook entries
    install();
    const again = JSON.parse(fs.readFileSync(path.join(root, ".claude/settings.json"), "utf8"));
    const stopCommands = again.hooks.Stop.flatMap((e: { hooks: { command: string }[] }) =>
      e.hooks.map((h: { command: string }) => h.command),
    );
    expect(stopCommands.filter((c: string) => c.includes(".spare/hooks/run.mjs"))).toHaveLength(4);
  });
});
