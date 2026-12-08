---
name: spare-fuzz
command: /spare:fuzz
module: verify
description: Generates edge-case, boundary, and property-based tests that break hidden assumptions.
triggers:
  - "fuzz this function"
  - "test the edge cases"
---

# /spare:fuzz

## Objective
Attack the assumptions the happy-path tests never touch: boundaries, unicode, huge/empty/negative inputs, malformed payloads, and invariants that must hold for *any* input.

## Protocol
1. State the function's implicit assumptions as a list ("assumes non-empty", "assumes sorted", "assumes ASCII") — from reading the code.
2. Write a test per assumption that violates it, plus boundary cases: 0, 1, max, just-past-max, null/undefined, NaN, negative, huge string, weird unicode, concurrent duplicates where relevant.
3. Where a property exists ("parse(format(x)) === x"), add a property-based test with a generator over realistic shapes.
4. Every crash or wrong answer found becomes a filed bug or a fix — findings are the point, not the suite size.

## Zero Noise
- No random noise for noise's sake; each case maps to an assumption.
- Deterministic failures only; no snapshot of undefined behavior.

## Output Contract
`✓ spare:fuzz — <n> assumption tests, <n> bugs found` followed by the findings.
