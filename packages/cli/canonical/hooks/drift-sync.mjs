// spare drift-sync — architectural changes must update .architecture.md
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const block = process.argv.includes("--block") || process.env.SPARE_DRIFT_MODE === "block";

const CODE_DIRS = new Set([
  "src", "packages", "app", "lib", "server", "api",
  "db", "schema", "migrations", "infra", "services", "benchmarks",
]);

let changed = [];
try {
  changed = execFileSync("git", ["diff", "HEAD", "--name-only", "--no-color"], {
    encoding: "utf8",
    stdio: ["pipe", "pipe", "pipe"],
  })
    .split("\n")
    .map((line) => line.trim().replaceAll("\\", "/"))
    .filter(Boolean);
} catch {
  console.log("✓ spare:drift-sync — not a git repository, skipped");
  process.exit(0);
}

if (changed.length === 0) {
  console.log("✓ spare:drift-sync — no changes");
  process.exit(0);
}

if (!existsSync(".architecture.md")) {
  console.log("✓ spare:drift-sync — no .architecture.md ledger, nothing to sync");
  process.exit(0);
}

const ledgerUpdated = changed.includes(".architecture.md");
const structural = changed.filter((file) => {
  const [top] = file.split("/");
  return CODE_DIRS.has(top) || /(^|\/)(schema|migration)/i.test(file);
});

if (structural.length === 0 || ledgerUpdated) {
  console.log("✓ spare:drift-sync — ledger in sync");
  process.exit(0);
}

const verdict = block ? "✗" : "⚠";
console.error(
  `${verdict} spare:drift-sync — ${structural.length} structural file(s) changed without a .architecture.md update`,
);
console.error("  update the ledger or pass --block to enforce");
process.exit(block ? 2 : 0); // exit 2 = blocking for Claude Code hooks
