// spare diff-guard — warns or blocks when a diff is too large or too spread
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const flag = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

const has = (name) => args.includes(name);
const block = has("--block") || process.env.SPARE_DIFF_MODE === "block";
const maxLines = Number(flag("--max-lines") ?? process.env.SPARE_DIFF_MAX_LINES ?? 400);
const maxFiles = Number(flag("--max-files") ?? process.env.SPARE_DIFF_MAX_FILES ?? 20);

let numstat = "";
try {
  numstat = execFileSync("git", ["diff", "HEAD", "--numstat", "--no-color"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["pipe", "pipe", "pipe"],
  });
} catch {
  console.log("✓ spare:diff-guard — not a git repository, skipped");
  process.exit(0);
}

let lines = 0;
const files = [];
for (const row of numstat.split("\n")) {
  if (row.trim() === "") continue;
  const [added, deleted, file] = row.split("\t");
  if (added === "-" || deleted === "-") continue; // binary
  lines += Number(added) + Number(deleted);
  files.push(file);
}

const verdict = block ? "✗" : "⚠";
if (lines > maxLines || files.length > maxFiles) {
  const reasons = [];
  if (lines > maxLines) reasons.push(`${lines} changed lines (limit ${maxLines})`);
  if (files.length > maxFiles) reasons.push(`${files.length} files (limit ${maxFiles})`);
  console.error(`${verdict} spare:diff-guard — ${reasons.join(", ")}`);
  console.error("  split the change or raise the limit with --max-lines/--max-files");
  process.exit(block ? 2 : 0); // exit 2 = blocking for Claude Code hooks
}

console.log(`✓ spare:diff-guard — ${lines} lines across ${files.length} files`);
