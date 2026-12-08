import pc from "picocolors";
import { readManifest } from "../install.js";
import { loadCanonical } from "../loader.js";
import { canonicalRoot } from "../paths.js";
import { MODULES } from "../types.js";

export async function runList(flags: { module?: string }): Promise<void> {
  const { skills } = loadCanonical(canonicalRoot());
  const manifest = readManifest(process.cwd());
  const installed = new Set((manifest?.skills ?? []).map((skill) => skill.name));

  const modules = flags.module ? [flags.module] : [...MODULES];
  if (flags.module && !(MODULES as readonly string[]).includes(flags.module)) {
    throw new Error(`unknown module: ${flags.module} (known: ${[...MODULES].join(", ")})`);
  }

  for (const module of modules) {
    console.log(pc.bold(module));
    for (const skill of skills.filter((s) => s.module === module)) {
      const mark = installed.has(skill.name) ? pc.green("✓") : pc.dim("·");
      console.log(`  ${mark} ${skill.command.padEnd(20)} ${pc.dim(skill.description)}`);
    }
  }
}
