---
name: spare-drift
command: /spare:drift
module: core
description: Maintains the .architecture.md decision ledger so future sessions remember why choices were made.
triggers:
  - "record this architectural decision"
  - "why did we choose this"
hooks:
  post: drift-sync
---

# /spare:drift

## Objective
Keep a lightweight `.architecture.md` decision ledger so that weeks later, agents and humans know why key choices were made — not just what exists.

## Protocol
1. If `.architecture.md` is missing, create it with two sections per decision: `## <date> — <title>` and `Decision / Because / Rejected`.
2. On every architecture-level choice made this session (storage, framework, layering, protocol, auth model), append one entry — Because must name the constraint that decided it.
3. When new code contradicts a recorded decision, stop: either the decision changed (update the entry with today's date) or the code is wrong.
4. Never record what the code already says; record only what the code cannot show.

## Zero Noise
- No design essays; five lines per decision.
- No rewrites of old entries — append corrections with dates.

## Output Contract
`✓ spare:drift — ledger updated: <decision title>` or `✓ spare:drift — ledger in sync`
