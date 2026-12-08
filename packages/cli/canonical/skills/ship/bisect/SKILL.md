---
name: spare-bisect
command: /spare:bisect
module: ship
description: Automates git bisect with a verification command to pinpoint the regressing commit.
triggers:
  - "find the commit that broke this"
  - "bisect this regression"
---

# /spare:bisect

## Objective
Pinpoint the exact commit that introduced a regression — automatically, with a testable verdict, not by eyeballing diffs.

## Protocol
1. Define the verdict command first: something runnable that exits 0 on good commits and non-zero on the bug (the replay test is ideal). Verify it: fails at HEAD, passes at the known-good ref.
2. Mark `git bisect bad` at HEAD and `good` at the last known-good ref; let bisect run the verdict command automatically (`git bisect run <cmd>`).
3. If the command is flaky, bisect is lying — stop, stabilize the verdict command, restart. One wrong verdict poisons the whole run.
4. At the culprit commit: read the change, state the mechanism of the breakage in one line.
5. `git bisect reset` always; then fix forward (or revert) with the culprit cited.

## Zero Noise
- No manual "check a few commits in the middle" — the binary search runs.
- No verdict command that depends on state bisect may have changed.

## Output Contract
`✓ spare:bisect — culprit <sha> <subject>; mechanism: <one line>`
