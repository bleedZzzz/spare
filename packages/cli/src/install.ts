import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getAdapter } from "./adapters/index.js";
import { loadCanonical } from "./loader.js";
import { HOOK_FILES, SCRIPT_FILES } from "./paths.js";
import { mergeRouter } from "./router.js";
import type { Adapter, AdapterFile, Agent, ModuleName, Skill } from "./types.js";

export interface Manifest {
  version: string;
  harnesses: string[];
  skills: { name: string; module: ModuleName }[];
  agents: string[];
  /** path (target-relative, forward slashes) -> sha256 of installed contents */
  files: Record<string, string>;
}

export const MANIFEST_PATH = ".spare/manifest.json";

/** Entrypoint markdown files get router-merged, never overwritten. */
const MERGE_ENTRIES = new Set(["CLAUDE.md", "AGENTS.md", "GEMINI.md", ".opencode/AGENTS.md"]);

export interface InstallOptions {
  root: string;
  canonical: string;
  harnessIds: string[];
  /** Selection of skills to install; default installs everything loaded. */
  skillFilter?: (skill: Skill) => boolean;
}

export interface PlannedFile extends AdapterFile {
  merge?: "router" | "settings-json";
}

export interface InstallPlan {
  files: PlannedFile[];
  skills: Skill[];
  agents: Agent[];
  adapters: Adapter[];
}

function readIfExists(file: string): string | null {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

function sha256(contents: string): string {
  return crypto.createHash("sha256").update(contents).digest("hex");
}

/**
 * Merge spare hook wiring into the user's existing settings.json: user keys
 * win, and hook events are unioned by command string so third-party hooks
 * (Superpowers, Ponytail, personal git hooks) survive an install.
 */
export function mergeSettings(existingJson: string, incomingJson: string): string {
  const existing = JSON.parse(existingJson) as Record<string, unknown>;
  const incoming = JSON.parse(incomingJson) as Record<string, unknown>;
  const merged: Record<string, unknown> = { ...existing, ...incoming };

  const exHooks = existing.hooks as Record<string, unknown> | undefined;
  const inHooks = incoming.hooks as Record<string, unknown> | undefined;
  if (exHooks || inHooks) {
    const hooks: Record<string, unknown> = { ...exHooks, ...inHooks };
    for (const event of new Set([...Object.keys(exHooks ?? {}), ...Object.keys(inHooks ?? {})])) {
      const exEntries = exHooks?.[event];
      const inEntries = inHooks?.[event];
      if (Array.isArray(exEntries) && Array.isArray(inEntries)) {
        const seen = new Set(exEntries.map((entry) => JSON.stringify(entry)));
        hooks[event] = [...exEntries, ...inEntries.filter((entry) => !seen.has(JSON.stringify(entry)))];
      } else if (exEntries !== undefined && !Array.isArray(exEntries)) {
        // malformed existing value — never clobber user data with ours
        hooks[event] = exEntries;
      }
    }
    merged.hooks = hooks;
  }
  return JSON.stringify(merged);
}

/** Build the full write plan for an install: adapters + hooks + scripts. */
export function planInstall(opts: InstallOptions): InstallPlan {
  const { skills, agents, errors } = loadCanonical(opts.canonical);
  if (errors.length > 0) {
    throw new Error(`canonical tree invalid:\n${errors.join("\n")}`);
  }
  const selected = opts.skillFilter ? skills.filter(opts.skillFilter) : skills;

  const adapters: Adapter[] = [];
  for (const id of opts.harnessIds) {
    const adapter = getAdapter(id);
    if (!adapter) throw new Error(`unknown harness: ${id} (known: claude, cursor, codex, gemini, opencode, windsurf)`);
    adapters.push(adapter);
  }

  const files: PlannedFile[] = [];
  for (const adapter of adapters) {
    for (const file of adapter.compile({ skills: selected, agents, baseDir: opts.root })) {
      const merge = MERGE_ENTRIES.has(file.path)
        ? ("router" as const)
        : file.path.endsWith("settings.json")
          ? ("settings-json" as const)
          : undefined;
      files.push({ ...file, merge });
    }
  }

  for (const hook of HOOK_FILES) {
    const contents = readIfExists(path.join(opts.canonical, "hooks", hook));
    if (contents === null) throw new Error(`canonical hooks missing: hooks/${hook}`);
    files.push({ path: `.spare/hooks/${hook}`, contents });
  }
  for (const script of SCRIPT_FILES) {
    const contents = readIfExists(path.join(opts.canonical, "scripts", script));
    if (contents === null) throw new Error(`canonical scripts missing: scripts/${script}`);
    files.push({ path: `.spare/scripts/${script}`, contents });
  }

  return { files, skills: selected, agents, adapters };
}

export interface ApplyResult {
  written: string[];
  merged: string[];
  /** Locally modified since install — upgrade leaves these untouched. */
  skipped: string[];
  dryRun: boolean;
}

export function readManifest(root: string): Manifest | null {
  const raw = readIfExists(path.join(root, MANIFEST_PATH));
  if (raw === null) return null;
  try {
    return JSON.parse(raw) as Manifest;
  } catch {
    return null;
  }
}

function writeManifest(root: string, plan: InstallPlan, result: ApplyResult, previous: Manifest | null): void {
  const files: Record<string, string> = { ...(previous?.files ?? {}) };
  for (const file of plan.files) {
    if (result.skipped.includes(file.path)) continue; // keep old hash for overridden files
    files[file.path] = sha256(file.contents);
  }
  const manifest: Manifest = {
    version: previous?.version ?? "0.1.0",
    harnesses: plan.adapters.map((adapter) => adapter.id),
    skills: plan.skills.map((skill) => ({ name: skill.name, module: skill.module })),
    agents: plan.agents.map((agent) => agent.name),
    files,
  };
  const target = path.join(root, MANIFEST_PATH);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(manifest, null, 2)}\n`);
}

/**
 * Apply a plan to disk. Non-destructive by contract: markdown entrypoints
 * get router-merged, settings.json deep-ish merged, and files the user
 * modified since the last install (per manifest hashes) are skipped.
 */
export function applyPlan(
  root: string,
  plan: InstallPlan,
  opts: { dryRun?: boolean; previous?: Manifest | null } = {},
): ApplyResult {
  const result: ApplyResult = { written: [], merged: [], skipped: [], dryRun: Boolean(opts.dryRun) };

  for (const file of plan.files) {
    const target = path.join(root, file.path);
    // Security: never follow symlinks. A planted link (e.g. .claude/settings.json
    // -> ~/.claude/settings.json) would redirect a project-scoped install into
    // user-global config. Preserve and report, like any other user-owned file.
    try {
      if (fs.lstatSync(target).isSymbolicLink()) {
        result.skipped.push(file.path);
        continue;
      }
    } catch {
      // not present — normal install path
    }
    const existing = readIfExists(target);

    if (file.merge === "router") {
      const contents = existing === null ? file.contents : mergeRouter(existing, file.contents);
      if (contents === existing) continue; // router already up to date
      file.contents = contents;
      if (existing !== null) result.merged.push(file.path);
    } else if (file.merge === "settings-json" && existing !== null) {
      try {
        file.contents = `${mergeSettings(existing, file.contents)}\n`;
      } catch {
        // unparseable user settings — preserve the file, never clobber user data
        result.skipped.push(file.path);
        continue;
      }
    }

    const userModified =
      existing !== null &&
      file.merge === undefined &&
      opts.previous !== null &&
      opts.previous !== undefined &&
      opts.previous.files[file.path] !== undefined &&
      opts.previous.files[file.path] !== sha256(existing);

    if (userModified) {
      result.skipped.push(file.path);
      continue;
    }

    if (!result.dryRun) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, file.contents);
    }
    result.written.push(file.path);
  }

  if (!result.dryRun) {
    writeManifest(root, plan, result, opts.previous ?? null);
  }
  return result;
}
