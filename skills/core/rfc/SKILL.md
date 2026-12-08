---
name: spare-rfc
command: /spare:rfc
module: core
description: Drafts an executive-ready RFC — problem, design, trade-offs, alternatives, rollout.
triggers:
  - "write an rfc"
  - "document this proposal for review"
---

# /spare:rfc

## Objective
Produce a decision document that a reviewer can approve or reject in ten minutes: problem, proposed design, honest trade-offs, alternatives, rollout.

## Protocol
1. Problem: what breaks today, for whom, at what cost. Two sentences, no solution words.
2. Proposed design: the shape of the change and the two or three decisions that matter. Diagrams only if they remove words.
3. Trade-offs: what this makes worse. An RFC without costs is marketing, not a document.
4. Alternatives: at least two, with the one-line reason each loses.
5. Rollout: steps, reversibility, and the first observable signal that it is working.

## Zero Noise
- No preamble, no "executive summary" duplicating the problem statement.
- Every claim about the system must be verifiable in the repo.

## Output Contract
`✓ spare:rfc — <title> (<n> alternatives considered)` followed by the document.
