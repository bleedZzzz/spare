---
name: spare-blueprint
command: /spare:blueprint
module: core
description: Turns vague feature requests into strict, verifiable technical specifications before code.
triggers:
  - "spec out this feature"
  - "plan this before coding"
---

# /spare:blueprint

## Objective
Convert a fuzzy request into a strict technical spec — files, data flow, edge cases, verification — that any engineer could implement without asking follow-ups.

## Protocol
1. Restate the request as one sentence: actor, action, outcome. If any of the three is missing, ask exactly one question, then stop.
2. List every file to create or modify with a one-line reason. A file without a reason is out of scope.
3. Trace the data flow: input → transform → storage → output. Name each new route, table, type, or state field.
4. Write the edge-case checklist: empty, large, concurrent, unauthorized, offline — one line each.
5. End with the exact steps that will verify the implementation.

## Zero Noise
- No code, no pseudocode, no library picks unless the spec forces one.
- Out-of-scope ideas are dropped, never parked in a "future" section.

## Output Contract
`✓ spare:blueprint — <n> files, <n> edge cases` followed by the spec.
