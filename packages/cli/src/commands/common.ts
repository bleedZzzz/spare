import * as p from "@clack/prompts";
import { ADAPTERS } from "../adapters/index.js";
import { detect } from "../detect.js";
import { PRESETS, getPreset } from "../presets.js";
import type { ModuleName, Skill } from "../types.js";

export interface GlobalFlags {
  all?: boolean;
  preset?: string;
  harness?: string;
  yes?: boolean;
  dryRun?: boolean;
}

export function isInteractive(flags: GlobalFlags): boolean {
  return Boolean(process.stdout.isTTY) && !flags.yes;
}

/** Narrow a clack prompt result, exiting cleanly on cancel. */
export function unwrap<T>(value: T | symbol): Exclude<T, symbol> {
  if (p.isCancel(value)) {
    p.cancel("spare — cancelled");
    process.exit(0);
  }
  // clack's guard types as CANCEL_SYMBOL; TS cannot exclude it from a generic T
  return value as Exclude<T, symbol>;
}

export interface HarnessChoice {
  ids: string[];
  note?: string;
}

/** Resolve target harnesses from flags, detection, or a prompt. */
export async function resolveHarnesses(flags: GlobalFlags): Promise<HarnessChoice> {
  const known = new Set(ADAPTERS.map((adapter) => adapter.id));

  if (flags.harness) {
    const ids = flags.harness.split(",").map((id) => id.trim()).filter(Boolean);
    const unknown = ids.filter((id) => !known.has(id));
    if (unknown.length > 0) {
      throw new Error(`unknown harness: ${unknown.join(", ")} (known: ${[...known].join(", ")})`);
    }
    return { ids };
  }

  const detected = detect(process.cwd()).harnesses.filter((id) => known.has(id));

  if (!isInteractive(flags)) {
    if (detected.length > 0) return { ids: detected };
    return { ids: [...known], note: "no harness detected — planning for all six" };
  }

  const selected: string[] = unwrap(
    await p.multiselect({
      message: "Install into which harnesses?",
      options: ADAPTERS.map((adapter) => ({
        value: adapter.id,
        label: adapter.label,
        hint: detected.includes(adapter.id) ? "detected" : undefined,
      })),
      initialValues: detected.length > 0 ? detected : ["claude"],
    }),
  );
  return { ids: selected };
}

export interface Selection {
  /** Undefined means every skill. */
  filter?: (skill: Skill) => boolean;
  label: string;
}

function moduleFilter(modules: readonly ModuleName[]): (skill: Skill) => boolean {
  const set = new Set(modules);
  return (skill) => set.has(skill.module);
}

/** Resolve which skills to install from flags, or a preset prompt. */
export async function resolveSelection(flags: GlobalFlags, interactive: boolean): Promise<Selection> {
  if (flags.all) return { label: "All 56" };
  if (flags.preset) {
    const preset = getPreset(flags.preset);
    if (!preset) throw new Error(`unknown preset: ${flags.preset} (known: ${PRESETS.map((x) => x.id).join(", ")})`);
    if (preset.modules === "*") return { label: preset.label };
    return { filter: moduleFilter(preset.modules), label: preset.label };
  }

  if (!interactive) {
    const minimal = getPreset("minimal")!;
    return {
      filter: minimal.modules === "*" ? undefined : moduleFilter(minimal.modules),
      label: minimal.label,
    };
  }

  const presetId: string = unwrap(
    await p.select({
      message: "Which preset?",
      options: [
        ...PRESETS.map((preset) => ({ value: preset.id, label: preset.label, hint: preset.description })),
        { value: "custom", label: "Custom", hint: "pick modules yourself" },
      ],
    }),
  );

  if (presetId === "custom") {
    const modules: string[] = unwrap(
      await p.multiselect({
        message: "Which modules?",
        options: ["vanguard", "core", "forge", "verify", "shield", "studio", "ship"].map((m) => ({
          value: m,
          label: m,
        })),
      }),
    );
    return { filter: moduleFilter(modules as ModuleName[]), label: `custom (${modules.join(", ")})` };
  }

  const preset = getPreset(presetId)!;
  if (preset.modules === "*") return { label: preset.label };
  return { filter: moduleFilter(preset.modules), label: preset.label };
}
