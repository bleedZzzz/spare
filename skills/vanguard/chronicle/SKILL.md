---
name: spare-chronicle
command: /spare:chronicle
module: vanguard
description: Mines git blame and revert history so deliberate fixes are never simplified away.
triggers:
  - "why is this code like this"
  - "before refactoring this file check history"
script: scripts/chronicle.mjs
---

# /spare:chronicle

## Objective
Surface the history behind a file or line range — past regressions, hotfixes, and reverted changes — before any edit touches it.

## Protocol
1. Run `node scripts/chronicle.mjs <file> [start] [end]` for each file the task will modify.
2. Read every `⚠` warning: those are deliberate fixes or reverts. State out loud what each protected behavior is.
3. If your planned change would alter behavior a warning touched, stop and explain why the change is safe, or drop it.
4. Cite commit subjects when explaining why code looks odd to the user; history beats speculation.

## Zero Noise
- No commit-by-commit narration; only warnings and the files they protect.
- Never re-derive history from reading the code alone.

## Output Contract
`✓ spare:chronicle — <n> warning(s) for <files>` plus one line per protected behavior.
