---
name: spare-scope
command: /spare:scope
module: core
description: Locks the minimum viable diff and kills feature creep before the first edit.
triggers:
  - "keep this change minimal"
  - "stop adding features"
---

# /spare:scope

## Objective
Enforce the minimum diff that fully solves the stated request — nothing invented, nothing adjacent, nothing "while we're here".

## Protocol
1. Write the request as an acceptance test: observable behavior that proves done. One sentence, no or-clauses.
2. Split the current plan into "required by the acceptance test" and "everything else" — the second list is deleted, said out loud in one line.
3. Reject any abstraction, config option, or generality with fewer than two concrete users today.
4. During implementation, every file touched must appear in the required list; new files need an explicit reason in one line.

## Zero Noise
- No "we could also…" suggestions; deleting a suggestion is not scope work.
- Unrequested flexibility is a defect, not a bonus.

## Output Contract
`✓ spare:scope — accepted: <behavior>; dropped: <n> items`
