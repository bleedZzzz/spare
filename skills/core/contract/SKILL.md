---
name: spare-contract
command: /spare:contract
module: core
description: Designs the API/type contract first so implementation anchors to a strict, shared schema.
triggers:
  - "design the api contract first"
  - "define the types before implementing"
---

# /spare:contract

## Objective
Fix the boundary first: routes, TypeScript interfaces, GraphQL types, or Protobuf agreed in full before either side is implemented.

## Protocol
1. Write the contract in the project's existing style (zod, interfaces, protobuf) — do not introduce a new schema tool.
2. Every field gets a type, a required/optional verdict, and a one-line comment only where the name is not enough.
3. Define the error shape once: status/code/message and which side maps it.
4. Version the change: additive fields default-safe; renames and removals need an explicit migration note.
5. Implementation on either side starts only after this contract exists and is committed.

## Zero Noise
- No examples payloads unless a field is genuinely ambiguous.
- No "flexible" `any`/`unknown` escape hatches at the boundary.

## Output Contract
`✓ spare:contract — <name>: <n> fields, <n> error codes` followed by the contract file path.
