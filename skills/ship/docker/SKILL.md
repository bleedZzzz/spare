---
name: spare-docker
command: /spare:docker
module: ship
description: Crafts multi-stage, minimal, non-root images optimized for layer caching and size.
triggers:
  - "write the dockerfile"
  - "shrink this image"
---

# /spare:docker

## Objective
Production containers that are small, rootless, cache-friendly, and reproducible — the build context never leaks secrets or dev junk.

## Protocol
1. Multi-stage: deps/build stage installs everything; the runtime stage copies only artifacts plus production deps. Runtime base is the smallest image that runs the stack (distroless/alpine where compatible).
2. Non-root: a real `USER` line; no root-owned runtime. Port >1024 or explicit capability note.
3. Layer order for caching: manifests (package.json/go.mod/requirements) copied and installed first, source last — dependency changes don't nuke the cache.
4. Size hygiene: `.dockerignore` excludes node_modules, .git, build output; no package-manager caches left in the final layer; one `RUN` per logical setup with cleanup chained.
5. Reproducibility: pinned base digests where the registry allows; healthcheck or readiness signal defined; logs to stdout.

## Zero Noise
- No `latest` tags, no secrets via ARG — env-at-runtime only.
- No curl-and-pray install scripts without checksum verification.

## Output Contract
`✓ spare:docker — image <size>, non-root, <n> stages` or the comparison to the previous image.
