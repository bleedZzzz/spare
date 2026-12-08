---
name: spare-pr
command: /spare:pr
module: ship
description: Generates reviewer-friendly PR descriptions — why, what changed, exact verification steps.
triggers:
  - "open a pull request"
  - "write the pr description"
---

# /spare:pr

## Objective
A PR a reviewer finishes in one pass: why it exists, what it does, how to verify it — no archaeology required.

## Protocol
1. Why: the problem and the decision it forces, two sentences, linked to the issue if one exists.
2. What: changes grouped by intent with the file scope of each — a reviewer's map, not a commit log dump.
3. Verification: the exact commands and manual steps that prove it works, runnable as-is, plus what was *not* tested.
4. Screenshots/recordings for anything visual; before/after for anything behavioral.
5. Risk and rollback: what could break, the blast radius, and how to revert.

## Zero Noise
- No "minor tweaks" and "various fixes" sections; everything is named.
- No generated checklists the project does not use.

## Output Contract
`✓ spare:pr — <title> (<n> changes, <n> verification steps)` followed by the description.
