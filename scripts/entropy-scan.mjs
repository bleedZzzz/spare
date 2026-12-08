#!/usr/bin/env node
// spare entropy-scan — quantitative AI-slop audit for a directory
// usage: node scripts/entropy-scan.mjs <dir> [--min-score N]
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const target = args[0];
const minFlag = args.indexOf("--min-score");
const minScore = minFlag !== -1 ? Number(args[minFlag + 1]) : null;

if (!target) {
  console.log("usage: node scripts/entropy-scan.mjs <dir> [--min-score N]");
  process.exit(2);
}

const EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py"]);
const SKIP = new Set(["node_modules", ".git", "dist", "build", ".venv", "coverage"]);
const files = [];

function collect(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (files.length >= 500) return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP.has(entry.name)) collect(full);
    } else if (EXTS.has(path.extname(entry.name))) {
      files.push(full);
    }
  }
}

const abs = path.resolve(process.cwd(), target);
if (!existsSafe(abs) || !statSync(abs).isDirectory()) {
  console.error(`✗ spare:entropy-scan — ${target} is not a directory`);
  process.exit(1);
}
function existsSafe(p) {
  try {
    statSync(p);
    return true;
  } catch {
    return false;
  }
}
collect(abs);

const EMPTY_CATCH = /catch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*)?\s*\}/g;
const FUNC_DEF = /\b(?:function|def)\s+([a-zA-Z_$][\w$]*)/g;

let totalLines = 0;
let commentLines = 0;
let emptyCatches = 0;
const helperCounts = new Map(); // name -> Set of files
const exportNames = new Map(); // name -> decl file
let allText = [];

for (const file of files) {
  const source = readFileSync(file, "utf8");
  const lines = source.split("\n");
  totalLines += lines.length;
  // accumulate only while the unused-export pass can still run (60k-line gate)
  if (totalLines <= 60000) allText.push(source);
  for (const line of lines) {
    const t = line.trim();
    if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*") || t.startsWith("#")) commentLines++;
  }
  emptyCatches += (source.match(EMPTY_CATCH) ?? []).length;
  for (const m of source.matchAll(FUNC_DEF)) {
    const set = helperCounts.get(m[1]) ?? new Set();
    set.add(file);
    helperCounts.set(m[1], set);
  }
  for (const m of source.matchAll(/export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const|let|var|interface|type|enum)\s+(\w+)/g)) {
    if (!exportNames.has(m[1])) exportNames.set(m[1], file);
  }
}

// unused-export heuristic: identifier appears exactly once across the tree
let unusedExports = 0;
const unusedSamples = [];
if (totalLines <= 60000) {
  const haystack = allText.join("\n");
  for (const [name, file] of exportNames) {
    const count = (haystack.match(new RegExp(`\\b${name}\\b`, "g")) ?? []).length;
    if (count <= 1) {
      unusedExports++;
      if (unusedSamples.length < 5) unusedSamples.push(name);
    }
  }
}

const duplicates = [...helperCounts.entries()]
  .filter(([, set]) => set.size >= 3)
  .sort((a, b) => b[1].size - a[1].size);

const commentRatio = totalLines > 0 ? Math.round((commentLines / totalLines) * 100) : 0;

// score: 100 minus weighted findings, clamped
let score = 100;
score -= Math.min(30, emptyCatches * 4);
score -= Math.min(20, duplicates.length * 6);
score -= Math.min(25, Math.floor(unusedExports / 2));
if (commentRatio > 40) score -= Math.min(25, (commentRatio - 40) / 2);
score = Math.max(0, Math.min(100, score));

const rel = (f) => path.relative(abs, f).replaceAll("\\", "/");
console.log(`✓ spare:entropy-scan — score ${score}/100 (${files.length} files, ${totalLines} lines)`);
console.log(`  empty/generic catches : ${emptyCatches}`);
console.log(`  duplicate helpers     : ${duplicates.length}${duplicates[0] ? ` (e.g. ${duplicates[0][0]} in ${duplicates[0][1].size} files)` : ""}`);
console.log(`  unused exports        : ${unusedExports}${unusedExports > 0 ? ` (e.g. ${unusedSamples.join(", ")})` : ""}`);
console.log(`  comment ratio         : ${commentRatio}%${commentRatio > 40 ? " (high)" : ""}`);

if (minScore !== null && score < minScore) {
  console.error(`✗ spare:entropy-scan — score ${score} below threshold ${minScore}`);
  process.exit(1);
}
