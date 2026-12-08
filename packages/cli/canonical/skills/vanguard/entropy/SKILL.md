---
name: spare-entropy
command: /spare:entropy
module: vanguard
description: Audits AI-generated codebase rot and outputs an actionable cleanup score.
triggers:
  - "clean up the ai slop"
  - "audit code rot"
  - "how healthy is this directory"
script: scripts/entropy-scan.mjs
---

# /spare:entropy
## Objective
Find and remove AI-generated rot: dead wrappers, redundant try/catch, fake abstractions, and inconsistent conventions — measured, not vibes.

## Protocol
1. Run `node scripts/entropy-scan.mjs <dir>` and read the score and each metric.
2. For each finding class, list the concrete offenders (file:line) before touching anything.
3. Remove rot in priority order: duplicate helpers merged into one, empty catches given real handling or deleted, unused exports deleted or un-exported.
4. Re-run the scan and the tests; the score must improve and no test may break.

## Zero Noise
- No style nits, no renames for taste; only the scan's finding classes.
- Do not "fix" anything you cannot show in the before/after scan output.

## Output Contract
`✓ spare:entropy — score <before> → <after>, <n> items removed`
