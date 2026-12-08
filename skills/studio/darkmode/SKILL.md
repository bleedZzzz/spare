---
name: spare-darkmode
command: /spare:darkmode
module: studio
description: Verifies contrast, semantic color, elevation, and border visibility across both themes.
triggers:
  - "fix dark mode"
  - "check both themes"
---

# /spare:darkmode

## Objective
Both themes are first-class: contrast holds, semantic tokens map correctly, elevation reads correctly, and nothing vanishes or glares.

## Protocol
1. Token mapping: colors referenced through semantic tokens (surface, text, border) — any hardcoded light-theme hex leaking into dark mode is a defect.
2. Contrast both directions: text ≥ 4.5:1 in dark too; large areas of pure `#000`/`#fff` avoided in favor of the token scale; brand accents re-checked, not assumed.
3. Elevation: dark themes express depth with lighter surfaces, not shadows — verify raised surfaces actually read as raised.
4. Borders and dividers: visible in dark without being loud; check images, charts, and third-party embeds for transparent backgrounds that turn invisible or blinding.
5. System-preference default honored; manual override persists and is testable.

## Zero Noise
- No re-derivation of the palette; fix mappings, not colors, unless a token itself fails contrast.
- Screenshots of both themes are the evidence, not CSS inspection alone.

## Output Contract
`✓ spare:darkmode — <n> fixes, both themes verified` or `✗ <element>: <failure>`
