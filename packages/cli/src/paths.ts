import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** CLI version, kept in step with packages/cli/package.json. */
export const VERSION = "0.1.2";

/**
 * Locate the canonical tree (skills/, agents/, hooks/, scripts/) that ships
 * inside the package as `canonical/`. Overridable with SPARE_CANONICAL for
 * development against the repo sources.
 */
export function canonicalRoot(): string {
  if (process.env.SPARE_CANONICAL) return path.resolve(process.env.SPARE_CANONICAL);
  let dir = path.dirname(fileURLToPath(import.meta.url));
  for (let depth = 0; depth < 4; depth++) {
    const candidate = path.join(dir, "canonical");
    if (existsSync(path.join(candidate, "skills"))) return candidate;
    dir = path.dirname(dir);
  }
  throw new Error("canonical tree not found — rebuild the package or set SPARE_CANONICAL");
}

export const HOOK_FILES = [
  "run.mjs",
  "secret-scan.mjs",
  "test-gate.mjs",
  "diff-guard.mjs",
  "type-lint-gate.mjs",
  "drift-sync.mjs",
] as const;

export const SCRIPT_FILES = [
  "verify-api.mjs",
  "chronicle.mjs",
  "distill.mjs",
  "entropy-scan.mjs",
] as const;
