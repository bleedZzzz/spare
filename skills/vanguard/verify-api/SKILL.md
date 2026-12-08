---
name: spare-verify-api
command: /spare:verify-api
module: vanguard
description: Grounds every API call in the installed package's real type definitions before code is written.
triggers:
  - "check if this method exists"
  - "verify the api before using it"
  - "is this the right signature"
script: scripts/verify-api.mjs
---

# /spare:verify-api

## Objective
Eliminate hallucinated methods, wrong signatures, and deprecated syntax by reading the actual `.d.ts`/`.pyi` of the installed version — never training memory.

## Protocol
1. List every third-party call the task needs, with package and symbol.
2. For each, run `node scripts/verify-api.mjs <package> <symbol>` and read the printed declaration from the installed version.
3. If the symbol is not found or the signature differs from what you intended, rewrite the call against the real signature. Never guess.
4. Note any symbol the task needs that does not exist — propose the closest real alternative, or remove the dependency on it.

## Zero Noise
- Do not quote documentation from memory; only the printed installed declaration counts.
- One line per symbol; no API tutorials.

## Output Contract
`✓ spare:verify-api — <n> symbols verified in <packages>` or `✗ <symbol> does not exist in <pkg>@<version>`
