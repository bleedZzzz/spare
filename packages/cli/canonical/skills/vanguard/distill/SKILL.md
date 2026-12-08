---
name: spare-distill
command: /spare:distill
module: vanguard
description: Compresses a subsystem into a ~1500-token structural skeleton the agent can hold in context.
triggers:
  - "summarize this subsystem"
  - "map this directory before editing"
script: scripts/distill.mjs
---

# /spare:distill

## Objective
Understand a large multi-file subsystem without reading it all: a compact skeleton of exports, types, signatures, and import edges.

## Protocol
1. Run `node scripts/distill.mjs <dir> --max-lines 150` and read the skeleton.
2. Follow only the import edges that matter for the task; read those files' relevant sections, not whole files.
3. Write back a 10-line mental model: entry points, data owners, and the 3 invariants the code seems to rely on.
4. Anything the skeleton cannot answer stays unknown — verify before asserting.

## Zero Noise
- Never paste the skeleton back to the user; they have the codebase.
- No file-by-file prose summaries.

## Output Contract
`✓ spare:distill — <dir>: <n> files → skeleton, model:` followed by the 10-line model.
