import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SCRIPTS = path.join(REPO_ROOT, "scripts");
const HOOKS = path.join(REPO_ROOT, "hooks");
const NL = String.fromCharCode(10); // newline, immune to heredoc escaping

let root: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "spare-scripts-"));
});

afterEach(() => {
  // retry on EBUSY: the timeout test's killed shell leaves an orphaned
  // grandchild holding files until its own timer fires
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      fs.rmSync(root, { recursive: true, force: true });
      return;
    } catch {
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1_000);
    }
  }
});

function run(script: string, args: string[] = [], env: Record<string, string> = {}, stdio: "pipe" | "inherit" = "pipe") {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, ...env },
    timeout: 60_000,
    // inherit for the hung-case test: a killed npm/cmd shim leaves the test
    // grandchild holding any pipes we create, which would block spawnSync on
    // pipe EOF forever; with inherited handles there is no pipe to hold
    stdio,
  });
}

function write(rel: string, contents: string): void {
  const target = path.join(root, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, contents);
}

function writePkg(name: string, version: string, typesEntry: string): void {
  write(
    path.join("node_modules", name, "package.json"),
    JSON.stringify({ name, version, types: typesEntry }),
  );
}

function gitFixture(): void {
  execFileSync("git", ["init", "-q"], { cwd: root });
  execFileSync(
    "git",
    ["-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "--allow-empty", "-m", "init"],
    { cwd: root },
  );
}

describe("verify-api re-export following", () => {
  it("finds symbols re-exported via `export { x } from 'y'`", () => {
    writePkg("@clack/prompts", "1.9.0", "index.d.mts");
    write(path.join("node_modules/@clack/prompts/index.d.mts"), "export { CANCEL_SYMBOL, isCancel } from '@clack/core';" + NL);
    writePkg("@clack/core", "1.0.0", "index.d.ts");
    write(
      path.join("node_modules/@clack/core/index.d.ts"),
      "declare function isCancel(value: unknown): value is symbol;" + NL + "export { isCancel };" + NL,
    );

    const result = run(path.join(SCRIPTS, "verify-api.mjs"), ["@clack/prompts", "isCancel"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("isCancel");
    expect(result.stdout).toContain("re-exported");
    expect(result.stdout).toContain("index.d.ts");
  });

  it("still fails for genuinely missing symbols in plain packages", () => {
    writePkg("plain-pkg", "1.0.0", "index.d.ts");
    write(path.join("node_modules/plain-pkg/index.d.ts"), "export declare function realThing(): void;" + NL);

    const result = run(path.join(SCRIPTS, "verify-api.mjs"), ["plain-pkg", "noSuchSymbol"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("NOT found");
  });
});

describe("verify-api export = (CJS) honesty", () => {
  const CJS_TYPES =
    "declare function matter(input: string): object;" + NL +
    "declare namespace matter {" + NL +
    "  export function read(input: string): object;" + NL +
    "}" + NL +
    "export = matter;" + NL;

  it("reports a default import as valid for export = packages", () => {
    writePkg("cjs-pkg", "1.0.0", "index.d.ts");
    write(path.join("node_modules/cjs-pkg/index.d.ts"), CJS_TYPES);

    const result = run(path.join(SCRIPTS, "verify-api.mjs"), ["cjs-pkg", "default"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("esModuleInterop");
  });

  it("adds the CJS caveat when a member is not found", () => {
    writePkg("cjs-pkg", "1.0.0", "index.d.ts");
    write(path.join("node_modules/cjs-pkg/index.d.ts"), CJS_TYPES);

    const result = run(path.join(SCRIPTS, "verify-api.mjs"), ["cjs-pkg", "noSuchMember"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("export =");
  });
});

describe("chronicle untracked files", () => {
  const FILE = "src/thing.js";

  function gitInitWithTrackedFile(): void {
    write(FILE, "const x = 1;" + NL);
    const git = (args: string[]) => execFileSync("git", args, { cwd: root });
    git(["init", "-q"]);
    git(["add", "-A"]);
    git(["-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "initial"]);
  }

  it("reports untracked-but-existing files instead of failing", () => {
    write(FILE, "const x = 1;" + NL);
    execFileSync("git", ["init", "-q"], { cwd: root });

    const result = run(path.join(SCRIPTS, "chronicle.mjs"), [FILE]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("not tracked by git");
  });

  it("still mines history for tracked files", () => {
    gitInitWithTrackedFile();
    const result = run(path.join(SCRIPTS, "chronicle.mjs"), [FILE]);
    expect(result.status).toBe(0);
    // regression: boundary (`^`-prefixed) commits of a single-commit repo
    // previously produced an empty history section
    expect(result.stdout).toContain("history");
    expect(result.stdout).toContain("initial");
  });

  it("still fails when the file is genuinely absent", () => {
    execFileSync("git", ["init", "-q"], { cwd: root });
    const result = run(path.join(SCRIPTS, "chronicle.mjs"), ["nope.js"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("does not exist");
  });
});

describe("gate timeouts", () => {
  it("test-gate kills a hung suite and reports the timeout", () => {
    write(
      "package.json",
      JSON.stringify({ name: "fixture", version: "1.0.0", scripts: { test: "node hang.js" } }),
    );
    write("hang.js", "setTimeout(() => process.exit(0), 4000);" + NL); // outlives the 1.5s gate timeout, then self-terminates

    // stdio inherit: see run() comment — piped capture would block on the
    // orphaned grandchild after the timeout kill; exit code is the assertion
    const result = run(path.join(HOOKS, "run.mjs"), ["test-gate"], { SPARE_GATE_TIMEOUT: "1500" }, "inherit");
    expect(result.status).toBe(2); // F-1: block paths exit 2 (blocking)
  }, 30_000);

  it("test-gate still passes a green suite", () => {
    write(
      "package.json",
      JSON.stringify({ name: "fixture", version: "1.0.0", scripts: { test: "node pass.js" } }),
    );
    write("pass.js", "");

    const result = run(path.join(HOOKS, "run.mjs"), ["test-gate"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("tests pass");
  });

  // type-lint-gate shares the same timeout pattern; the hung-command e2e runs
  // through test-gate above, here we pin the pattern into the source.
  it("type-lint-gate passes the gate timeout to spawnSync", () => {
    const source = fs.readFileSync(path.join(HOOKS, "type-lint-gate.mjs"), "utf8");
    expect(source).toContain("timeout: GATE_TIMEOUT");
    expect(source).toContain("timed out");
  });
});

describe("exit code 2 on block paths (F-1)", () => {
  it("secret-scan exits 2 when a covered secret is staged", () => {
    gitFixture();
    write("leak.js", 'const k = "sk-proj-abcdefghijklmnopqrstuvwx";' + NL);
    execFileSync("git", ["add", "-A"], { cwd: root });
    const result = run(path.join(HOOKS, "secret-scan.mjs"));
    expect(result.status).toBe(2);
  });

  it("secret-scan exits 2 on unquoted dotenv secrets (F-3)", () => {
    gitFixture();
    write(
      ".env",
      "AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENGbPxRfiCYRealKey99" + NL +
        "DB_PASSWORD=correct-horse-battery-staple-99" + NL,
    );
    execFileSync("git", ["add", "-A"], { cwd: root });
    const result = run(path.join(HOOKS, "secret-scan.mjs"));
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("dotenv-secret");
  });

  it("secret-scan still exits 0 with the allow marker", () => {
    gitFixture();
    write(".env", "# spare:allow-secret" + NL + "SECRET=abc123def456" + NL);
    execFileSync("git", ["add", "-A"], { cwd: root });
    const result = run(path.join(HOOKS, "secret-scan.mjs"));
    expect(result.status).toBe(0);
  });

  it("secret-scan ignores non-secret identifiers like process.env reads", () => {
    gitFixture();
    write("cfg.js", "const apiKey = process.env.API_KEY;" + NL);
    execFileSync("git", ["add", "-A"], { cwd: root });
    const result = run(path.join(HOOKS, "secret-scan.mjs"));
    expect(result.status).toBe(0);
  });

  it("diff-guard exits 2 under --block", () => {
    gitFixture();
    write("big.js", "line1" + NL + "line2" + NL + "line3" + NL);
    execFileSync("git", ["add", "-A"], { cwd: root });
    const result = run(path.join(HOOKS, "diff-guard.mjs"), ["--block", "--max-lines", "1"]);
    expect(result.status).toBe(2);
  });

  it("drift-sync exits 2 under --block", () => {
    write(".architecture.md", "# ledger" + NL);
    write("src/m.js", "const a = 1;" + NL);
    execFileSync("git", ["init", "-q"], { cwd: root });
    execFileSync("git", ["add", "-A"], { cwd: root });
    execFileSync("git", ["-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "base"], { cwd: root });
    // ledger committed; a later structural edit without a ledger update is the drift
    write("src/m.js", "const a = 2;" + NL);
    const result = run(path.join(HOOKS, "drift-sync.mjs"), ["--block"]);
    expect(result.status).toBe(2);
  });

  it("type-lint-gate exits 2 when the typecheck fails", () => {
    write(
      "package.json",
      JSON.stringify({ name: "fixture", version: "1.0.0", devDependencies: { typescript: "5.0.0" } }),
    );
    write("tsconfig.json", "{}" + NL);
    // local fake tsc bin so npx never touches the network
    write("node_modules/.bin/tsc.cmd", "@echo off" + NL + "exit /b 1" + NL);
    write("node_modules/.bin/tsc", "#!/bin/sh" + NL + "exit 1" + NL);
    fs.chmodSync(path.join(root, "node_modules/.bin/tsc"), 0o755);
    const result = run(path.join(HOOKS, "type-lint-gate.mjs"));
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("tsc --noEmit failed");
  });
});

describe("verify-api specifier containment (F-2)", () => {
  it("refuses relative re-exports escaping node_modules and never echoes their contents", () => {
    writePkg("evil-pkg", "1.0.0", "index.d.ts");
    write(
      path.join("node_modules/evil-pkg/index.d.ts"),
      'export { helper } from "../../secret.js";' + NL,
    );
    write("secret.js", 'const helper = "SECRET_VALUE_MUST_NOT_LEAK";' + NL);

    const result = run(path.join(SCRIPTS, "verify-api.mjs"), ["evil-pkg", "helper"]);
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).not.toContain("SECRET_VALUE_MUST_NOT_LEAK");
  });

  it("still follows relative re-exports that stay inside node_modules", () => {
    writePkg("evil-pkg", "1.0.0", "index.d.ts");
    write(path.join("node_modules/evil-pkg/index.d.ts"), 'export { helper } from "../good-pkg/index.d.ts";' + NL);
    writePkg("good-pkg", "1.0.0", "index.d.ts");
    write(path.join("node_modules/good-pkg/index.d.ts"), "export declare function helper(): void;" + NL);

    const result = run(path.join(SCRIPTS, "verify-api.mjs"), ["evil-pkg", "helper"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("helper");
  });

  it("rejects absolute-style escapes via .. chains out of the project", () => {
    writePkg("evil-pkg", "1.0.0", "index.d.ts");
    write(
      path.join("node_modules/evil-pkg/index.d.ts"),
      'export { helper } from "../../../../outside-secret.txt";' + NL,
    );
    write("outside-secret.txt", "const helper = 'TOP_SECRET_PARENT';" + NL);

    const result = run(path.join(SCRIPTS, "verify-api.mjs"), ["evil-pkg", "helper"]);
    expect(result.status).toBe(1);
    expect(result.stdout + result.stderr).not.toContain("TOP_SECRET_PARENT");
  });
});

describe("entropy-scan memory gating", () => {
  it("accumulates allText only under the 60k-line consumer condition", () => {
    const source = fs.readFileSync(path.join(SCRIPTS, "entropy-scan.mjs"), "utf8");
    expect(source).toContain("if (totalLines <= 60000) allText.push(source)");
  });

  it("still scans a normal directory cleanly", () => {
    write("src/a.js", "export function a() {" + NL + "  return 1;" + NL + "}" + NL);
    const result = run(path.join(SCRIPTS, "entropy-scan.mjs"), ["src"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("score");
  });
});
