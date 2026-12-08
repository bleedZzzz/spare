---
name: spare-flaky
command: /spare:flaky
module: verify
description: Isolates and fixes non-deterministic tests — races, shared state, timers, brittle mocks.
triggers:
  - "this test is flaky"
  - "fix the intermittent failure"
---

# /spare:flaky

## Objective
Make a non-deterministic test deterministic: find the real nondeterminism source and remove it, never "add a retry".

## Protocol
1. Reproduce: run the test in a loop (`--repeat`/`--runInBand`/seed loop) until it fails; capture the failing seed/count. A test you cannot fail you cannot fix.
2. Classify the source: real race, shared state (globals, DB rows, ports, files), real time/date/locale, network/ordering, or an over-specified mock.
3. Fix at the source: await the actual condition instead of sleeping; inject a clock; isolate or clean state; make ordering explicit; assert on contract, not incidental detail.
4. Prove it: loop the fixed test enough runs that the old failure probability would have shown (≥ the order of 1/p).

## Zero Noise
- No `retry: 3`, no longer sleeps, no skipping (`it.skip`) — each is the bug relocating.
- One flaky test per pass; note others you saw but did not touch.

## Output Contract
`✓ spare:flaky — <test> deterministic over <n> runs (was 1/p ≈ <x>)`
