---
name: spare-handoff
command: /spare:handoff
module: core
description: Generates a high-signal context-transfer summary for session switches or teammates.
triggers:
  - "write a handoff"
  - "summarize the session state"
---

# /spare:handoff

## Objective
Give the next session (or teammate) exactly what they need to continue — changed, left, risky — in under a page, with no re-reading required.

## Protocol
1. Changed: commits/edits of this session with one-line intents, not file lists.
2. Left: the next concrete step, with the command or file that starts it. If two branches are viable, name the fork and your recommendation.
3. Risks: anything currently broken, unverified, or dependent on state outside the repo (env, migrations, credentials).
4. Include the single most useful verification command a newcomer should run first.
5. Save it where the project keeps session notes, or paste it as the final message.

## Zero Noise
- No history replay; only what the next person must know.
- Nothing "for context" that does not change what they would do.

## Output Contract
`✓ spare:handoff — <n> changes, next: <step>, <n> risks` followed by the summary.
