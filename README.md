# spare

Whisper-quiet engineering skills for AI coding harnesses.

Write 56 skills and 12 subagents once in plain Markdown. spare compiles them
into the native format of Claude Code, Cursor, Codex CLI, Gemini CLI,
OpenCode, and Windsurf — and injects a ~150-token router instead of thousands
of tokens of preloaded prompts. Deterministic hooks (test gates, secret
scanning, diff limits) are enforced by code, not by asking nicely.

```
npx @sparecli/spare init
```

## Install channels

| Harness | Install |
| :--- | :--- |
| Any (auto-detect) | `npx @sparecli/spare init` |
| Claude Code | `/plugin marketplace add bleedZzzz/spare` → `/plugin install spare` |
| Cursor IDE | `/add-plugin spare` or `npx @sparecli/spare init` |
| Codex CLI | `npx @sparecli/spare init --harness codex` |
| Gemini CLI | `gemini extensions install https://github.com/bleedZzzz/spare` |
| OpenCode | `npx @sparecli/spare init --harness opencode` |
| Windsurf | `npx @sparecli/spare init --harness windsurf` |
| Universal registry | `npx skills add bleedZzzz/spare` |

## The seven modules

| Module | Skills | Focus |
| :--- | :--- | :--- |
| **vanguard** | 8 | AI-era hybrids: verify APIs against installed types, mine git history before refactoring, scan for AI-generated rot, bound cloud/LLM cost, distill subsystems |
| core | 8 | Blueprinting, scope discipline, decision ledgers, RFCs, decomposition, handoffs |
| forge | 8 | Surgical refactoring, craft passes, pruning, typing, migrations, concurrency, error handling |
| verify | 8 | TDD, forensics, triage, fuzzing, flaky-test repair, coverage, replays, pre-PR verdicts |
| shield | 8 | Security audits, blast radius, performance, queries, schema, caching, compliance, dependencies |
| studio | 8 | Accessibility, motion, tokens, responsive layout, vitals, components, copy, dark mode |
| ship | 8 | Commits, PRs, bisect, CI, Docker, IaC, changelogs, docs |

`vanguard` is the experimental edge: skills paired with zero-dependency
scripts that turn judgment calls into measured facts (`verify-api`,
`chronicle`, `entropy`, `distill`). Everything else hardens the fundamentals.

Presets: `minimal` (core + verify), `full-stack`, `security-first`,
`vanguard`, or all 56.

```sh
npx @sparecli/spare init --preset security-first
npx @sparecli/spare add sentinel tdd
npx @sparecli/spare upgrade      # non-destructive: local edits are preserved
npx @sparecli/spare doctor       # audit the install
npx @sparecli/spare list         # what is available and installed
```

## Architecture

```text
                canonical source (skills/ agents/ hooks/ scripts/)
                                  |
                    packages/cli  (@sparecli/spare)
          detect -> loader -> router -> adapters
                                  |
   Claude Code  Cursor  Codex  Gemini CLI  OpenCode  Windsurf
```

Four pillars:

1. **Write once, compile everywhere.** Canonical Markdown + YAML frontmatter;
   six adapters emit each harness's native format.
2. **Progressive context loading.** A ~150-token router maps intents to
   on-demand reads. Budget: 200 tokens, enforced by test.
3. **Deterministic guardrails.** Secret scan, test gate, diff guard,
   type/lint gate, drift sync — plain Node.js, cross-platform, wired into
   Claude Code hooks on install.
4. **Verifiable receipts.** A benchmark harness compares baseline vs
   spare-equipped runs. See [benchmarks/](benchmarks/).

## Benchmarks

Measured on the canonical tree: the full-install router injects **196
tokens** per session; preloading all 56 skills would inject **17,240**;
a fully-populated traditional skills directory measured **484,763** tokens
across 402 files on a live machine. Full method and reproduction:
[benchmarks/RESULTS.md](benchmarks/RESULTS.md).

## Compatibility

spare does not own your config. Routers are injected between idempotent
markers, `settings.json` hooks are unioned with existing entries, and
`upgrade` skips files you edited locally. Sections from other packs
(Superpowers, Ponytail, personal rules) survive installs and upgrades —
covered by tests.

Consent: installing spare means its hooks run without Claude Code's usual
per-command approval — `npm test` executes automatically at every Stop, and
`git commit` commands trigger a secret scan. That enforcement is the point;
don't install spare into a repository whose scripts you don't trust.

## License

MIT
