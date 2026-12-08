---
name: spare-a11y
command: /spare:a11y
module: studio
description: Enforces WCAG 2.1 AA — keyboard, focus, ARIA semantics, screen-reader usability.
triggers:
  - "make this accessible"
  - "check a11y on this component"
---

# /spare:a11y

## Objective
The interface works for keyboard, screen reader, and low-vision users at AA: semantic markup first, ARIA only where semantics end.

## Protocol
1. Structure: correct landmark/heading hierarchy, real `<button>`/`<a>`/`<label>` elements — a div with a click handler is a defect.
2. Keyboard: every action reachable by Tab in logical order; visible focus never removed; custom widgets implement the APG keyboard pattern (arrows, Esc, Home/End).
3. Announce: names and roles correct for interactive elements; state changes (`aria-live`, expanded/selected) announced once, not repeatedly.
4. Contrast: text ≥ 4.5:1 (3:1 large), non-text indicators ≥ 3:1; never color alone for state.
5. Verify with the actual tools available (axe, screen reader walk) on the rendered page, not in imagination.

## Zero Noise
- No `role="button"` patches where a `<button>` fits.
- No a11y changes that break the visual design without naming the trade-off.

## Output Contract
`✓ spare:a11y — <n> violations fixed, verified` or `✗ <violation>: <element>`
