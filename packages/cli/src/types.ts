export type ModuleName =
  | "vanguard"
  | "core"
  | "forge"
  | "verify"
  | "shield"
  | "studio"
  | "ship";

export const MODULES: readonly ModuleName[] = [
  "vanguard",
  "core",
  "forge",
  "verify",
  "shield",
  "studio",
  "ship",
];

export interface SkillHooks {
  pre?: string;
  post?: string;
}

/** A canonical skill parsed from `skills/<module>/<skill-name>/SKILL.md`. */
export interface Skill {
  /** `spare-<skill-name>` */
  name: string;
  /** `/spare:<skill-name>` */
  command: string;
  module: ModuleName;
  /** 1-sentence crisp description, max 140 chars */
  description: string;
  triggers: string[];
  hooks?: SkillHooks;
  /** Optional companion script path, e.g. `scripts/verify-api.mjs` */
  script?: string;
  /** Markdown body below the frontmatter */
  body: string;
  /** Source path, relative to the canonical root */
  path: string;
}

/** A canonical subagent parsed from `agents/<agent-name>.md`. */
export interface Agent {
  name: string;
  role: string;
  mode: "read-only" | "read-write";
  description: string;
  tools: string[];
  body: string;
  path: string;
}

export interface LoadResult {
  skills: Skill[];
  agents: Agent[];
  /** Human-readable validation failures; empty when clean. */
  errors: string[];
}

export type PresetModules = readonly ModuleName[] | "*";

export interface Preset {
  id: string;
  label: string;
  description: string;
  modules: PresetModules;
}

/** One file an adapter wants written to the target project. */
export interface AdapterFile {
  /** Target-relative path, e.g. `.claude/skills/vanguard/verify-api/SKILL.md` */
  path: string;
  contents: string;
}

export interface AdapterContext {
  skills: Skill[];
  agents: Agent[];
  /** Target project root the paths are relative to. */
  baseDir: string;
}

export interface Adapter {
  id: string;
  label: string;
  /** Paths whose presence marks an existing install of this harness. */
  detectPaths: readonly string[];
  compile(ctx: AdapterContext): AdapterFile[];
}
