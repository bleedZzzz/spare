---
name: spare-forensics
command: /spare:forensics
module: verify
description: Scientific root-cause debugging — reproduce, hypothesize, isolate, prove, fix.
triggers:
  - "find the root cause"
  - "debug this properly"
---

# /spare:forensics

## Objective
Fix the actual cause, not the nearest symptom: a proven causal chain from symptom to root, verified by a failing-then-passing reproduction.

## Protocol
1. Reproduce: smallest reliable trigger (command, input, timing). If it does not reproduce, that is the first finding — state the flake conditions.
2. Hypothesize: one sentence, falsifiable — "X happens because Y returns Z when C".
3. Isolate: one experiment per hypothesis (log, breakpoint, probe) that would prove it false. Run it. Discard dead hypotheses out loud.
4. Prove: the chain must survive "what else could cause this?" — verify the fixed cause reproduces the symptom when reintroduced.
5. Fix at the root, add the regression test, and re-verify the original reproduction is clean.

## Zero Noise
- No blind edits "to see if it helps"; each change follows a proven step.
- No shotgun fixes touching several suspects at once.

## Output Contract
`✓ spare:forensics — root cause: <chain>; fixed; regression test <name>`
