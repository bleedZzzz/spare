import fs from "node:fs";
import path from "node:path";

export interface Detection {
  harnesses: string[];
  stack: string[];
}

const HARNESS_MARKERS: ReadonlyArray<readonly [string, string]> = [
  [".claude", "claude"],
  [".cursor", "cursor"],
  ["AGENTS.md", "codex"],
  [".gemini", "gemini"],
  [".opencode", "opencode"],
  [".windsurf", "windsurf"],
];

const STACK_MARKERS: ReadonlyArray<readonly [string, string]> = [
  ["package.json", "node"],
  ["tsconfig.json", "typescript"],
  ["pyproject.toml", "python"],
  ["go.mod", "go"],
  ["Cargo.toml", "rust"],
];

function exists(root: string, relative: string): boolean {
  return fs.existsSync(path.join(root, relative));
}

/** Detect installed AI harnesses and project stack by marker files/dirs. */
export function detect(root: string = process.cwd()): Detection {
  const harnesses = HARNESS_MARKERS.filter(([marker]) => exists(root, marker)).map(([, id]) => id);
  const stack = STACK_MARKERS.filter(([marker]) => exists(root, marker)).map(([, id]) => id);
  return { harnesses, stack };
}
