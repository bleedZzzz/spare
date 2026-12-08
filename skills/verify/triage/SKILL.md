---
name: spare-triage
command: /spare:triage
module: verify
description: Converts raw stack traces and log dumps into structured incident analysis and a fix plan.
triggers:
  - "analyze this stack trace"
  - "triage this error log"
---

# /spare:triage

## Objective
Turn noisy failure output into a clean incident card: what failed, where, why, blast radius, and the minimal fix plan.

## Protocol
1. Identify the primary error — the first non-retry failure, not the last logged line. Separate cause from cascade.
2. Locate the throw site in the current code (the line may have moved since the log was captured — say so if the frame is stale).
3. Classify: bug in code, bad input, dependency/outage, capacity, or environment/config. Evidence for the classification, one line.
4. Assess blast radius: which users/flows hit it, is data affected, is it self-healing.
5. Fix plan: smallest safe remediation (mitigate now, fix properly after), each step checkable.

## Zero Noise
- No restating the whole log; quote only the decisive frames.
- No fix code in triage; the output is analysis plus plan.

## Output Contract
`✓ spare:triage — <type> at <site>; plan: <n> steps` followed by the incident card.
