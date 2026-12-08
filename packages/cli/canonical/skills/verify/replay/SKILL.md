---
name: spare-replay
command: /spare:replay
module: verify
description: Writes a minimal standalone reproduction script before touching production code.
triggers:
  - "reproduce this bug first"
  - "write a repro"
---

# /spare:replay

## Objective
Turn a bug report into a minimal standalone script that fails today and passes after the fix — the contract every change is judged against.

## Protocol
1. Reduce the report to essentials: the smallest input, setup, and call that triggers the wrong behavior. Delete everything else.
2. Write it as a runnable script or single test with no framework beyond what exists — it prints expected vs actual and exits non-zero on the bug.
3. Confirm it fails on the current code for the reported reason, not an incidental one (missing env, unrelated type error).
4. Only then fix production code; the replay must go green with no edits to the replay itself.
5. Keep the replay as the regression test (or convert it into the test suite's idiomatic form).

## Zero Noise
- No fixing before the repro fails; that is the whole gate.
- No sprawling repro — if it needs two services, mock to the boundary.

## Output Contract
`✓ spare:replay — <file> fails → green after fix (<n> lines)`
