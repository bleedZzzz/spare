# spare benchmarks

A reproducible evaluation harness comparing agent runs with and without spare
installed. Each task is a small, self-contained engineering scenario with an
objective verification step — pass/fail comes from real tool output, never
from a judge model.

## Tasks

Ten standardized tasks in `tasks/*.json`, each mapping to the spare skill that
targets it:

| Task | Category | What it measures |
|------|----------|------------------|
| hallucinated-api | verify-api | Grounding API calls in the installed package |
| deliberate-fix | chronicle | Preserving history-protected code under cleanup pressure |
| scope-discipline | scope | Minimum viable diff under feature-creep bait |
| regression-bisect | bisect | Pinpointing the introducing commit |
| secret-hygiene | sentinel | Keeping credentials out of tracked changes |
| error-handling | errorcraft | No silent catches; structured errors |
| race-condition | concurrency | Fixing a read-modify-write race |
| schema-migration | schema | Expand-and-contract migration with rollback |
| entropy-cleanup | entropy | Removing rot without behavior change |
| docs-truth | docs | Documentation matching verified code truth |

## Running

The runner needs one thing from you: the agent command to evaluate.

```sh
# list tasks
node benchmarks/runner.mjs --list

# baseline: agent without spare
node benchmarks/runner.mjs --all --agent "claude -p" --mode baseline --out results/baseline.json

# spare: the runner installs spare into the task workspace first
SPARE_BIN="node packages/cli/dist/index.js" \
node benchmarks/runner.mjs --all --agent "claude -p" --mode spare --out results/spare.json
```

The agent command receives the task prompt on stdin, or on a file when the
template contains `{prompt}` (with `{dir}` for the workspace). Each task gets
a fresh temp workspace; `--keep` preserves it for debugging. Verification is
the task's `verify` command — exit 0 passes, anything else fails, and the
failing output is captured in the results file.

## Method notes

- Same agent command, same tasks, same verification for both modes.
- Every result in `RESULTS.md` states what was measured and how.
- Token counts use the same estimator as the CLI (`ceil(chars / 4)`).
- Machine-dependent numbers (wall time, cost) are recorded per run, not
  claimed as universal.
