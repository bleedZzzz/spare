---
name: spare-deps
command: /spare:deps
module: shield
description: Audits dependencies for CVEs, licenses, abandonment, and bundle bloat.
triggers:
  - "audit our dependencies"
  - "is this package safe to add"
---

# /spare:deps

## Objective
Every dependency earns its place: no known CVEs, compatible license, maintained upstream, and no weight it does not pay for.

## Protocol
1. Run the ecosystem's audit (npm audit / pip-audit / cargo audit) and triage: exploitable-in-this-repo vs noise, by checking whether the vulnerable code path is reachable.
2. For each new/updated package: license compatible with this project's, last release within a sane window (or a stated reason), download health.
3. Bundle weight: measure what a frontend dependency adds (or backend cold-start); flag heavy imports that a lighter alternative or subpath import replaces.
4. Replacements only when the cost is real — one line on what gets removed and why the replacement is smaller/safer.

## Zero Noise
- No transitive-depth avalanche dumps; the top of the tree only.
- No version bumps without their breaking-change notes read.

## Output Contract
`✓ spare:deps — <n> reachable vulns fixed, <n> flagged` or `✓ spare:deps — clean`
