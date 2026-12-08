---
name: spare-errorcraft
command: /spare:errorcraft
module: forge
description: Replaces swallowed exceptions and generic try/catch with structured, observable errors.
triggers:
  - "fix the error handling here"
  - "these errors are being swallowed"
---

# /spare:errorcraft

## Objective
Turn error handling from noise into structure: typed errors, real context, one reporting path, zero silent swallows.

## Protocol
1. Inventory the current handling: catches that log-and-continue, `catch (e) {}`, generic `Error("failed")`, errors rethrown without context.
2. Define the project's error types once (domain errors with codes) — reuse what exists before adding.
3. Each boundary catches only what it can handle; everything else propagates with added context (what operation, which id).
4. Log once at the top level with the full chain — not at every layer. No double-wrapping the same failure.
5. For each remaining catch, state in one line what recovery it performs; if the answer is "nothing", delete the catch.

## Zero Noise
- No wrapping libraries unless the project already has one.
- User-facing messages and internal error chains stay separate.

## Output Contract
`✓ spare:errorcraft — <n> catches fixed, <n> deleted, <n> error types`
