# Contributing to spare

## The two rules

1. **Canonical sources only.** Skills live in `skills/<module>/<name>/SKILL.md`,
   subagents in `agents/<name>.md`, hooks in `hooks/*.mjs`, companion scripts
   in `scripts/*.mjs`. Never edit compiled output; it is generated.
2. **Budgets are law.** Skills stay under 600 tokens, the router under 200.
   The test suite fails on violation. Write tight: protocol steps are
   verifiable actions, not advice.

## Skill authoring

Follow the canonical schema exactly (see `skills/core/blueprint/SKILL.md` as
reference): frontmatter (`name`, `command`, `module`, `description` <=140
chars, `triggers`), then `## Objective`, `## Protocol`, `## Zero Noise`,
`## Output Contract`. Wire `hooks:`/`script:` only when a real hook or script
backs them — `scripts/verify-api.mjs` style wiring, not decoration.

New skills need: unique command, a home in one of the seven modules, and the
test suite green (`pnpm test` validates the whole tree automatically).

## Hooks and scripts

Zero dependencies, Node 18+, cross-platform (macOS, Linux, Windows — cmd.exe
quoting rules included). Every hook must exit 0 on the happy path and print a
`✓ spare:<name>` line; block with non-zero exit and a `✗` line that states the
remedy. Validate changes against this repo before proposing them.

## Setup

```sh
pnpm install
pnpm build     # compiles the CLI and syncs the canonical tree into packages/cli/canonical
pnpm test      # unit, budget, manifest, adapter and coexistence tests
pnpm lint      # tsc --noEmit
```

If you touched hooks or scripts, also run them directly — see
`hooks/run.mjs --help` and `scripts/*.mjs --help`.

## Pull requests

One logical change per PR. Run `pnpm build && pnpm test` and paste the real
output — claims of "tests pass" without output do not count. If your change
affects compiled output, include the diff of one adapter snapshot.

## Benchmarks

Behavioral claims about skills ("prevents scope creep") belong in
`benchmarks/tasks/` with an objective `verify` command. Add the task, run the
harness, and record only what you measured in `benchmarks/RESULTS.md`.
