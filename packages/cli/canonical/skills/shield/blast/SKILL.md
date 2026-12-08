---
name: spare-blast
command: /spare:blast
module: shield
description: Calculates a change's blast radius — every downstream caller and breaking contract impact.
triggers:
  - "what does this change break"
  - "who calls this"
---

# /spare:blast

## Objective
Know exactly what a change can break before making it: all callers, all public exports, all wire contracts, all config consumers.

## Protocol
1. List the changed symbols' full caller sets: in-repo callers via grep, dynamic callers (string-based routes, reflection, DI containers) called out explicitly.
2. List external contract surfaces the change touches: public API responses, events/messages, DB schema, CLI flags, env vars, generated clients.
3. For each caller/contract, mark: unchanged / compatible / breaking. Breaking items get the migration note inline.
4. State the deploy-order constraint if any (schema before code, consumer before producer).
5. Anything you could not trace to ground truth is listed as unknown, not assumed safe.

## Zero Noise
- No callgraph dumps; only items whose status changed.
- One line per impact; the table is the artifact.

## Output Contract
`✓ spare:blast — <n> callers, <n> contracts, <n> breaking` followed by the breaking list.
