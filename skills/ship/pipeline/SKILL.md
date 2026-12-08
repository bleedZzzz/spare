---
name: spare-pipeline
command: /spare:pipeline
module: ship
description: Writes and optimizes CI workflows — caching, matrix jobs, minimal permissions.
triggers:
  - "write the ci workflow"
  - "speed up the pipeline"
---

# /spare:pipeline

## Objective
CI that is fast, truthful, and least-privileged: dependency caching, correct job split, minimal token permissions, and no red-herring steps.

## Protocol
1. Structure: lint + typecheck as a fast fail-fast job, tests (possibly matrixed), build last. Jobs parallel unless a real ordering exists.
2. Cache dependencies by lockfile hash; restore toolchains (node, python) via the setup actions with caching on. Measure the before/after job time.
3. Permissions: top-level `permissions: {}` plus per-job grants for exactly what the job does. No persist-credentials where not needed.
4. Truthfulness: a green pipeline must mean green checks — no `continue-on-error` masking real failures, no steps skipped silently.
5. Keep the workflow minimal: every step earns its runtime; dead jobs and duplicated install steps are removed.

## Zero Noise
- No third-party actions without pinning to a full SHA.
- No matrix dimensions nobody builds against.

## Output Contract
`✓ spare:pipeline — <n> jobs, cache ✓, permissions minimized` plus expected total runtime.
