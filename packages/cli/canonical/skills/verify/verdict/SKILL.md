---
name: spare-verdict
command: /spare:verdict
module: verify
description: Runs the full pre-PR gate and issues an explicit pass/fail verdict before commit.
triggers:
  - "is this ready to merge"
  - "run the pre-pr checks"
hooks:
  pre: test-gate
  post: diff-guard
---

# /spare:verdict

## Objective
One verdict before a PR: tests, types, lint, diff size, secrets — executed, not remembered. PASS or FAIL with the failing evidence.

## Protocol
1. Run the gates for real: test suite, `tsc --noEmit` (or project typecheck), linter, secret-scan on the staged diff, diff-guard.
2. Each gate gets one line: `✓/✗ <gate> — <summary>`. A gate that cannot run (no tool configured) is marked `-` and named, not silently skipped.
3. On any ✗, stop: report the failure output that matters, fix it, and re-run the failed gates only.
4. Issue the verdict only when every gate is ✓ or explicitly waived by the user.

## Zero Noise
- No "should be fine"; every checkline comes from an actual run in this session.
- No verdict prose — the gate lines are the report.

## Output Contract
`✓ spare:verdict — PASS (<n> gates)` or `✗ spare:verdict — FAIL: <gates>`
