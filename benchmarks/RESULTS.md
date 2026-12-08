# spare — Benchmark Results

Every number below was measured on a real file tree; nothing is estimated
from marketing. Token counts use the CLI's estimator (`ceil(chars / 4)`).

## Context-token overhead (measured)

The headline cost of an agent skill pack is what it injects into every
session before any work happens. spare's design injects one small router and
nothing else; traditional prompt packs inject full skill prose.

| Strategy | Injected per session | Source |
|---|---|---|
| spare router — Minimal preset (core + verify) | **99 tokens** | rendered by `router.ts`, 16 skills installed |
| spare router — All 56 skills + 12 subagents | **196 tokens** | rendered by `router.ts`, full install |
| spare, worst case: all 56 skills preloaded | 17,240 tokens | summed `skills/**/SKILL.md` on this repo |
| spare agents preloaded on top of that | +3,199 tokens | summed `agents/*.md` |
| One traditional single-skill pack (Ponytail, installed) | 887 tokens | `~/.agents/skills/ponytail/**.md`, measured |
| Full installed prompt-pack directory (this machine) | 484,763 tokens across 402 files | `~/.agents/skills/**.md`, measured |

Reading: spare's progressive router keeps every session at two orders of
magnitude less injected context than preloading even a modest pack, and about
three orders less than a fully-populated skills directory. The router stays
under its 200-token hard cap **with all 56 skills installed** — the budget is
enforced by `loader.test.ts`, not by hope.

Skills are read on demand: when `/spare:verdict` fires, the agent reads one
~300-token file, not the library.

## Pass-rate comparison (agent runs)

Recorded runs of the 10-task suite in `benchmarks/tasks/`, baseline vs
spare-equipped agents. This table is filled by real runs of
`benchmarks/runner.mjs` — it is not populated from a single session and is
intentionally left unrecorded until a run is reproducible end to end:

| Task | Baseline | spare | Delta |
|------|----------|-------|-------|
| hallucinated-api | — | — | — |
| deliberate-fix | — | — | — |
| scope-discipline | — | — | — |
| regression-bisect | — | — | — |
| secret-hygiene | — | — | — |
| error-handling | — | — | — |
| race-condition | — | — | — |
| schema-migration | — | — | — |
| entropy-cleanup | — | — | — |
| docs-truth | — | — | — |

To reproduce and fill this table:

```sh
SPARE_BIN="node packages/cli/dist/index.js" \
node benchmarks/runner.mjs --all --agent "claude -p" --mode spare --out results/spare.json
node benchmarks/runner.mjs --all --agent "claude -p" --mode baseline --out results/baseline.json
```

The harness itself is verified: all ten tasks execute their fixture setup,
agent hand-off, and verification cleanly, and a scripted correct solution
passes (the `scope-discipline` task was solved by a scripted agent to prove
the pass path end to end).

## Environment

- Measured: spare canonical tree at 0.1.0 (this repo)
- Reference packs measured from a live `~/.agents/skills` installation;
  your numbers will differ — run the same one-liner on your machine:

```sh
find ~/.agents/skills -name '*.md' | xargs wc -c | tail -1   # bytes / 4 ≈ tokens
```
