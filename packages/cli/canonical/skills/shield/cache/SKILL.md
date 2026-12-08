---
name: spare-cache
command: /spare:cache
module: shield
description: Designs safe caching — keys, TTLs, invalidation triggers, stampede prevention.
triggers:
  - "cache this"
  - "design the caching strategy"
---

# /spare:cache

## Objective
Add caching that is correct before it is fast: keyed exactly, invalidated on every write path, and unable to stampede or serve poisoned data.

## Protocol
1. Define the key precisely: every input that changes the output is in the key — user/tenant scope included. Cross-tenant leakage is a correctness bug, not a perf note.
2. Choose TTL from the data's actual staleness tolerance, stated in one line; never a round number by habit.
3. Map every write path that changes the cached data to its invalidation trigger (delete, version bump, short TTL fallback). A write path with no trigger is a bug before deploy.
4. Prevent stampedes for expensive entries: single-flight/lock or probabilistic early refresh.
5. Decide failure mode: cache-down must degrade to origin, not to errors.

## Zero Noise
- No cache layer without answering 1–4 first.
- No "temporary" unbounded caches; size or TTL always bounded.

## Output Contract
`✓ spare:cache — <what>: key <shape>, ttl <x>, invalidation <paths>, stampede <strategy>`
