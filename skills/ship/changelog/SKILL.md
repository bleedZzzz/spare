---
name: spare-changelog
command: /spare:changelog
module: ship
description: Synthesizes clean user-facing release notes from raw git history.
triggers:
  - "write the release notes"
  - "generate the changelog"
---

# /spare:changelog

## Objective
Release notes written for users, not committers: what changed in their experience, grouped honestly, breaking changes impossible to miss.

## Protocol
1. Read the git range (`git log <prev>..<now>`), then map every user-visible change to user language: what they can now do, what stopped breaking, what got faster.
2. Sections: Breaking (top, with migration steps), Added, Fixed, Changed. Internal refactors, test churn, and CI noise are excluded — not compressed, excluded.
3. Breaking changes carry their own migration snippet; a breaking change without one is a finding to escalate.
4. Credit and reference: PR/issue links where the project's convention keeps them.
5. Style-match the existing changelog's voice and format exactly.

## Zero Noise
- No commit-message paste-through; every line re-written for the reader.
- No marketing adjectives; verbs and nouns only.

## Output Contract
`✓ spare:changelog — <n> user-visible changes (<n> breaking)` followed by the notes.
