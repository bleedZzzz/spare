import * as p from "@clack/prompts";
import pc from "picocolors";
import { applyPlan, planInstall, readManifest, type InstallPlan } from "../install.js";
import { canonicalRoot, HOOK_FILES, SCRIPT_FILES } from "../paths.js";
import { isInteractive, resolveHarnesses, resolveSelection, type GlobalFlags } from "./common.js";

function report(plan: InstallPlan, harnessIds: string[], selectionLabel: string, dryRun: boolean, written: number, merged: number, skipped: number): void {
  const skillCount = plan.skills.length;
  const head = dryRun
    ? `→ spare init — dry run, nothing written`
    : `✓ spare init — ${skillCount} skills, ${plan.agents.length} agents → ${harnessIds.join(", ")}`;
  console.log(pc.bold(head));
  console.log(pc.dim(`  selection: ${selectionLabel}`));
  for (const adapter of plan.adapters) {
    const prefixes: Record<string, string[]> = {
      claude: [".claude", "CLAUDE.md"],
      cursor: [".cursor"],
      codex: [".codex", "AGENTS.md"],
      gemini: [".gemini", "GEMINI.md"],
      opencode: [".opencode"],
      windsurf: [".windsurf"],
    };
    const count = plan.files.filter((file) => prefixes[adapter.id]?.some((prefix) => file.path.startsWith(prefix) || file.path === prefix)).length;
    console.log(pc.dim(`  ${adapter.label}: ${count} files`));
  }
  const verb = dryRun ? "would write" : "wrote";
  console.log(
    pc.dim(
      `  ${verb} ${written} files · merged ${merged} router(s) · copied ${HOOK_FILES.length} hooks + ${SCRIPT_FILES.length} scripts to .spare/` +
        (skipped > 0 ? ` · skipped ${skipped} locally-modified` : ""),
    ),
  );
  if (!dryRun) console.log(pc.dim("  manifest: .spare/manifest.json"));
}

export async function runInit(flags: GlobalFlags): Promise<void> {
  const interactive = isInteractive(flags);
  if (interactive) p.intro("spare — whisper-quiet engineering skills");

  const { ids, note } = await resolveHarnesses(flags);
  const selection = await resolveSelection(flags, interactive);

  const root = process.cwd();
  const plan = planInstall({ root, canonical: canonicalRoot(), harnessIds: ids, skillFilter: selection.filter });
  if (plan.skills.length === 0) throw new Error("selection matched no skills");

  if (interactive && !flags.dryRun) {
    const proceed = await p.confirm({
      message: `Install ${plan.skills.length} skills into ${ids.join(", ")}?`,
    });
    if (p.isCancel(proceed) || !proceed) {
      p.cancel("spare — cancelled");
      process.exit(0);
    }
  }

  const previous = readManifest(root);
  const result = applyPlan(root, plan, { dryRun: flags.dryRun, previous });

  if (note) console.log(pc.dim(`  ${note}`));
  report(plan, ids, selection.label, Boolean(flags.dryRun), result.written.length, result.merged.length, result.skipped.length);

  if (interactive) p.outro("done");
}
