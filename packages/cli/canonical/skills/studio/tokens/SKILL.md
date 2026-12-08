---
name: spare-tokens
command: /spare:tokens
module: studio
description: Extracts and enforces design-system tokens; eliminates hardcoded magic values.
triggers:
  - "use design tokens here"
  - "clean up the hardcoded values"
---

# /spare:tokens

## Objective
Every spacing, color, radius, and type decision comes from the token set — no magic numbers, no hex literals drifting from the palette.

## Protocol
1. Read the existing token definition (CSS variables, Tailwind config, theme object) — the source of truth is what the project already has, never a new parallel system.
2. Replace hardcoded values with the nearest token. A value with no token within visual tolerance is a finding: either the design has a gap (propose one token) or the value is wrong (fix the value).
3. Off-scale values are allowed only with a named exception (third-party embed, canvas math) and a comment saying why.
4. After conversion, diff the rendered output — token work is invisible; any visual change is a mistake to investigate.

## Zero Noise
- No renaming or restructuring the token system in this skill.
- No "semantic" token layers invented for one file.

## Output Contract
`✓ spare:tokens — <n> values converted, <n> token gaps proposed`
