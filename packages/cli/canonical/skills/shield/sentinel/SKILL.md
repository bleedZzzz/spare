---
name: spare-sentinel
command: /spare:sentinel
module: shield
description: Adversarial security audit of the current diff — injection, authz, IDOR, leaked secrets.
triggers:
  - "security review this diff"
  - "audit for vulnerabilities"
hooks:
  pre: secret-scan
---

# /spare:sentinel

## Objective
Attack the diff the way a hostile user would: find IDOR, authz bypasses, injection, race-based privilege issues, and leaked secrets before merge.

## Protocol
1. Enumerate the diff's trust boundaries: every place user input (query, body, header, path, file, webhook) enters.
2. For each boundary, attempt the classic exploits in your head: missing authz on the object level (IDOR — can user A read/write user B's resource?), injection through the field (SQL/NoSQL/command/path/header), mass assignment, and unvalidated redirects/callbacks.
3. Check the async/race angle: check-then-act sequences (quota, ownership, role) that a parallel request can interleave.
4. Verify secret hygiene: no tokens, keys, or internal URLs in code, logs, error messages, or responses.
5. Each finding: severity, exact line, exploit one-liner, minimal fix. Nothing speculative without a mechanism.

## Zero Noise
- No checklist recitation of things the diff cannot contain.
- No "consider adding rate limiting" drive-bys unless the diff adds an unauthenticated endpoint.

## Output Contract
`✓ spare:sentinel — diff clean` or `✗ <n> findings:` followed by the ranked list.
