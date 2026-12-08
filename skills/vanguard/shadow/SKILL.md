---
name: spare-shadow
command: /spare:shadow
module: vanguard
description: Verifies risky refactors by diffing old and new implementations against real inputs.
triggers:
  - "refactor this safely"
  - "prove the rewrite behaves the same"
---

# /spare:shadow

## Objective
Prove a refactor is behavior-identical by executing the old and new implementations side by side on real, varied inputs and diffing outputs and side effects.

## Protocol
1. Extract the old implementation into a runnable reference (copy, or keep the original callable).
2. Build at least 20 inputs: normal cases, boundaries (empty, single, huge), malformed, and concurrency-ish interleavings where relevant.
3. Run both implementations on every input; diff return values, thrown errors, and observable side effects (writes, network, time).
4. Any divergence is either a bug you introduced or an undocumented behavior you just discovered — fix or explicitly preserve it.

## Zero Noise
- No "looks equivalent" claims; only a printed diff table counts.
- Skip shadowing for pure renames and moves.

## Output Contract
`✓ spare:shadow — <n>/<n> inputs identical` or `✗ divergent: <case + delta>`
