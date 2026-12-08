---
name: spare-perf
command: /spare:perf
module: shield
description: Profiles and fixes real bottlenecks — N+1, leaks, event-loop blocking, re-render storms.
triggers:
  - "this is slow"
  - "profile and fix the bottleneck"
---

# /spare:perf

## Objective
Fix measured slowness, not imagined slowness: identify the dominant cost, fix it minimally, prove the improvement with numbers.

## Protocol
1. Measure first: a benchmark, profile, or timing log that names the hot path. No fix without a number.
2. Classify the dominant cost: N+1 queries, O(n²) over data, unbounded memory growth, synchronous CPU on the event loop, re-render storms, oversized payloads.
3. Fix with the smallest change that removes the dominant cost — one fix, then re-measure. Iterate only if still slow.
4. Guard the fix with a test or benchmark assertion so it cannot silently regress.

## Zero Noise
- No micro-optimizations off the hot path.
- No caching as a first resort; correctness before caching.

## Output Contract
`✓ spare:perf — <metric>: <before> → <after>` or `✗ cannot fix without a measurement; add <instrumentation>`
