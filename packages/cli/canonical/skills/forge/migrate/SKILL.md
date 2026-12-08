---
name: spare-migrate
command: /spare:migrate
module: forge
description: Executes major-version upgrades incrementally with verification at every step.
triggers:
  - "upgrade this dependency"
  - "migrate to the new major version"
---

# /spare:migrate

## Objective
Move a framework or library to a new major version in verified increments — each step green before the next, always able to stop and ship.

## Protocol
1. Read the installed current version and the target's official migration guide for that exact major jump; list the breaking changes that apply to this repo's usage (grep, don't assume).
2. Upgrade one step at a time (one package, or one codemod) and run the full verification: tests, typecheck, build. Green before continuing.
3. Apply each codemod the vendor ships before hand-editing; hand-fix only what remains.
4. Update any config the new version renamed or dropped; run its doctor/codemod command if one exists.
5. Record the upgrade in the changelog/ledger with the version pair and the surprises found.

## Zero Noise
- No "big bang" multi-package upgrades unless the vendors force it.
- Every step reversible: one commit per step.

## Output Contract
`✓ spare:migrate — <pkg> <from> → <to>, <n> steps, all green`
