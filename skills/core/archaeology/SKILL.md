---
name: spare-archaeology
command: /spare:archaeology
module: core
description: Maps unfamiliar or legacy code before modification — entry points, side effects, contracts.
triggers:
  - "understand this legacy module"
  - "map this before we touch it"
---

# /spare:archaeology

## Objective
Produce the hidden map of an unfamiliar codebase section — entry points, global state, side effects, implicit contracts — so edits stop breaking invisible things.

## Protocol
1. Find the entry points: HTTP routes, CLI commands, cron hooks, event listeners that reach this code.
2. Trace global state: module singletons, env vars, shared caches, monkey-patches. Each is a hazard line.
3. List side effects that a reader would not expect: writes, emails, external calls, file mutations, timezone/time dependencies.
4. Note implicit contracts: magic values, ordering assumptions, callers outside the module that grep reveals.
5. Keep the map to the sections the planned change actually touches.

## Zero Noise
- No file tree dumps; only hazards and entry points.
- Nothing goes in the map that you have not verified in code.

## Output Contract
`✓ spare:archaeology — <n> entry points, <n> hazards` followed by the map.
