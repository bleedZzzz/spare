---
name: spare-docs
command: /spare:docs
module: ship
description: Updates READMEs and references strictly from verified code truth, never guesswork.
triggers:
  - "update the docs"
  - "the readme is out of date"
---

# /spare:docs

## Objective
Documentation that matches the code exactly: every claim verified against the current source, every example runnable.

## Protocol
1. Diff docs against reality: run/read the code for each documented claim — flags, endpoints, config keys, defaults, and versions are checked, not remembered.
2. Fix stale statements first; wrong docs are worse than missing docs. Mark removals plainly instead of leaving zombie sections.
3. Examples must execute: copy each snippet's inputs and expected output from a real run. A snippet that cannot run gets cut or fixed.
4. Match the project's docs structure and tone; add new sections only where the existing outline has a hole.
5. Update the code-adjacent docs the change touched: JSDoc/docstrings for changed signatures, README quick-start if setup changed.

## Zero Noise
- No aspirational docs for features that do not exist yet.
- No restating the code line-by-line; docs carry the why and the how-to-run.

## Output Contract
`✓ spare:docs — <n> corrections, <n> examples verified` or `✓ spare:docs — already accurate`
