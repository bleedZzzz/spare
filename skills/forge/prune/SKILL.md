---
name: spare-prune
command: /spare:prune
module: forge
description: Removes unused dependencies, dead branches, unreachable paths, and over-engineered abstractions.
triggers:
  - "remove dead code"
  - "shrink this module"
---

# /spare:prune

## Objective
Shrink the codebase: dependencies nobody imports, branches nothing reaches, abstractions with one user.

## Protocol
1. Dependencies: for each, grep the whole repo for real imports (not comments or configs unless the config is live). Unimported and unscripted → remove and reinstall/lock.
2. Dead branches: feature flags permanently true/false, `else` arms unreachable by construction, platform checks for platforms the build targets can't produce. Verify with the flag/config source before cutting.
3. Abstractions: interfaces, base classes, or options with exactly one implementation/user — inline them unless the second user is already planned in a committed RFC.
4. After pruning, run the full test suite; if a test only exercised deleted code, delete the test with the code, noting it.

## Zero Noise
- No speculative "keep in case"; git keeps history, not the tree.
- No partial prunes — if it goes, its config, types, and docs go too.

## Output Contract
`✓ spare:prune — <n> deps, <n> branches, <n> abstractions removed; tests green`
