import pc from "picocolors";
import { applyPlan, planInstall, readManifest } from "../install.js";
import { canonicalRoot, VERSION } from "../paths.js";
import type { GlobalFlags } from "./common.js";

export async function runUpgrade(flags: GlobalFlags): Promise<void> {
  const root = process.cwd();
  const previous = readManifest(root);
  if (!previous) {
    throw new Error("no spare install found — run `spare init` first");
  }

  const installedNames = new Set(previous.skills.map((skill) => skill.name));
  const plan = planInstall({
    root,
    canonical: canonicalRoot(),
    harnessIds: previous.harnesses,
    skillFilter: (skill) => installedNames.has(skill.name),
  });

  // Non-destructive: files the user changed since install keep their edits.
  const result = applyPlan(root, plan, {
    dryRun: flags.dryRun,
    previous: { ...previous, version: VERSION },
  });

  console.log(
    pc.bold(
      flags.dryRun
        ? "→ spare upgrade — dry run, nothing written"
        : `✓ spare upgrade — ${result.written.length} file(s) updated`,
    ),
  );
  console.log(
    pc.dim(
      `  ${previous.skills.length} skills · ${previous.harnesses.join(", ")}` +
        (result.skipped.length > 0 ? ` · ${result.skipped.length} local override(s) preserved:` : ""),
    ),
  );
  for (const file of result.skipped) console.log(pc.dim(`    · ${file}`));
}
