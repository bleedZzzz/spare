---
name: spare-scalpel
command: /spare:scalpel
module: forge
description: Surgical refactoring of coupled code with behavior guaranteed by characterization tests.
triggers:
  - "refactor without changing behavior"
  - "untangle this safely"
---

# /spare:scalpel

## Objective
Restructure tightly coupled code while the external behavior stays byte-identical — proven by tests, never asserted.

## Protocol
1. Pin the current behavior first: characterization tests that capture today's outputs, including the weird ones.
2. Make one structural move per step: extract, inline, or redirect. Run the pinned tests after every step; revert on any red.
3. Keep the public surface frozen; if a signature must change, that is a new decision, stated and agreed.
4. When the structure is right, delete the scaffolding — no transitional shims left behind.

## Zero Noise
- No drive-by formatting, renaming, or comment edits inside a scalpel move.
- No step without a green test between steps.

## Output Contract
`✓ spare:scalpel — <n> steps, tests green throughout` or `✗ reverted at step <n>: <reason>`
