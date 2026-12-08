---
name: spare-motion
command: /spare:motion
module: studio
description: Crafts 60fps micro-interactions on GPU-composited properties with reduced-motion support.
triggers:
  - "add an animation"
  - "this animation feels janky"
---

# /spare:motion

## Objective
Motion that communicates state at 60fps: transform/opacity only, interrupted safely, and fully disabled under `prefers-reduced-motion`.

## Protocol
1. Animate only `transform` and `opacity`; layout properties (width, top, margin) animate as layout thrash and get converted to transforms or FLIP.
2. Duration from the change's size: micro-feedback 100–200ms, transitions 200–350ms, spatial moves with distance-proportional easing. Nothing under 80ms reads as a glitch.
3. Choose easing by meaning: enter with ease-out, exit with ease-in, move with ease-in-out; no bounce unless the brand owns it.
4. Interruptibility: a repeated trigger reverses cleanly; no animation queuing.
5. Wrap everything in a `prefers-reduced-motion: reduce` path that reaches the same end state instantly or with opacity-only fades.

## Zero Noise
- No animation without a stated communicative purpose (what state change it signals).
- No JS animation loop where CSS/transitions suffice.

## Output Contract
`✓ spare:motion — <n> animations, reduced-motion path included`
