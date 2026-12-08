# spare — project state after Phase 5 (all gates passed)

Repo: C:/Users/USER/OneDrive/Desktop/spare · branch: main
Commits: Phase 1 622afd8 · Phase 2 1cf7a76 · Phase 3 977203c · Phase 4 08e9756 · Phase 5 b138a55

## What exists
- Monorepo (pnpm) + packages/cli (@spare/spare): loader (600-token budget, validation),
  router (196 tokens full-install, 200 hard cap, idempotent markers), 6 adapters
  (claude/cursor/codex/gemini/opencode/windsurf), presets, detection.
- Commands: init (clack TUI + --all/--preset/--harness/--yes/--dry-run), add, upgrade
  (hash-manifest, local overrides preserved), doctor, list. Non-destructive writer:
  router merge into CLAUDE/AGENTS/GEMINI markdown, settings.json hooks UNIONED with
  existing (third-party hooks survive), .spare/manifest.json sha256 record.
- hooks/: run.mjs + secret-scan, test-gate, diff-guard, type-lint-gate, drift-sync.
- scripts/: verify-api (pnpm .pnpm layout aware), chronicle, distill, entropy-scan.
- Canonical content: 56 skills in 7 modules (vanguard+core first), 12 subagents,
  4 marketplace manifests (claude marketplace+plugin, cursor plugin, gemini extension).
- benchmarks/: runner.mjs (zero-dep, --agent/--mode baseline|spare/--out), 10 tasks
  (fixtures+setup+objective verify; scope-discipline proven green end-to-end),
  RESULTS.md with measured token table (router 196 vs 17,240 preload vs 484,763
  local pack directory; ponytail single skill 887).
- CI: .github/workflows/ci.yml — ubuntu/macos/windows matrix, node 20, pnpm 10,
  build+test+doctor+init --all --dry-run.
- Tests: 34 passing (loader 56/12/0-errors, manifests, smoke, install flows,
  coexistence with third-party packs).
- Docs: README.md (quickstart, channels, modules, architecture, benchmarks),
  CONTRIBUTING.md, benchmarks/README.md.

## Known limits (documented in code/reports)
- Token estimator is chars/4 (deterministic, not exact tiktoken).
- verify-api python .pyi path best-effort, untested (no venv in repo).
- RESULTS.md agent-run table intentionally unrecorded until reproducible runs.
- gemini adapter skips subagents (no extension format for them).

## Publish checklist for @spare/spare (not yet done)
1. Create GitHub org/repo `<org>/spare`, push main.
2. Verify CI green on all three OSes.
3. Fill benchmarks RESULTS agent-run table (needs claude CLI availability).
4. Replace `<org>/spare` placeholders in README + gemini manifest URL.
5. `npm login`, then `pnpm --filter @spare/spare publish --access public`
   (files: dist + canonical — canonical ships the skill tree).
6. After publish: test `npx @spare/spare init --dry-run` in a scratch project.
7. Register on Claude marketplace (`/plugin marketplace add <org>/spare`),
   Cursor (`/add-plugin spare`), and skills registry.
