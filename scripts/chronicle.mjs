#!/usr/bin/env node
// spare chronicle — mine git history for a file/range so agents never
// "simplify" away a deliberate fix
// usage: node scripts/chronicle.mjs <file> [start] [end]
import { execFileSync } from "node:child_process";

function git(args) {
  try {
    return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["pipe", "pipe", "pipe"] });
  } catch {
    return "";
  }
}

const [file, startArg, endArg] = process.argv.slice(2);
if (!file) {
  console.log("usage: node scripts/chronicle.mjs <file> [start] [end]");
  process.exit(2);
}

if (!existsSafe(file)) {
  console.error(`✗ spare:chronicle — ${file} does not exist`);
  process.exit(1);
}

function existsSafe(p) {
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", p], { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

const range = startArg ? `-L${startArg},${endArg ?? startArg}:` : null;
const warnings = [];

// 1. commits that last touched the range (or whole file)
let blameOut = "";
if (range) {
  blameOut = git(["blame", range, "--", file]);
} else {
  blameOut = git(["blame", "--", file]);
}
const shas = [...new Set(blameOut.match(/^[0-9a-f]{7,}/gm ?? []))].slice(0, 20);

const commits = [];
for (const sha of shas) {
  const meta = git(["show", "-s", "--format=%h %ad %s", "--date=short", sha]).trim();
  if (meta) commits.push(meta);
}

// 2. revert / hotfix commits that touched this file
const log = git(["log", "-i", "--grep=revert", "--grep=hotfix", "--grep=rollback", "--oneline", "--", file]);
for (const line of log.split("\n")) {
  if (line.trim() !== "") warnings.push(`  ⚠ ${line.trim()}`);
}

console.log(`✓ spare:chronicle — ${file}${range ? ` lines ${startArg}-${endArg ?? startArg}` : ""}`);
if (commits.length > 0) {
  console.log("  history:");
  console.log(commits.map((c) => `  · ${c}`).join("\n"));
}
if (warnings.length > 0) {
  console.log("  deliberate fixes / reverts touching this file — do not undo them silently:");
  console.log(warnings.join("\n"));
} else {
  console.log("  no revert/hotfix commits found for this file");
}
