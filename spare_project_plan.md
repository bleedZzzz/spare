# `spare` — Architecture & Project Plan

## 1. Executive Summary & Identity

* **Brand Name:** `spare` (always lowercase in branding, CLI output, and slash commands)
* **npm CLI Package:** `@sparecli/spare` (invoked via `npx @sparecli/spare init`)
* **Slash Namespace:** `/spare:<skill>` (e.g., `/spare:sentinel`, `/spare:chronicle`, `/spare:verify-api`)
* **Design Philosophy:** Whisper-quiet, minimalist, Swiss-typography precision (inspired by Linear, Biome, Ghostty, and Zed). Zero emoji clutter in code, CLI output, or documentation. Uses crisp Unicode indicators (`✓`, `✗`, `→`, `·`, `─`) and muted terminal colors.
* **License:** MIT

### The 4 Architectural Pillars
1. **Write Once, Compile Everywhere:** All 56 skills and 12 subagents are authored once in canonical Markdown + YAML frontmatter (`skills/`, `agents/`). The CLI auto-detects installed AI harnesses and compiles them into native formats for **Claude Code, Cursor, Codex CLI, Gemini CLI, OpenCode, and Windsurf**.
2. **Progressive Context Loading (~150-Token Router):** Rather than injecting thousands of tokens into every session, `spare` generates a compact ~150-token router file that maps user intents and `/spare:*` commands to on-demand file reads, eliminating context-window bloat.
3. **Deterministic Guardrails (Hybrid Execution):** LLM instructions are paired with zero-dependency, cross-platform Node.js scripts (`hooks/*.mjs` and `scripts/*.mjs`). Test gates, secret scanning, diff-size limits, git-history mining, and local API verification are enforced by actual code execution.
4. **Verifiable Receipts (`/benchmarks`):** A built-in, reproducible evaluation harness compares baseline agent runs against `spare`-equipped runs across token overhead, pass rate, diff bloat, and defects caught.

---

## 2. System Architecture

### 2.1 High-Level Data & Compilation Flow

```text
                  Canonical Source (Single Source of Truth)
        ┌───────────────────┬──────────────────┬───────────────────┐
        │   skills/ (56)    │   agents/ (12)   │ hooks/ & scripts/ │
        └─────────┬─────────┴────────┬─────────┴─────────┬─────────┘
                  └──────────────────┼───────────────────┘
                                     ▼
                    packages/cli (@sparecli/spare)
           ┌─────────────────────────────────────────────┐
           │ 1. detect.ts  -> Finds harnesses & stack    │
           │ 2. loader.ts  -> Parses & validates YAML/MD │
           │ 3. router.ts  -> Builds ~150-token router   │
           │ 4. adapters/  -> Compiles to native targets │
           └─────────────────────────┬───────────────────┘
                                     ▼
    ┌──────────────┬──────────────┬──────────────┬──────────────┬──────────────┐
    ▼              ▼              ▼              ▼              ▼              ▼
Claude Code     Cursor IDE     Codex CLI     Gemini CLI     OpenCode      Windsurf
.claude/      .cursor/rules   AGENTS.md     .gemini/       .opencode/    .windsurf/
```

### 2.2 Distribution & Marketplace Channels

| Platform / Harness | Native Install Command | Manifest / Target |
| :--- | :--- | :--- |
| **Universal CLI (All Harnesses)** | `npx @sparecli/spare init` | Auto-detects & compiles to all local tools |
| **Universal Skills Registry** | `npx skills add bleedZzzz/spare` | Root `skills/` (`SKILL.md` open standard) |
| **Claude Code** | `/plugin marketplace add bleedZzzz/spare` → `/plugin install spare` | `.claude-plugin/marketplace.json` & `.claude-plugin/plugin.json` |
| **Cursor IDE** | `/add-plugin spare` (or `npx @sparecli/spare init`) | `.cursor-plugin/plugin.json` & `.cursor/rules/*.mdc` |
| **Gemini CLI** | `gemini extensions install https://github.com/bleedZzzz/spare` | `gemini-extension.json` & `.gemini/commands/*.toml` |
| **Codex CLI** | `npx @sparecli/spare init --harness codex` | `AGENTS.md` & `.codex/skills/` |
| **OpenCode** | `npx @sparecli/spare init --harness opencode` | `.opencode/skills/` |
| **Windsurf** | `npx @sparecli/spare init --harness windsurf` | `.windsurf/rules/` |

---

## 3. Tech Stack & Monorepo Layout

* **Package Manager:** `pnpm` (workspaces)
* **Language:** TypeScript (strict mode, ESM)
* **CLI Framework:** `commander`, `@clack/prompts`, `picocolors`, `gray-matter`
* **Bundler:** `tsup` (outputs executable ESM binary with `#!/usr/bin/env node`)
* **Testing:** `vitest` (unit, schema validation, token-budget assertions, adapter snapshots)
* **Runtime Scripts:** Zero-dependency Node.js `.mjs` (macOS, Linux, Windows compatible)
* **Node Version:** `>= 18.0.0`

### Repository Structure

```text
spare/
├── package.json                    # Root workspace scripts (build, test, lint, validate)
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── LICENSE                         # MIT
├── README.md                       # Minimalist, typography-first landing page
├── CONTRIBUTING.md
├── gemini-extension.json           # Native Gemini CLI extension manifest
├── .claude-plugin/
│   ├── marketplace.json            # Native Claude Code marketplace manifest
│   └── plugin.json                 # Native Claude Code plugin manifest
├── .cursor-plugin/
│   └── plugin.json                 # Native Cursor Marketplace plugin manifest
├── packages/
│   └── cli/
│       ├── package.json            # name: "@sparecli/spare", publishConfig: { access: "public" }
│       ├── tsconfig.json
│       ├── tsup.config.ts
│       ├── src/
│       │   ├── index.ts            # CLI entrypoint (init, add, upgrade, doctor, list)
│       │   ├── types.ts            # Shared interfaces (Skill, Agent, Harness, Preset, Config)
│       │   ├── loader.ts           # Loads & validates canonical skills/agents from disk
│       │   ├── detect.ts           # Auto-detects AI harnesses & project tech stack
│       │   ├── router.ts           # Generates the ~150-token progressive lazy-loading router
│       │   ├── presets.ts          # Minimal, Full Stack, Security-First, Vanguard, All 56
│       │   ├── commands/
│       │   │   ├── init.ts         # Interactive @clack/prompts TUI + --all/--preset/--yes/--dry-run
│       │   │   ├── add.ts          # Selective module or single-skill install
│       │   │   ├── upgrade.ts      # Non-destructive upgrade preserving local overrides
│       │   │   ├── doctor.ts       # Audits installed hooks, router token budget, stale configs
│       │   │   └── list.ts         # Clean tabular overview of available/installed skills
│       │   └── adapters/
│       │       ├── index.ts        # Adapter registry
│       │       ├── claude.ts       # -> .claude/skills/, .claude/agents/, .claude/settings.json
│       │       ├── cursor.ts       # -> .cursor/rules/*.mdc
│       │       ├── codex.ts        # -> AGENTS.md + .codex/skills/
│       │       ├── gemini.ts       # -> .gemini/commands/*.toml + GEMINI.md
│       │       ├── opencode.ts     # -> .opencode/skills/
│       │       └── windsurf.ts     # -> .windsurf/rules/
│       └── test/
│           ├── loader.test.ts      # Validates all 56 skills & 12 agents + <600 token limit
│           ├── router.test.ts      # Asserts generated router stays under 200 tokens
│           ├── detect.test.ts      # Tests harness & stack detection
│           ├── manifests.test.ts   # Validates Claude, Cursor, and Gemini manifests
│           └── adapters.test.ts    # Snapshot tests for all 6 harness compilers
├── skills/                         # 56 canonical skills in 7 modules
│   ├── vanguard/                   # 8 novel AI-era hybrid skills
│   ├── core/                       # 8 planning, architecture & flow skills
│   ├── forge/                      # 8 coding, refactoring & craft skills
│   ├── verify/                     # 8 testing, debugging & quality skills
│   ├── shield/                     # 8 security, performance & data skills
│   ├── studio/                     # 8 frontend, UI & design engineering skills
│   └── ship/                       # 8 git, CI/CD, infra & docs skills
├── agents/                         # 12 specialized subagents (*.md)
├── hooks/                          # 5 deterministic guardrails + cross-platform runner
│   ├── run.mjs
│   ├── secret-scan.mjs
│   ├── test-gate.mjs
│   ├── diff-guard.mjs
│   ├── type-lint-gate.mjs
│   └── drift-sync.mjs
├── scripts/                        # 4 deterministic companion scripts for Vanguard skills
│   ├── verify-api.mjs
│   ├── chronicle.mjs
│   ├── distill.mjs
│   └── entropy-scan.mjs
└── benchmarks/
    ├── README.md
    ├── runner.mjs
    ├── tasks/                      # 10 standardized engineering eval tasks
    └── RESULTS.md
```

---

## 4. Canonical Schemas & Router Contract

### 4.1 Skill Schema (`skills/<module>/<skill-name>/SKILL.md`)
Every skill stays **under 600 tokens** (enforced by CI):

```markdown
---
name: spare-<skill-name>
command: /spare:<skill-name>
module: <vanguard|core|forge|verify|shield|studio|ship>
description: <1-sentence crisp description, max 140 chars>
triggers:
  - "<natural language phrase 1>"
  - "<natural language phrase 2>"
hooks:
  pre: "<optional hook name>"
  post: "<optional hook name>"
script: "<optional companion script path>"
---

# /spare:<skill-name>

## Objective
<1-2 sentences defining the exact outcome.>

## Protocol
1. <Concrete, verifiable step>
2. <Concrete, verifiable step>
3. <Concrete, verifiable step>

## Zero Noise
- <Explicit anti-bloat / anti-hallucination constraint>

## Output Contract
<Exact, minimal output format or completion marker, e.g., `✓ spare:<skill-name> — <summary>`>
```

### 4.2 Subagent Schema (`agents/<agent-name>.md`)
```markdown
---
name: <agent-name>
role: <concise role title>
mode: <read-only|read-write>
description: <1-sentence specialty>
tools:
  - <allowed tool category, e.g., read, grep, glob, bash-readonly>
---

# Agent: <Agent Name>

## Mandate
<Clear boundary of what this subagent owns and what it must NEVER do.>

## Operating Loop
1. <Step 1>
2. <Step 2>
3. <Step 3>

## Handoff Format
<Exact structured report returned to the parent orchestrator.>
```

### 4.3 Progressive Lazy-Loading Router (`router.ts`)
Injected between idempotent `<!-- spare:router:start/end -->` markers so `upgrade` never overwrites user content. Dynamically includes only installed modules and stays under **200 tokens**:

```markdown
<!-- spare:router:start -->
# spare — Progressive Skill Router
Do not preload skill files. When the user invokes `/spare:<name>` or matches a module intent below, read ONLY the matching `SKILL.md` file before acting:
- `vanguard` (verify-api, chronicle, reconcile, shadow, entropy, burn, distill, drift-check) -> `<base>/vanguard/<skill>/SKILL.md`
- `core` (blueprint, scope, drift, archaeology, contract, rfc, decompose, handoff) -> `<base>/core/<skill>/SKILL.md`
- `forge` (scalpel, polish, prune, idiom, typecheck, migrate, concurrency, errorcraft) -> `<base>/forge/<skill>/SKILL.md`
- `verify` (tdd, forensics, triage, fuzz, flaky, coverage, replay, verdict) -> `<base>/verify/<skill>/SKILL.md`
- `shield` (sentinel, blast, perf, query, schema, cache, compliance, deps) -> `<base>/shield/<skill>/SKILL.md`
- `studio` (a11y, motion, tokens, responsive, vitals, component, copy, darkmode) -> `<base>/studio/<skill>/SKILL.md`
- `ship` (commit, pr, bisect, pipeline, docker, iac, changelog, docs) -> `<base>/ship/<skill>/SKILL.md`
- Subagents: `<agents_base>/<name>.md`
<!-- spare:router:end -->
```

---

## 5. Build Phases & Verification Gates

### Phase 1: Monorepo & CLI Core
1. Initialize root `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `LICENSE`, `.gitignore`.
2. Scaffold `packages/cli` (`name: "@sparecli/spare"`, `publishConfig: { "access": "public" }`) with `commander`, `@clack/prompts`, `picocolors`, `gray-matter`, `tsup`, `vitest`.
3. Implement `types.ts`, `loader.ts`, `presets.ts`, `detect.ts`, and `router.ts`.
4. Implement all 6 adapters (`claude.ts`, `cursor.ts`, `codex.ts`, `gemini.ts`, `opencode.ts`, `windsurf.ts`).
5. **Gate 1:** `pnpm install && pnpm --filter @sparecli/spare build` exits `0`.

### Phase 2: Deterministic Hooks & Vanguard Companion Scripts
1. Implement `hooks/run.mjs` and all 5 cross-platform Node.js hooks (`secret-scan.mjs`, `test-gate.mjs`, `diff-guard.mjs`, `type-lint-gate.mjs`, `drift-sync.mjs`).
2. Implement the 4 zero-dependency companion scripts in `scripts/` (`verify-api.mjs`, `chronicle.mjs`, `distill.mjs`, `entropy-scan.mjs`).
3. **Gate 2:** Every hook and script executes cleanly against the repo with expected exit codes.

### Phase 3: Author All 56 Skills, 12 Subagents & Marketplace Manifests
1. Author all 7 skill modules (`vanguard`, `core`, `forge`, `verify`, `shield`, `studio`, `ship`).
2. Author all 12 subagents in `agents/`.
3. Create `.claude-plugin/marketplace.json`, `.claude-plugin/plugin.json`, `.cursor-plugin/plugin.json`, and `gemini-extension.json`.
4. **Gate 3:** `loader.test.ts` and `manifests.test.ts` pass (valid frontmatter, unique commands, <600 tokens per skill, valid manifests).

### Phase 4: CLI Commands (`init`, `add`, `upgrade`, `doctor`, `list`)
1. Implement `commands/init.ts` with interactive `@clack/prompts` TUI, auto-detected harnesses, preset selector (`Minimal`, `Full Stack`, `Security-First`, `Vanguard`, `All 56`, `Custom`), and non-interactive flags (`--all`, `--preset`, `--harness`, `--yes`, `--dry-run`).
2. Implement `commands/add.ts`, `commands/upgrade.ts`, `commands/doctor.ts`, and `commands/list.ts`.
3. **Gate 4:** `pnpm test` passes all unit, router token-budget, detection, manifest, and adapter snapshot tests. `node packages/cli/dist/index.js init --all --dry-run` produces clean output.

### Phase 5: Benchmarks, CI & Documentation
1. Build `benchmarks/runner.mjs`, `benchmarks/README.md`, `benchmarks/RESULTS.md`, and 10 standardized eval tasks in `benchmarks/tasks/`.
2. Add `.github/workflows/ci.yml` testing Ubuntu, macOS, and Windows.
3. Write a minimalist, high-craft `README.md` (covering all install channels, architecture, modules, and benchmarks) and `CONTRIBUTING.md`.
4. **Gate 5:** Full `pnpm build && pnpm test` passes with zero errors. Publish publicly via `pnpm --filter @sparecli/spare publish --access public`.

---

## 6. Complete Reference Appendix (Every Skill, Subagent, Hook & Script)

### 6.1 All 56 Skills Explained

#### Module 1: `vanguard` — Novel AI-Era Hybrid Skills (8)
* **`/spare:verify-api`** — Runs `scripts/verify-api.mjs` to inspect actual `.d.ts` / `.pyi` / source definitions inside local `node_modules` or `.venv` for the exact installed package version. Eliminates hallucinated methods and deprecated v3/v4 syntax before code is written.
* **`/spare:chronicle`** — Runs `scripts/chronicle.mjs` to mine `git log -S`, `git blame`, and reverted commits for target lines. Warns the agent about deliberate hotfixes and past regressions so it never "simplifies" away a critical bug fix.
* **`/spare:reconcile`** — Resolves multi-agent merge conflicts (e.g., when Claude Code and Cursor edit overlapping branches in parallel) by reading both diffs and original intents to perform an intent-aware semantic merge.
* **`/spare:shadow`** — Verifies risky refactors by executing the old and new implementations side-by-side against fuzzed or captured inputs in isolation and diffing actual runtime outputs and side effects.
* **`/spare:entropy`** — Runs `scripts/entropy-scan.mjs` to audit a directory for AI-generated codebase rot—inconsistent conventions, redundant `try/catch` blocks, dead wrapper functions, and fake abstractions—and outputs an actionable cleanup score.
* **`/spare:burn`** — Scans a diff for silent cloud and LLM cost bombs: unbounded API/LLM loops, unpaginated database scans, missing SQL `LIMIT` clauses, heavy egress, and chatty serverless fan-outs.
* **`/spare:distill`** — Runs `scripts/distill.mjs` to compress a large multi-file subsystem into a ~1,500-token structural skeleton (exports, types, function signatures, call graph) so the agent understands the system without exhausting its context window.
* **`/spare:drift-check`** — Deterministically cross-checks frontend fetch calls and TypeScript types against backend routes, OpenAPI specs, or SQL schemas to catch contract mismatches before runtime.

#### Module 2: `core` — Planning, Architecture & Flow (8)
* **`/spare:blueprint`** — Turns vague feature requests into a strict, step-by-step technical specification (files to touch, data flow, edge cases, verification steps) before writing any code.
* **`/spare:scope`** — Ruthlessly eliminates feature creep and locks down the minimum viable diff. Prevents agents from touching unrelated files or inventing unrequested abstractions.
* **`/spare:drift`** — Maintains a lightweight `.architecture.md` decision ledger across sessions so agents remember *why* key architectural choices were made weeks earlier.
* **`/spare:archaeology`** — Maps unfamiliar or legacy codebases before modification, documenting entry points, hidden side effects, global state, and implicit contracts.
* **`/spare:contract`** — Designs API schemas, TypeScript interfaces, GraphQL types, or Protobufs first so implementation is anchored to a strict contract.
* **`/spare:rfc`** — Drafts an executive-ready Request for Comments document covering problem statement, proposed design, trade-offs, alternatives considered, and rollout plan.
* **`/spare:decompose`** — Breaks large, ambiguous epics into small, independent, parallelizable sub-tasks with clear acceptance criteria.
* **`/spare:handoff`** — Generates a crisp, high-signal context-transfer summary (what changed, what's left, open risks) when switching sessions or handing off to a teammate.

#### Module 3: `forge` — Coding, Refactoring & Craft (8)
* **`/spare:scalpel`** — Performs surgical refactoring of tightly coupled code while guaranteeing identical external behavior through automated characterization tests.
* **`/spare:polish`** — Final pre-PR craft pass that strips AI slop, redundant narration comments, dead code, unnecessary helper wrappers, and weak error handling.
* **`/spare:prune`** — Hunts down unused dependencies, dead branches, unreachable code paths, and over-engineered abstractions to shrink the codebase.
* **`/spare:idiom`** — Rewrites code to match the exact idiomatic style, naming conventions, and patterns of the surrounding repository (TypeScript, Go, Rust, Python).
* **`/spare:typecheck`** — Systematically eliminates `any`, loose types, unsafe casts, and missing null checks across a target module.
* **`/spare:migrate`** — Executes framework or library major-version upgrades (e.g., React, Next.js, Pydantic, Tailwind) incrementally with verification at each step.
* **`/spare:concurrency`** — Audits and writes race-free async, worker, queue, and locking logic, flagging deadlocks, unhandled rejections, and shared-state mutations.
* **`/spare:errorcraft`** — Replaces generic `try/catch` blocks and swallowed exceptions with structured, typed, observable error handling.

#### Module 4: `verify` — Testing, Debugging & Quality (8)
* **`/spare:tdd`** — Enforces a strict Red-Green-Refactor loop backed by `hooks/test-gate.mjs`: write a failing test first, verify it fails, write minimal code to pass, then refactor.
* **`/spare:forensics`** — Scientific root-cause debugging (reproduce → form hypothesis → isolate → prove → fix). Bans blind trial-and-error edits.
* **`/spare:triage`** — Converts raw stack traces, Sentry payloads, or production log dumps into a structured incident analysis and minimal fix plan.
* **`/spare:fuzz`** — Generates edge-case, boundary, malformed-input, and property-based tests designed to break hidden assumptions.
* **`/spare:flaky`** — Isolates and fixes non-deterministic tests caused by race conditions, shared global state, real timers, or brittle mocks.
* **`/spare:coverage`** — Identifies untested *critical business paths* and failure modes rather than chasing vanity 100% line-coverage metrics.
* **`/spare:replay`** — Writes a minimal, standalone reproduction script for a reported bug before touching a single line of production code.
* **`/spare:verdict`** — Runs a complete pre-PR verification gate (tests, typecheck, linter, diff size, secret scan) and outputs a pass/fail verdict before committing.

#### Module 5: `shield` — Security, Performance & Data (8)
* **`/spare:sentinel`** — Adversarial security audit of the current diff checking for IDOR, auth bypasses, SQL/NoSQL/command injection, race conditions, and leaked secrets.
* **`/spare:blast`** — Calculates the blast radius of a proposed change by tracing all downstream callers, public exports, and breaking contract impacts.
* **`/spare:perf`** — Profiles and fixes performance bottlenecks: N+1 queries, memory leaks, blocking event-loop operations, and unnecessary React re-renders.
* **`/spare:query`** — Optimizes SQL/NoSQL queries, composite indexes, join strategies, and execution plans (`EXPLAIN ANALYZE`).
* **`/spare:schema`** — Authors zero-downtime database migrations (expand-and-contract pattern) with safe, tested rollback scripts.
* **`/spare:cache`** — Designs safe caching strategies covering cache keys, TTLs, invalidation triggers, stampede prevention, and stale-while-revalidate.
* **`/spare:compliance`** — Audits diffs for PII exposure, unsafe logging hygiene, missing rate limits, and data-retention violations.
* **`/spare:deps`** — Audits third-party dependencies for known CVEs, restrictive licenses, abandoned packages, and unnecessary bundle bloat.

#### Module 6: `studio` — Frontend, UI & Design Engineering (8)
* **`/spare:a11y`** — Enforces WCAG 2.1 AA compliance, keyboard navigation, focus management, ARIA semantics, and screen-reader usability.
* **`/spare:motion`** — Crafts smooth 60fps micro-interactions and physics-based transitions using GPU-composited properties with `prefers-reduced-motion` support.
* **`/spare:tokens`** — Extracts and enforces design-system tokens (spacing, typography, color, radii) and eliminates hardcoded magic values.
* **`/spare:responsive`** — Audits layouts across mobile, tablet, desktop, and ultrawide viewports to eliminate overflow, clipping, and awkward breakpoints.
* **`/spare:vitals`** — Optimizes Core Web Vitals (LCP, CLS, INP), image loading, font strategy, and JavaScript bundle splitting.
* **`/spare:component`** — Builds composable, headless, accessible UI primitives with clean prop APIs and zero unnecessary re-renders.
* **`/spare:copy`** — Tightens UI microcopy, empty states, button labels, and error messages for maximum clarity and conciseness.
* **`/spare:darkmode`** — Verifies contrast ratios, semantic color tokens, elevation, and border visibility across both light and dark themes.

#### Module 7: `ship` — Git, CI/CD, Infra & Docs (8)
* **`/spare:commit`** — Groups staged/unstaged changes into atomic, conventional commits with crisp, accurate commit messages.
* **`/spare:pr`** — Generates concise, reviewer-friendly pull request descriptions summarizing *why*, *what changed*, and exact verification steps.
* **`/spare:bisect`** — Automates `git bisect` with a verification command to pinpoint the exact commit that introduced a regression.
* **`/spare:pipeline`** — Writes and optimizes GitHub Actions / CI workflows with proper dependency caching, matrix jobs, and minimal permissions.
* **`/spare:docker`** — Crafts multi-stage, minimal, non-root Dockerfiles and Compose setups optimized for layer caching and small image size.
* **`/spare:iac`** — Reviews Terraform, Kubernetes, and Pulumi manifests for configuration drift, over-privileged IAM roles, and cloud cost traps.
* **`/spare:changelog`** — Synthesizes clean, user-facing release notes from raw git history, grouping features, fixes, and breaking changes.
* **`/spare:docs`** — Updates READMEs, API references, and inline JSDoc/docstrings strictly from verified code truth—never from guesswork.

---

### 6.2 All 12 Specialized Subagents Explained

1. **`auditor` (`read-only`)** — Adversarial code reviewer whose sole mandate is trying to break code written by the main agent. Reports only concrete bugs, edge cases, and logic flaws with zero style nitpicks.
2. **`cartographer` (`read-only`)** — Runs in the background to map repository structure, module boundaries, dependency graphs, and call sites before large edits begin.
3. **`librarian` (`read-only`)** — Inspects installed package type definitions and official documentation so the main agent never hallucinates deprecated or non-existent APIs.
4. **`warden` (`read-only`)** — Dedicated security specialist that threat-models authentication flows, authorization checks, database queries, and external inputs.
5. **`profiler` (`read-only`)** — Analyzes algorithmic complexity, memory allocations, frontend bundle impact, and database query plans to flag performance regressions.
6. **`scribe` (`read-write`)** — Maintains synchronization between code and documentation—updating `README.md`, API docs, changelogs, and `.architecture.md` after changes land.
7. **`triage` (`read-only`)** — Parses raw error logs, CI failures, and stack traces to hand back a clean, isolated root cause and reproduction path.
8. **`architect` (`read-only`)** — Evaluates system design trade-offs, coupling, and long-term maintainability before multi-file refactors or new subsystems are built.
9. **`designer` (`read-only`)** — Reviews frontend components for visual hierarchy, spacing consistency, accessibility, responsive behavior, and dark-mode contrast.
10. **`dba` (`read-only`)** — Reviews database schemas, migrations, foreign-key constraints, and indexing strategies for zero-downtime safety and query performance.
11. **`steward` (`read-only`)** — Enforces repository conventions, naming consistency, and anti-bloat minimalism across every diff.
12. **`verifier` (`read-only + bash`)** — Executes real test suites, typecheckers, linters, and build commands to confirm the main agent's claims with actual tool output.

---

### 6.3 All 5 Deterministic Hooks Explained (`hooks/*.mjs`)

Executed via the cross-platform `hooks/run.mjs` runner so they work identically on macOS, Linux, and Windows:

1. **`secret-scan.mjs`** — Scans staged diffs for high-entropy strings, API keys, private keys, JWTs, and `.env` leaks; exits non-zero to block accidental credential commits.
2. **`test-gate.mjs`** — Auto-detects the project's test runner (`vitest`, `jest`, `pytest`, `go test`, `cargo test`) and executes it; blocks task completion if any test fails.
3. **`diff-guard.mjs`** — Measures the line count and file spread of the current git diff against a configurable threshold, warning or blocking when an agent introduces unrequested bloat.
4. **`type-lint-gate.mjs`** — Runs the project's detected typechecker and linter (`tsc --noEmit`, `biome`, `eslint`, `ruff`, `golangci-lint`) before PR creation.
5. **`drift-sync.mjs`** — Checks whether top-level architectural directories or schemas were modified without a corresponding update to `.architecture.md`.

---

### 6.4 All 4 Vanguard Companion Scripts Explained (`scripts/*.mjs`)

Zero-dependency Node.js utilities invoked directly by `vanguard` skills:

1. **`verify-api.mjs`** — Given a package name and symbol, locates its installed `.d.ts`, `.pyi`, or source export in `node_modules`/`.venv` and prints the exact signature and installed version.
2. **`chronicle.mjs`** — Given a file path or line range, runs `git log -S`, `git blame`, and searches for `Revert` commits affecting those lines, outputting a concise historical warning summary.
3. **`distill.mjs`** — Walks a target directory and extracts only exported symbols, interfaces, type aliases, class/function signatures, and import edges into a compact structural skeleton.
4. **`entropy-scan.mjs`** — Scans a directory for quantitative AI-slop indicators (empty/generic `catch` blocks, duplicate helper patterns, unused exports, excessive comment-to-code ratios) and outputs a structured report.