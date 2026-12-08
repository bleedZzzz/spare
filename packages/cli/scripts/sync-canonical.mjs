// Copies the canonical tree (skills, agents, hooks, scripts) into the
// package so the published CLI ships its own source of truth.
import { cpSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(pkgRoot, "..", "..");
const canonical = path.join(pkgRoot, "canonical");

for (const dir of ["skills", "agents", "hooks", "scripts"]) {
  const target = path.join(canonical, dir);
  rmSync(target, { recursive: true, force: true });
  cpSync(path.join(repoRoot, dir), target, { recursive: true });
}
console.log("canonical tree synced into packages/cli/canonical");
