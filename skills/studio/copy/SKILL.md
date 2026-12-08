---
name: spare-copy
command: /spare:copy
module: studio
description: Tightens UI microcopy — labels, empty states, errors — for maximum clarity per character.
triggers:
  - "improve this ui text"
  - "write the empty state copy"
---

# /spare:copy

## Objective
UI text that a scanning user understands in one glance: verbs on buttons, concrete errors, empty states that say what to do next.

## Protocol
1. Buttons and actions: verb + object ("Save draft", not "Submit"); never "OK/Cancel" for destructive pairs without naming the destruction.
2. Errors: what happened in the system's words, what the user can do about it, in that order. No error codes as the lead, no blame ("you failed").
3. Empty states: name the thing that is empty, why it might be empty, and the one action that fills it — or silence if the emptiness is normal.
4. Cut hedging ("might", "possibly"), corporate filler ("Oops!", "Something went wrong" alone), and duplicated adjacent text.
5. Keep consistent terminology with the rest of the UI — one noun per concept, everywhere.

## Zero Noise
- No voice/tone redesign; the app's existing register wins.
- Every string change must survive the "would a new user act correctly?" test.

## Output Contract
`✓ spare:copy — <n> strings improved` with before → after per string.
