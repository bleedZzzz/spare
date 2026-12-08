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
    walk(pkgDir, ".d.mts", found, 200);
    walk(pkgDir, ".d.cts", found, 200);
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
const REEXPORT_FROM = /^export\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/;
const REEXPORT_BARE = /^export\s*\{([^}]*)\}\s*;?\s*$/;
const EXPORT_ASSIGN = /export\s*=\s*\w+/;

if (!symbol) {
  console.log(`✓ spare:verify-api — ${pkg}@${version ?? "?"} (${typeFiles.length} type file(s))`);
  console.log("  pass a symbol to print its exact installed declaration");
  process.exit(0);
}

const hits = [];
let isCjsExportAssign = false;

for (const file of typeFiles) {
  const lines = readFileSync(file, "utf8").split("\n");
  if (!isCjsExportAssign && lines.some((line) => EXPORT_ASSIGN.test(line))) {
    isCjsExportAssign = true;
  }
  for (let i = 0; i < lines.length; i++) {
    if (DECL.test(lines[i])) {
      const text = lines[i].trim().slice(0, 160);
      hits.push(`  ${text}\n    ← ${path.relative(root, file)}:${i + 1}`);
      if (hits.length >= 20) break;
    }
  }
  if (hits.length >= 20) break;
}

// Re-exported symbols (`export { x } from 'y'`) carry no declaration keyword
// on the re-export line — follow one hop into the source package before
// declaring a symbol missing.
function resolveSpecifier(spec, fromFile) {
  if (spec.startsWith(".")) {
    const resolved = path.resolve(path.dirname(fromFile), spec);
    // Security: a relative specifier is attacker-controlled content from the
    // declaring package's types. Contain it inside the nearest node_modules
    // root so a crafted `export { x } from "../../../.env"` can never make us
    // read (and echo) files outside the dependency tree.
    let dir = path.dirname(fromFile);
    let nmRoot = null;
    while (true) {
      if (path.basename(dir) === "node_modules") {
        nmRoot = dir;
        break;
      }
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    if (!nmRoot) return null;
    const rel = path.relative(nmRoot, resolved);
    if (rel.startsWith("..") || path.isAbsolute(rel)) return null;
    return existsSync(resolved) ? resolved : null;
  }
  let dir = path.dirname(fromFile);
  while (true) {
    if (path.basename(dir) === "node_modules") {
      const candidate = path.join(dir, spec);
      return existsSync(candidate) ? candidate : null;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

const TYPE_FILE = /\.(d\.ts|d\.mts|d\.cts)$/;

function typeFilesFor(target) {
  if (!target) return [];
  if (statSync(target).isFile()) {
    // Security: only declaration files are ever read via re-export following
    return TYPE_FILE.test(target) ? [target] : [];
  }
  let files = [];
  try {
    const manifest = JSON.parse(readFileSync(path.join(target, "package.json"), "utf8"));
    const entry = manifest.types ?? manifest.typings ?? "index.d.ts";
    const entryPath = path.join(target, entry);
    if (statSync(entryPath).isFile()) files = [entryPath];
  } catch {
    // walk below
  }
  if (files.length === 0) {
    walk(target, ".d.ts", files, 100);
    walk(target, ".d.mts", files, 100);
    walk(target, ".d.cts", files, 100);
  }
  return files;
}

const reexportHits = [];
if (hits.length === 0) {
  outer: for (const file of typeFiles) {
    const lines = readFileSync(file, "utf8").split("\n");
    for (let i = 0; i < lines.length; i++) {
      const fromMatch = lines[i].match(REEXPORT_FROM);
      const bareMatch = fromMatch ? null : lines[i].match(REEXPORT_BARE);
      const names = (fromMatch ?? bareMatch)?.[1]
        ?.split(",")
        .map((name) => name.trim().split(/\s+as\s+/)[0]);
      if (!names || !names.includes(symbol)) continue;

      if (fromMatch) {
        const target = resolveSpecifier(fromMatch[2], file);
        for (const source of typeFilesFor(target)) {
          const sourceLines = readFileSync(source, "utf8").split("\n");
          for (let j = 0; j < sourceLines.length; j++) {
            if (DECL.test(sourceLines[j])) {
              reexportHits.push(
                `  ${sourceLines[j].trim().slice(0, 160)}\n    ← ${path.relative(root, source)}:${j + 1} (re-exported via "${fromMatch[2]}")`,
              );
              if (reexportHits.length >= 20) break outer;
            }
          }
        }
        if (reexportHits.length > 0) break outer;
      } else {
        // bare re-export: symbol is part of the package's public surface even
        // if its definition file was outside the walked set
        reexportHits.push(`  (re-exported from ${path.relative(root, file)}:${i + 1} — definition lives in another file of this package)`);
        break outer;
      }
    }
  }
}

if (hits.length === 0 && reexportHits.length === 0) {
  if (symbol === "default" && isCjsExportAssign) {
    console.log(`✓ spare:verify-api — ${pkg}@${version ?? "?"} — default import`);
    console.log("  CJS package (`export =`): the default import is valid via esModuleInterop");
    process.exit(0);
  }
  console.error(`✗ spare:verify-api — ${symbol} NOT found in ${pkg}@${version ?? "?"} type definitions`);
  if (isCjsExportAssign) {
    console.error("  note: this package uses `export =` (CJS); namespace members may not be visible to this search — inspect the .d.ts directly");
  }
  console.error("  do not use this symbol; check the installed version's real API surface");
  process.exit(1);
}

console.log(`✓ spare:verify-api — ${pkg}@${version ?? "?"} — ${symbol}`);
console.log([...hits, ...reexportHits].join("\n"));
