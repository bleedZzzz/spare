import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { estimateTokens } from "./tokens.js";
import {
  MODULES,
  type Agent,
  type LoadResult,
  type ModuleName,
  type Skill,
} from "./types.js";

export const MAX_SKILL_TOKENS = 600;

const COMMAND_RE = /^\/spare:[a-z0-9-]+$/;
const NAME_RE = /^spare-[a-z0-9-]+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.every((item) => typeof item === "string") ? (value as string[]) : undefined;
}

/** Parse one canonical `SKILL.md` (raw contents) into a Skill, or return an error. */
export function parseSkill(raw: string, filePath: string): { skill?: Skill; error?: string } {
  const { data, content } = matter(raw);
  if (!isRecord(data)) return { error: `${filePath}: frontmatter is not a mapping` };

  const name = data.name;
  const command = data.command;
  const module = data.module;
  const description = data.description;
  const triggers = asStringArray(data.triggers);

  if (typeof name !== "string" || !NAME_RE.test(name)) {
    return { error: `${filePath}: "name" must match spare-<skill-name>` };
  }
  if (typeof command !== "string" || !COMMAND_RE.test(command)) {
    return { error: `${filePath}: "command" must match /spare:<skill-name>` };
  }
  if (typeof module !== "string" || !MODULES.includes(module as ModuleName)) {
    return { error: `${filePath}: "module" must be one of ${MODULES.join(", ")}` };
  }
  if (typeof description !== "string" || description.length === 0) {
    return { error: `${filePath}: "description" is required` };
  }
  if (description.length > 140) {
    return { error: `${filePath}: "description" exceeds 140 chars (${description.length})` };
  }
  if (!triggers || triggers.length === 0) {
    return { error: `${filePath}: "triggers" needs at least one phrase` };
  }

  const tokens = estimateTokens(raw);
  if (tokens > MAX_SKILL_TOKENS) {
    return { error: `${filePath}: ~${tokens} tokens exceeds the ${MAX_SKILL_TOKENS}-token budget` };
  }

  const hooksData = data.hooks;
  const hooks =
    isRecord(hooksData) &&
    (typeof hooksData.pre === "string" || typeof hooksData.post === "string")
      ? {
          pre: typeof hooksData.pre === "string" ? hooksData.pre : undefined,
          post: typeof hooksData.post === "string" ? hooksData.post : undefined,
        }
      : undefined;

  return {
    skill: {
      name,
      command,
      module: module as ModuleName,
      description,
      triggers,
      hooks,
      script: typeof data.script === "string" ? data.script : undefined,
      body: content.trimStart(),
      path: filePath,
    },
  };
}

/** Parse one canonical agent file (raw contents) into an Agent, or return an error. */
export function parseAgent(raw: string, filePath: string): { agent?: Agent; error?: string } {
  const { data, content } = matter(raw);
  if (!isRecord(data)) return { error: `${filePath}: frontmatter is not a mapping` };

  const name = data.name;
  const role = data.role;
  const mode = data.mode;
  const description = data.description;
  const tools = asStringArray(data.tools);

  if (typeof name !== "string" || !/^[a-z0-9-]+$/.test(name)) {
    return { error: `${filePath}: "name" must be kebab-case` };
  }
  if (typeof role !== "string" || role.length === 0) {
    return { error: `${filePath}: "role" is required` };
  }
  if (mode !== "read-only" && mode !== "read-write") {
    return { error: `${filePath}: "mode" must be read-only or read-write` };
  }
  if (typeof description !== "string" || description.length === 0) {
    return { error: `${filePath}: "description" is required` };
  }
  if (!tools || tools.length === 0) {
    return { error: `${filePath}: "tools" needs at least one entry` };
  }

  return {
    agent: { name, role, mode, description, tools, body: content.trimStart(), path: filePath },
  };
}

function walkMdFiles(dir: string, suffix: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile() && entry.name.endsWith(suffix)) out.push(full);
    }
  }
  return out.sort();
}

/**
 * Load and validate the canonical tree: `<root>/skills/**\/SKILL.md` and
 * `<root>/agents/*.md`. Validation failures are collected, never thrown, so
 * `doctor` can report them all at once.
 */
export function loadCanonical(root: string): LoadResult {
  const errors: string[] = [];
  const skills: Skill[] = [];
  const agents: Agent[] = [];

  for (const file of walkMdFiles(path.join(root, "skills"), ".md")) {
    const raw = fs.readFileSync(file, "utf8");
    const parsed = parseSkill(raw, path.relative(root, file).replaceAll("\\", "/"));
    if (parsed.error) errors.push(parsed.error);
    else if (parsed.skill) skills.push(parsed.skill);
  }

  for (const file of walkMdFiles(path.join(root, "agents"), ".md")) {
    const raw = fs.readFileSync(file, "utf8");
    const parsed = parseAgent(raw, path.relative(root, file).replaceAll("\\", "/"));
    if (parsed.error) errors.push(parsed.error);
    else if (parsed.agent) agents.push(parsed.agent);
  }

  const seenCommands = new Map<string, string>();
  for (const skill of skills) {
    const owner = seenCommands.get(skill.command);
    if (owner) errors.push(`${skill.path}: duplicate command ${skill.command} (also in ${owner})`);
    else seenCommands.set(skill.command, skill.path);
  }

  return { skills, agents, errors };
}
