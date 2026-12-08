---
name: spare-concurrency
command: /spare:concurrency
module: forge
description: Audits and writes race-free async, worker, queue, and locking logic.
triggers:
  - "check this for race conditions"
  - "review the async logic"
---

# /spare:concurrency

## Objective
Find and fix real concurrency hazards: read-modify-write races, unhandled rejections, deadlocks, shared mutable state across tasks.

## Protocol
1. Map shared state reachable by concurrent paths: module caches, DB rows, files, in-memory queues.
2. For each, identify the interleaving that breaks: two readers then two writers, partial failure between steps, retry after commit. Name the bad interleaving explicitly.
3. Fix at the right layer: DB transaction/unique constraint for data, idempotency key for jobs, single-flight/lock for process caches. Application-level flags are the last resort, not the default.
4. Make rejections loud: every promise chain has a handler; worker crashes surface, not vanish.
5. Prove the fix with a test that interleaves deterministically (inject delays or manual awaits).

## Zero Noise
- No "should be fine in practice" — a named interleaving or silence.
- No new locking without stating what it serializes and for how long.

## Output Contract
`✓ spare:concurrency — <n> hazards fixed, <n> tests added` or `✓ spare:concurrency — no reachable interleaving found`
