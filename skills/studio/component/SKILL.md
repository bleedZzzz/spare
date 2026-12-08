---
name: spare-component
command: /spare:component
module: studio
description: Builds composable headless primitives with clean prop APIs and no wasted renders.
triggers:
  - "build this component"
  - "refactor this component api"
---

# /spare:component

## Objective
Components that compose: a minimal prop API, behavior separated from styling where the stack allows, and zero wasted renders.

## Protocol
1. API first: write the usage you want to see in the calling code, then implement. Props are the minimum that varies; everything else is internal.
2. Composition over configuration: `children`/slots instead of boolean prop matrices; controlled/uncontrolled follows the project's existing form patterns.
3. Semantics and a11y built in: the right host element, focus management, keyboard support — not bolted on later.
4. Render cost: memoize only at measured hot spots; stable identities for handlers/options objects passed down; no memo decoration by default.
5. State lives at the lowest level that needs it and is lifted only when shared.

## Zero Noise
- No `useEffect` for things derivable during render.
- No styling system mixing — the project's existing styling approach only.

## Output Contract
`✓ spare:component — <name>: <n> props, <n> composed parts` plus the usage snippet.
