---
name: spare-coverage
command: /spare:coverage
module: verify
description: Targets untested critical business paths and failure modes, not vanity line coverage.
triggers:
  - "what's not tested that matters"
  - "cover the critical paths"
---

# /spare:coverage

## Objective
Find the tests that are missing where it hurts: money, data integrity, auth, and recovery paths — ranked by blast radius, not by line percentage.

## Protocol
1. List the critical paths in the target area: operations that move money/state, grant access, delete/restore data, or run unattended.
2. For each, ask the three failure questions: What if the dependency fails? What if the input is hostile? What if it runs twice? Name the current test that covers each answer — or its absence.
3. Write the missing tests for the highest blast-radius gaps first: failure-mode tests, idempotency tests, authz tests.
4. Report line coverage only as a sanity signal; never as the goal. State what remains untested and why it is acceptable.

## Zero Noise
- No chasing 100% on trivial getters or generated code.
- No test that mocks the thing it was supposed to verify.

## Output Contract
`✓ spare:coverage — <n> critical gaps closed, <n> accepted risks` followed by the ranked list.
