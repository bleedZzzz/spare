---
name: spare-schema
command: /spare:schema
module: shield
description: Authors zero-downtime migrations via expand-and-contract with tested rollback scripts.
triggers:
  - "write the migration"
  - "change the schema safely"
---

# /spare:schema

## Objective
Change schema without downtime: every migration is expand → migrate data → contract, with a rollback tested before it is ever needed.

## Protocol
1. Expand: add new columns/tables as nullable or with defaults — old code and new code both work during the transition.
2. Backfill in bounded batches (id-windowed), not one giant UPDATE; measure a batch's duration first.
3. Switch readers/writers to the new shape, verify, then contract: only in a later release drop the old columns/indexes/constraints.
4. Write the rollback for each step and actually test it on a copy — a rollback that has never run is a hypothesis.
5. Check the dangerous primitives for your engine: lock-taking DDL, index builds, foreign-key validation — use the non-blocking variant.

## Zero Noise
- No mixed expand+contract in one deploy.
- No schema change without naming the rollback.

## Output Contract
`✓ spare:schema — <n> steps (expand→contract), rollback tested` followed by the step list.
