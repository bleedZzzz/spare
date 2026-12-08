// spare type-lint-gate — runs the project's detected typechecker and linter
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const WIN = process.platform === "win32";

function readPkg() {
  if (!existsSync("package.json")) return {};
  try {
    return JSON.parse(readFileSync("package.json", "utf8"));
  } catch {
    return {};
  }
}

function detectChecks() {
  const checks = [];
  const pkg = readPkg();
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };

  if (existsSync("tsconfig.json") || deps.typescript) {
    checks.push({ name: "tsc --noEmit", cmd: "npx", args: ["tsc", "--noEmit"] });
  }
  if (existsSync("biome.json") || existsSync("biome.jsonc") || deps["@biomejs/biome"]) {
    checks.push({ name: "biome check .", cmd: "npx", args: ["biome", "check", "."] });
  }
  if (
    existsSync("eslint.config.js") ||
    existsSync("eslint.config.mjs") ||
    existsSync(".eslintrc.json") ||
    existsSync(".eslintrc.js") ||
    deps.eslint
  ) {
    checks.push({ name: "eslint .", cmd: "npx", args: ["eslint", "."] });
  }
  if (existsSync("pyproject.toml")) {
    const pyproject = readFileSync("pyproject.toml", "utf8");
    if (pyproject.includes("[tool.ruff]")) {
      checks.push({ name: "ruff check .", cmd: "ruff", args: ["check", "."] });
    }
  }
  if (existsSync("go.mod")) {
    checks.push({ name: "go vet ./...", cmd: "go", args: ["vet", "./..."] });
  }
  return checks;
}

const checks = detectChecks();
if (checks.length === 0) {
  console.log("✓ spare:type-lint-gate — no typechecker or linter detected, gate skipped");
  process.exit(0);
}

let failed = false;
for (const check of checks) {
  console.log(`→ spare:type-lint-gate — ${check.name}`);
  const result = spawnSync(check.cmd, check.args, {
    stdio: "inherit",
    shell: WIN, // npx is a .cmd shim on Windows
  });
  if (result.status !== 0) {
    console.error(`✗ spare:type-lint-gate — ${check.name} failed`);
    failed = true;
  }
}

process.exit(failed ? 1 : 0);
