import fs from "node:fs";
import path from "node:path";
import pc from "picocolors";
import { loadCanonical } from "../loader.js";
import { canonicalRoot, HOOK_FILES, SCRIPT_FILES, VERSION } from "../paths.js";
import { estimateTokens } from "../tokens.js";
import { MAX_ROUTER_TOKENS, ROUTER_END, ROUTER_START } from "../router.js";
import { readManifest, MANIFEST_PATH } from "../install.js";

export interface DoctorCheck {
  name: string;
  status: "ok" | "warn" | "fail";
  detail: string;
}

/** Harness entrypoint that carries the router block, per adapter. */
const ENTRYPOINTS: Record<string, string> = {
  claude: "CLAUDE.md",
  codex: "AGENTS.md",
  gemini: "GEMINI.md",
  opencode: ".opencode/AGENTS.md",
  cursor: ".cursor/rules/spare-router.mdc",
  windsurf: ".windsurf/rules/spare-router.md",
};

export function runDoctorChecks(root: string, canonical: string): DoctorCheck[] {
  const checks: DoctorCheck[] = [];
  const read = (file: string): string | null => {
    try {
      return fs.readFileSync(path.join(root, file), "utf8");
    } catch {
      return null;
    }
  };

  // 1. canonical tree health
  const { skills, agents, errors } = loadCanonical(canonical);
  checks.push({
    name: "canonical tree",
    status: errors.length > 0 ? "fail" : "ok",
    detail:
      errors.length > 0
        ? `${errors.length} validation error(s): ${errors[0]}`
        : `${skills.length} skills, ${agents.length} agents, 0 errors`,
  });

  // 2. installed hooks and scripts
  const manifest = readManifest(root);
  if (manifest) {
    const missingHooks = HOOK_FILES.filter((hook) => read(`.spare/hooks/${hook}`) === null);
    const missingScripts = SCRIPT_FILES.filter((script) => read(`.spare/scripts/${script}`) === null);
    checks.push({
      name: "hooks",
      status: missingHooks.length > 0 ? "fail" : "ok",
      detail:
        missingHooks.length > 0
          ? `missing: ${missingHooks.join(", ")} — reinstall with spare upgrade`
          : `${HOOK_FILES.length} files in .spare/hooks`,
    });
    checks.push({
      name: "scripts",
      status: missingScripts.length > 0 ? "fail" : "ok",
      detail:
        missingScripts.length > 0
          ? `missing: ${missingScripts.join(", ")} — reinstall with spare upgrade`
          : `${SCRIPT_FILES.length} files in .spare/scripts`,
    });

    // 3. router token budget in every installed entrypoint
    for (const harness of manifest.harnesses) {
      const entry = ENTRYPOINTS[harness];
      if (!entry) continue;
      const contents = read(entry);
      if (contents === null) {
        checks.push({ name: `router (${harness})`, status: "warn", detail: `${entry} missing` });
        continue;
      }
      const start = contents.indexOf(ROUTER_START);
      const end = contents.indexOf(ROUTER_END);
      if (start === -1 || end === -1) {
        checks.push({ name: `router (${harness})`, status: "warn", detail: `no router block in ${entry}` });
        continue;
      }
      const block = contents.slice(start, end + ROUTER_END.length);
      const tokens = estimateTokens(block);
      checks.push({
        name: `router (${harness})`,
        status: tokens <= MAX_ROUTER_TOKENS ? "ok" : "fail",
        detail: `${entry}: ~${tokens} tokens (budget ${MAX_ROUTER_TOKENS})`,
      });
    }

    // 4. stale config: manifest files missing, version mismatch
    const missing = Object.keys(manifest.files).filter((file) => read(file) === null);
    checks.push({
      name: "installed files",
      status: missing.length > 0 ? "fail" : "ok",
      detail:
        missing.length > 0
          ? `${missing.length} file(s) missing from disk: ${missing.slice(0, 3).join(", ")}${missing.length > 3 ? "…" : ""}`
          : `${Object.keys(manifest.files).length} files present`,
    });
    if (manifest.version !== VERSION) {
      checks.push({
        name: "install version",
        status: "warn",
        detail: `installed by spare ${manifest.version}, running ${VERSION} — run spare upgrade`,
      });
    }
  } else {
    checks.push({ name: "install", status: "warn", detail: `no ${MANIFEST_PATH} — run spare init` });
  }

  return checks;
}

export async function runDoctor(): Promise<void> {
  const checks = runDoctorChecks(process.cwd(), canonicalRoot());
  let failed = false;
  for (const check of checks) {
    const mark = check.status === "ok" ? "✓" : check.status === "warn" ? "⚠" : "✗";
    if (check.status === "fail") failed = true;
    console.log(`${mark} spare doctor — ${check.name}: ${check.detail}`);
  }
  if (failed) process.exit(1);
}
