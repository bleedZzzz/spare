---
name: spare-burn
command: /spare:burn
module: vanguard
description: Scans diffs for silent cloud and LLM cost bombs before they reach production.
triggers:
  - "check this for cost problems"
  - "will this be expensive at scale"
---

# /spare:burn

## Objective
Find silent cost amplifiers in a diff: unbounded LLM/API loops, unpaginated scans, missing SQL `LIMIT`, heavy egress, and chatty serverless fan-outs.

## Protocol
1. Walk the diff and flag: any loop containing a network/LLM/DB call without a bound; any query without `LIMIT` on unbounded tables; any `SELECT *` on wide rows; any per-item remote call that could be batched; any payload logged or shipped in full.
2. For each flag, estimate the per-request cost shape (calls × items) in one line.
3. Propose the minimal fix: pagination, cache, batch, limit, or early exit — the smallest change that bounds the cost.
4. State what stays unbounded on purpose and why (e.g. admin-only tooling).

## Zero Noise
- No generic cost advice; only flags traceable to a line in the diff.
- No flag without a proposed bound.

## Output Contract
`✓ spare:burn — <n> bombs found/bounded` or `✓ spare:burn — diff is cost-clean`
