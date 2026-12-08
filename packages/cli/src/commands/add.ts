import pc from "picocolors";
import { applyPlan, planInstall, readManifest } from "../install.js";
import { loadCanonical } from "../loader.js";
import { canonicalRoot } from "../paths.js";
import { MODULES, type Skill } from "../types.js";
import { resolveHarnesses, type GlobalFlags } from "./common.js";

/** Resolve add-targets (module names or skill slugs) into a skill filter. */
export function targetFilter(targets: string[], skills: Skill[]): (skill: Skill) => boolean {
  const slugs = new Set<string>();
  const modules = new Set<string>();
  for (const target of targets) {
    if ((MODULES as readonly string[]).includes(target)) modules.add(target);
    else slugs.add(target);
  }
  const unknown = targets.filter(
    (target) => !modules.has(target) && !skills.some((skill) => skill.name === `spare-${target}`),
  );
  if (unknown.length > 0) {
    throw new Error(
      `unknown target(s): ${unknown.join(", ")} — use a module (${[...MODULES].join("/")}) or a skill slug`,
    );
  }
  return (skill) => modules.has(skill.module) || slugs.has(skill.name.replace("spare-", ""));
}

export async function runAdd(targets: string[], flags: GlobalFlags): Promise<void> {
  if (targets.length === 0) {
    throw new Error("nothing to add: pass a module (e.g. shield) or a skill slug (e.g. sentinel)");
  }

  const root = process.cwd();
  const canonical = canonicalRoot();
  const { skills } = loadCanonical(canonical);
  const filter = targetFilter(targets, skills);

  const previous = readManifest(root);
  const installed = new Set((previous?.skills ?? []).map((skill) => skill.name));
  const harnessIds = previous?.harnesses ?? (await resolveHarnesses(flags)).ids;

  // add extends the existing install, so the router must still list
  // everything already installed plus the new selection.
  const selectedNames = new Set([...installed, ...skills.filter(filter).map((skill) => skill.name)]);
  const plan = planInstall({
    root,
    canonical,
    harnessIds,
    skillFilter: (skill) => selectedNames.has(skill.name),
  });

  const result = applyPlan(root, plan, { dryRun: flags.dryRun, previous });
  const added = skills.filter((skill) => filter(skill) && !installed.has(skill.name)).map((skill) => skill.command);

  console.log(
    pc.bold(
      flags.dryRun
        ? "→ spare add — dry run, nothing written"
        : `✓ spare add — ${added.length} added: ${added.join(", ")}`,
    ),
  );
  console.log(
    pc.dim(
      `  ${result.written.length} file(s) written · ${result.skipped.length} locally-modified skipped · total ${plan.skills.length} skills installed`,
    ),
  );
}
