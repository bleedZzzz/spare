---
name: spare-idiom
command: /spare:idiom
module: forge
description: Rewrites code to match the exact idioms and patterns of the surrounding repository.
triggers:
  - "make this idiomatic"
  - "match the project style"
---

# /spare:idiom

## Objective
Make new or foreign code indistinguishable from the project's own: naming, error style, async patterns, module layout.

## Protocol
1. Read three or four established files near the change and extract the actual conventions: naming case, error objects vs exceptions, promise style, folder boundaries, where types live.
2. Rewrite the target to those conventions — including imports order and how tests are structured next door.
3. Where the codebase is internally inconsistent, follow the majority of *recent* code and note the conflict in one line.
4. Run tests and lint; idiomatic output must be behavior-identical.

## Zero Noise
- No importing conventions from other projects or style guides; this repo is the only source.
- No churn on lines outside the change.

## Output Contract
`✓ spare:idiom — aligned to <n> observed conventions` or `✓ spare:idiom — already idiomatic`
