import type { Preset } from "./types.js";

export const PRESETS: readonly Preset[] = [
  {
    id: "minimal",
    label: "Minimal",
    description: "Planning + verification only (core, verify)",
    modules: ["core", "verify"],
  },
  {
    id: "full-stack",
    label: "Full Stack",
    description: "Everything but the experimental vanguard module",
    modules: ["core", "forge", "verify", "shield", "studio", "ship"],
  },
  {
    id: "security-first",
    label: "Security-First",
    description: "Security, verification and planning (shield, verify, core)",
    modules: ["shield", "verify", "core"],
  },
  {
    id: "vanguard",
    label: "Vanguard",
    description: "The 8 novel AI-era hybrid skills only",
    modules: ["vanguard"],
  },
  {
    id: "all",
    label: "All 56",
    description: "Every module, every skill",
    modules: "*",
  },
];

export function getPreset(id: string): Preset | undefined {
  return PRESETS.find((preset) => preset.id === id);
}
