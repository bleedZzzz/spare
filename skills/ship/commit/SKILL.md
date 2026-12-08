---
name: spare-commit
command: /spare:commit
module: ship
description: Groups changes into atomic conventional commits with crisp, accurate messages.
triggers:
  - "commit these changes"
  - "split this into commits"
hooks:
  pre: secret-scan
---

# /spare:commit

## Objective
One logical change per commit, message says why: a history a bisect can walk and a reviewer can trust.

## Protocol
1. Review the full diff; group by intent (feature, fix, refactor, chore, test). Mixed-intent files get split by hunks; anything uncommitted-and-unrelated is left out and named.
2. Subject: `<type>(<scope>): <imperative summary>` under 72 chars, describing the change, not the task ID.
3. Body only when the why is not obvious from the diff: motivation, the alternative rejected, and the risk taken.
4. Never commit half a logical change (types without code, code without its test) unless the intermediate state is intentionally shippable.
5. Run the project's pre-commit gates (secret-scan at minimum) before anything lands.

## Zero Noise
- No "misc fixes", no "WIP", no generated noise in the body.
- No commit without knowing what each hunk does.

## Output Contract
`✓ spare:commit — <n> commits:` followed by each subject line.
