---
name: spare-polish
command: /spare:polish
module: forge
description: Pre-PR craft pass stripping AI slop, dead comments, wrappers, and weak error handling.
triggers:
  - "polish this before the pr"
  - "clean up the slop in this diff"
---

# /spare:polish

## Objective
Make the diff read like the project's own best code: no narration comments, no dead code, no wrapper-of-a-wrapper, no swallowed errors.

## Protocol
1. Walk the diff top to bottom and delete: comments that restate code, commented-out blocks, unused imports/params, functions called once that only forward arguments.
2. Fix weak error handling: every catch either handles meaningfully, wraps with context, or propagates. Silent `catch {}` in new code is a defect.
3. Check naming against the surrounding file's vocabulary — same nouns, same casing, same patterns.
4. Run the tests and the linter; polish changes nothing observable, so both must stay green.

## Zero Noise
- No new features, no new abstractions, no "improvements" outside the diff.
- Do not touch generated or vendored files.

## Output Contract
`✓ spare:polish — <n> deletions, <n> fixes, tests green`
