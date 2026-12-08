#!/usr/bin/env node
// spare verify-api — ground an API symbol in the *installed* package's .d.ts/.pyi
// usage: node scripts/verify-api.mjs <package> [symbol]
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const [pkg, symbol] = process.argv.slice(2);

if (!pkg) {
  console.log("usage: node scripts/verify-api.mjs <package> [symbol]");
  process.exit(2);
}

function findNodeModules(dir, depth = 0) {
  if (depth > 6) return null;
  const candidate = path.join(dir, "node_modules");
  if (existsSync(candidate)) return candidate;
  const parent = path.dirname(dir);
  if (parent === dir) return null;
  return findNodeModules(parent, depth + 1);
}

// pnpm nests packages under node_modules/.pnpm/<pkg>@<ver>/node_modules/<pkg>
function pnpmFallback(nm, pkg) {
  const store = path.join(nm, ".pnpm");
  if (!existsSync(store)) return null;
  const prefix = `${pkg.replaceAll("/", "+")}@`;
  for (const entry of readdirSync(store)) {
    if (entry.startsWith(prefix)) {
      const candidate = path.join(store, entry, "node_modules", pkg);
      if (existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function walk(dir, suffix, out, budget) {
  if (out.length >= budget) return;
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (out.length >= budget) return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === ".git" || entry.name === "node_modules") continue;
      walk(full, suffix, out, budget);
    } else if (entry.name.endsWith(suffix)) {
      out.push(full);
    }
  }
}

const root = process.cwd();
const nm = findNodeModules(root);
let pkgDir = nm && existsSync(path.join(nm, pkg)) ? path.join(nm, pkg) : null;
if (!pkgDir && nm) pkgDir = pnpmFallback(nm, pkg);
let version = null;
let typeFiles = [];

if (pkgDir) {
  try {
    const manifest = JSON.parse(readFileSync(path.join(pkgDir, "package.json"), "utf8"));
    version = manifest.version ?? null;
    const typesEntry = manifest.types ?? manifest.typings ?? "index.d.ts";
    const entry = path.join(pkgDir, typesEntry);
    typeFiles = statSync(entry)?.isFile() ? [entry] : [];
  } catch {
    // fall through to walking the package dir
  }
  if (typeFiles.length === 0) {
    const found = [];
    walk(pkgDir, ".d.ts", found, 200);
    typeFiles = found;
  }
}

// best-effort python stubs
if (typeFiles.length === 0) {
  const venv = ["venv", ".venv"].map((name) => path.join(root, name)).find(existsSync);
  if (venv) {
    const stubs = [];
    walk(venv, ".pyi", stubs, 200);
    typeFiles = stubs.filter((file) => file.toLowerCase().includes(pkg.toLowerCase()));
  }
}

if (version === null && typeFiles.length === 0) {
  console.error(`✗ spare:verify-api — ${pkg} not installed (no node_modules entry or stubs found)`);
  process.exit(1);
}

const DECL = new RegExp(
  `\\b(export\\s+)?(declare\\s+)?(default\\s+)?(async\\s+)?(function|class|interface|type|enum|const|let|var|def)\\s+${symbol}\\b`,
);

if (!symbol) {
  console.log(`✓ spare:verify-api — ${pkg}@${version ?? "?"} (${typeFiles.length} type file(s))`);
  console.log("  pass a symbol to print its exact installed declaration");
  process.exit(0);
}

const hits = [];
for (const file of typeFiles) {
  const lines = readFileSync(file, "utf8").split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (DECL.test(lines[i])) {
      const text = lines[i].trim().slice(0, 160);
      hits.push(`  ${text}\n    ← ${path.relative(root, file)}:${i + 1}`);
      if (hits.length >= 20) break;
    }
  }
  if (hits.length >= 20) break;
}

if (hits.length === 0) {
  console.error(`✗ spare:verify-api — ${symbol} NOT found in ${pkg}@${version ?? "?"} type definitions`);
  console.error("  do not use this symbol; check the installed version's real API surface");
  process.exit(1);
}

console.log(`✓ spare:verify-api — ${pkg}@${version ?? "?"} — ${symbol}`);
console.log(hits.join("\n"));
