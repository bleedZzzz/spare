---
name: spare-compliance
command: /spare:compliance
module: shield
description: Audits diffs for PII exposure, logging hygiene, missing rate limits, retention violations.
triggers:
  - "check this for pii leaks"
  - "privacy review this change"
---

# /spare:compliance

## Objective
Keep personal data out of places it must not go: logs, errors, analytics, third parties, and beyond its retention clock.

## Protocol
1. Trace PII through the diff: every field that identifies a person (ids, emails, names, IPs, device ids, free text that can contain them) — where it enters, where it is stored, where it leaves.
2. Check logs and error reporting: no PII in log lines, exception messages, or telemetry payloads; redact or hash at the boundary.
3. Check egress: any third-party call receiving personal data needs a stated lawful basis/DPA in the ledger, or gets flagged.
4. Check access control on new endpoints/exports: authenticated, authorized, and rate-limited where they return personal data.
5. Retention: new stored PII gets a deletion path or an explicit retention note.

## Zero Noise
- No policy lectures; findings only, each tied to a line.
- False positives from field names alone are excluded — data flow, not naming.

## Output Contract
`✓ spare:compliance — no findings` or `✗ <n> findings:` each with severity + line + fix.
