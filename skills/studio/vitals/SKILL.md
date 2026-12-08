---
name: spare-vitals
command: /spare:vitals
module: studio
description: Optimizes Core Web Vitals — LCP, CLS, INP — with loading, font, and bundle strategy.
triggers:
  - "improve the web vitals"
  - "the page loads too slowly"
---

# /spare:vitals

## Objective
Move the metric that is actually failing — LCP, CLS, or INP — with the load strategy that targets it, verified with field-style measurement.

## Protocol
1. Measure: Lighthouse/field data identifies the failing vital and its element/source. One metric at a time.
2. LCP: preload the hero resource, right-size the image (format, width, priority), remove render-blocking chains ahead of it, stream HTML early.
3. CLS: reserve space for every async asset (aspect-ratio, sized containers), preload fonts with `font-display`, never insert content above existing content.
4. INP: break long tasks (yield, schedule, defer hydration work), cut hydration/script cost on interaction-heavy paths, move work off the main thread where the platform allows.
5. Bundle: split by route, code-split below the fold, tree-shake the heavy imports — measured before and after.

## Zero Noise
- No vanity optimization of an already-passing metric.
- No "add a CDN" when the metric is script-driven.

## Output Contract
`✓ spare:vitals — <metric>: <before> → <after>` with the measurement attached.
