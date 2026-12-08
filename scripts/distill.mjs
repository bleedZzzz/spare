#!/usr/bin/env node
// spare distill — compress a subsystem into a structural skeleton
// usage: node scripts/distill.mjs <dir-or-file> [--max-lines N]
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const target = args[0];
const maxFlag = args.indexOf("--max-lines");
const maxLines = Number(maxFlag !== -1 ? args[maxFlag + 1] : 150) || 150;

if (!target) {
  console.log("usage: node scripts/distill.mjs <dir-or-file> [--max-lines N]");
  process.exit(2);
}

const ROOT = process.cwd();
const EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py"]);
const files = [];

function collect(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (files.length >= 300) return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", ".git", "dist", "build", ".venv", "coverage"].includes(entry.name)) continue;
      collect(full);
    } else if (EXTS.has(path.extname(entry.name))) {
      files.push(full);
    }
  }
}

const abs = path.resolve(ROOT, target);
if (!existsSafe(abs)) {
  console.error(`✗ spare:distill — ${target} does not exist`);
  process.exit(1);
}
if (statSync(abs).isFile()) files.push(abs);
else collect(abs);

function existsSafe(p) {
  try {
    statSync(p);
    return true;
  } catch {
    return false;
  }
}

const EXPORTS = [
  /^export\s+(?:default\s+)?(?:async\s+)?function\s+(\w+)\s*\([^)]*/s,
  /^export\s+(?:default\s+)?class\s+(\w+)/,
  /^export\s+(?:const|let|var)\s+(\w+)/,
  /^export\s+interface\s+(\w+)/,
  /^export\s+type\s+(\w+)\s*=/,
  /^export\s+enum\s+(\w+)/,
  /^export\s+\{([^}]+)\}/,
];
const IMPORT = /(?:from\s+|import\s+)["'](\.[^"']+)["']/g;
const PY_DEF = /^\s*(?:def|class)\s+(\w+)/;

const out = [];
let printed = 0;
let truncated = false;

for (const file of files) {
  if (printed >= maxLines) {
    truncated = true;
    break;
  }
  const rel = path.relative(ROOT, file).replaceAll("\\", "/");
  const source = readFileSync(file, "utf8");
  const lines = source.split("\n");
  const summary = [`  ${rel} (${lines.length} lines)`];

  const edges = new Set();
  for (const line of lines) {
    for (const match of line.matchAll(IMPORT)) edges.add(match[1]);
  }
  if (edges.size > 0) summary.push(`    imports: ${[...edges].slice(0, 8).join(", ")}`);

  const names = [];
  for (const line of lines) {
    let matched = false;
    for (const pattern of EXPORTS) {
      const m = line.match(pattern);
      if (m) {
        if (pattern.source.includes("\\{")) {
          names.push(...m[1].split(",").map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean));
        } else {
          names.push(m[1]);
        }
        summary.push(`    ${line.trim().slice(0, 140)}`);
        matched = true;
        break;
      }
    }
    if (!matched && file.endsWith(".py")) {
      const m = line.match(PY_DEF);
      if (m) summary.push(`    ${line.trim().slice(0, 140)}`);
    }
  }
  if (names.length > 0) summary.push(`    exports: ${names.join(", ")}`);

  if (summary.length > 1) {
    for (const line of summary) {
      if (printed >= maxLines) {
        truncated = true;
        break;
      }
      out.push(line);
      printed++;
    }
  }
}

console.log(`✓ spare:distill — ${files.length} file(s)${truncated ? " (truncated)" : ""}`);
console.log(out.join("\n") || "  nothing to distill");
