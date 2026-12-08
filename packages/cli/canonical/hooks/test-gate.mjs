// spare test-gate — runs the project's test runner; blocks on failure
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const WIN = process.platform === "win32";
// bound every gate run: a hung suite must not freeze a Stop hook forever
const GATE_TIMEOUT = Number(process.env.SPARE_GATE_TIMEOUT ?? 600_000);

function detectRunner() {
  if (existsSync("package.json")) {
    try {
      const pkg = JSON.parse(readFileSync("package.json", "utf8"));
      if (pkg.scripts && typeof pkg.scripts.test === "string" && pkg.scripts.test.trim() !== "") {
        const pm = existsSync("pnpm-lock.yaml")
          ? "pnpm"
          : existsSync("yarn.lock")
            ? "yarn"
            : "npm";
        return { cmd: pm, args: ["test"], via: `${pkg.scripts.test} (${pm})` };
      }
    } catch {
      // fall through to other runners
    }
  }
  if (existsSync("pyproject.toml") || existsSync("pytest.ini")) {
    return { cmd: "pytest", args: [], via: "pytest" };
  }
  if (existsSync("go.mod")) {
    return { cmd: "go", args: ["test", "./..."], via: "go test" };
  }
  if (existsSync("Cargo.toml")) {
    return { cmd: "cargo", args: ["test"], via: "cargo test" };
  }
  return null;
}

const runner = detectRunner();
if (!runner) {
  console.log("✓ spare:test-gate — no test runner detected, gate skipped");
  process.exit(0);
}

console.log(`→ spare:test-gate — running ${runner.via}`);
const result = spawnSync(runner.cmd, runner.args, {
  stdio: "inherit",
  // Security: shell:true is safe ONLY because cmd/args are fixed literals.
  // Never interpolate repo-derived strings into cmd or args here — with
  // shell:true they would be unescaped command injection on Windows.
  shell: WIN, // npm/pnpm are .cmd shims on Windows
  timeout: GATE_TIMEOUT,
});
if (result.status === null || result.error?.signal === "SIGTERM" || result.signal === "SIGTERM") {
  // spawnSync timeout or external kill — on Windows the killed shell may not
  // surface a signal, so a null status is treated as the timeout case
  console.error(`✗ spare:test-gate — timed out or terminated after ${Math.round(GATE_TIMEOUT / 1000)}s`);
  process.exit(2); // exit 2 = blocking for Claude Code hooks
}
if (result.status !== 0) {
  console.error(`✗ spare:test-gate — tests failed (exit ${result.status ?? 1})`);
  process.exit(2); // exit 2 = blocking for Claude Code hooks
}
console.log("✓ spare:test-gate — tests pass");
