#!/usr/bin/env node
// spare hook runner — cross-platform dispatcher for hooks/*.mjs
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const HOOKS = ["secret-scan", "test-gate", "diff-guard", "type-lint-gate", "drift-sync"];

const [name, ...args] = process.argv.slice(2);

if (!name || name === "--help" || name === "-h") {
  console.log(`usage: node hooks/run.mjs <hook> [args...]\nhooks: ${HOOKS.join(", ")}`);
  process.exit(name ? 0 : 2);
}

const file = path.join(here, `${name}.mjs`);
if (!HOOKS.includes(name) || !existsSync(file)) {
  console.error(`✗ spare: unknown hook "${name}"`);
  process.exit(2);
}

const result = spawnSync(process.execPath, [file, ...args], { stdio: "inherit" });
process.exit(result.status ?? 1);
