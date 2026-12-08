---
name: spare-typecheck
command: /spare:typecheck
module: forge
description: Systematically eliminates any, unsafe casts, and missing null checks in a target module.
triggers:
  - "remove the anys here"
  - "tighten the types in this module"
---

# /spare:typecheck

## Objective
Make the target module honestly typed: no lying `any`, no cast-as-hope, no implicit nulls crossing a boundary.

## Protocol
1. Inventory the dishonesty: `any`, `as` casts, non-null `!`, unchecked optionals, `@ts-ignore`. List with file:line.
2. Fix from the boundary inward — external input first (validate and parse, then trust), then internal flows inferred by the compiler.
3. Replace `as X` with real parsing or a type guard; replace `!` with an explicit branch when null is actually possible.
4. For structural mismatches, model the truth (union, discriminated state) instead of silencing the checker.
5. Finish with `tsc --noEmit` on strict settings (or the project's) — zero new suppressions.

## Zero Noise
- No `any` relocated to a helper as a "fix".
- Do not type the untestable more precisely than you can verify.

## Output Contract
`✓ spare:typecheck — <n> suppressions removed, tsc clean`
