---
name: spare-responsive
command: /spare:responsive
module: studio
description: Audits layouts across mobile to ultrawide, eliminating overflow, clipping, and dead zones.
triggers:
  - "check responsive behavior"
  - "this breaks on mobile"
---

# /spare:responsive

## Objective
The layout works at every width people actually use: 320px phones through 2560px ultrawides, with no overflow, clipping, or orphaned whitespace.

## Protocol
1. Test the real breakpoints, including the forgotten ones: 320px (small phones), 768px (tablet), the content max-width, and ultrawide where centered layouts go sparse.
2. Hunt the classics: horizontal scroll from a fixed-width element, text overlapping absolutely-positioned siblings, touch targets under 44px, tables that cannot scroll, images without aspect-ratio that reflow jarringly.
3. Fix with the fluid tool set: intrinsic sizing, `min()/max()/clamp()`, container queries or flex/grid wrap — the least specific mechanism that works.
4. Verify by measuring the rendered layout at each breakpoint, not by resizing a single screenshot.

## Zero Noise
- No new breakpoint invented when an existing one serves.
- No "desktop-only" regressions from mobile fixes; both directions verified.

## Output Contract
`✓ spare:responsive — verified <n> widths` or `✗ <width>: <issue>`
