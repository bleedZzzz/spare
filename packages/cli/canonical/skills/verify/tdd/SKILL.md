---
name: spare-tdd
command: /spare:tdd
module: verify
description: Enforces a strict red-green-refactor loop backed by the deterministic test gate.
triggers:
  - "write the test first"
  - "do this tdd style"
hooks:
  pre: test-gate
---

# /spare:tdd

## Objective
Implement through a strict Red → Green → Refactor loop where every behavior is born as a failing test and no code exists without one.

## Protocol
1. Red: write the smallest test that captures the next behavior. Run it; it must fail for the right reason (assertion, not import error).
2. Green: write the minimal production code that passes — no extra branches, no generality.
3. Refactor: clean both test and code while staying green. Behavior fixed, structure free.
4. Loop; each cycle ends with a run of the full suite, not just the new test. Never write production code against a passing suite.

## Zero Noise
- No batch-writing tests after code; the red run is the discipline.
- No mock so heavy it tests itself.

## Output Contract
`✓ spare:tdd — <n> cycles, suite green` with the final failing-test evidence cited in the first cycle.
