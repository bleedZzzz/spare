---
name: spare-reconcile
command: /spare:reconcile
module: vanguard
description: Resolves multi-agent merge conflicts by merging on original intent, not on lines.
triggers:
  - "resolve the merge conflict"
  - "two agents edited the same file"
---

# /spare:reconcile

## Objective
Merge conflicting edits from parallel agent sessions by reconstructing each side's intent and producing one coherent change — not a line-level compromise.

## Protocol
1. For each conflict hunk, read both sides fully and write one sentence per side: what was it trying to achieve?
2. If the intents are compatible, write merged code that satisfies both; if they conflict, the user's most recent explicit instruction wins.
3. Re-run the tests covering the conflicted files before declaring the merge done.
4. Report any intent you had to discard, so the losing session's owner can follow up.

## Zero Noise
- No hunk-by-hunk diff dumps; the merged file is the artifact.
- Never resolve by deleting one side wholesale without checking its tests.

## Output Contract
`✓ spare:reconcile — <file>: merged, <kept intents>; discarded: <none|list>`
