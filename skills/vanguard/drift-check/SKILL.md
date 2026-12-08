---
name: spare-drift-check
command: /spare:drift-check
module: vanguard
description: Cross-checks frontend calls and types against backend routes and schemas before runtime.
triggers:
  - "check the contract between frontend and backend"
  - "do these types still match the api"
hooks:
  post: drift-sync
---

# /spare:drift-check

## Objective
Catch client/server contract drift deterministically: every fetch/mutation call checked against the real routes, OpenAPI spec, or SQL schema.

## Protocol
1. Collect the client side: every fetch/axios/rpc call with its path, method, and payload type.
2. Collect the server side: route handlers, OpenAPI/GraphQL schema, or SQL columns — whichever exists.
3. Diff field by field: missing routes, wrong methods, renamed or typed-differently fields, required fields the client never sends.
4. Fix at the boundary the project's convention says owns the contract (usually shared types), then re-run the check until zero mismatches.

## Zero Noise
- No "they probably match" — each pair is explicitly matched or reported.
- Do not edit both sides silently; name which side owns the truth.

## Output Contract
`✓ spare:drift-check — <n> calls, 0 mismatches` or `✗ <call>: <mismatch>`
