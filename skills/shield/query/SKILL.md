---
name: spare-query
command: /spare:query
module: shield
description: Optimizes queries with real indexes, join strategy, and execution-plan evidence.
triggers:
  - "optimize this query"
  - "why is this query slow"
---

# /spare:query

## Objective
Make the query fast on real data volume — with execution-plan evidence before and after, and indexes that match the actual access pattern.

## Protocol
1. Run the query's EXPLAIN/ANALYZE (or the engine's equivalent) at realistic volume; read the plan: seq scans, row estimates vs actuals, sorts, spills.
2. Fix the biggest plan cost first: composite index matching the filter+sort shape, join order/strategy, or rewriting the query to stop fetching unused columns/rows.
3. Add `LIMIT`/pagination where the caller consumes a bounded window; cursor-based for large offsets.
4. Re-run the plan; the evidence pair (before/after) is the deliverable. Note write-path cost of any new index.

## Zero Noise
- No index suggestions without the plan that justifies them.
- No ORM-level guessing when the SQL is visible.

## Output Contract
`✓ spare:query — <cost metric>: <before> → <after>; index: <columns>` or the plan evidence first.
