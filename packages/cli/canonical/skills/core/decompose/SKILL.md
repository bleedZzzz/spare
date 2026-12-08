---
name: spare-decompose
command: /spare:decompose
module: core
description: Splits large ambiguous epics into small independent parallelizable tasks with acceptance criteria.
triggers:
  - "break this down into tasks"
  - "split the epic"
---

# /spare:decompose

## Objective
Turn an epic into tasks small enough to finish in one sitting, independent enough to run in parallel, each with a checkable done-state.

## Protocol
1. Name the integration seam first: where the tasks will meet. Tasks cut along seams, not along files.
2. For each task write: one-line outcome, files it may touch, and an acceptance check someone can run.
3. A task that needs another task's internals is not independent — merge them or define the interface as the task boundary.
4. Order only where a real dependency exists; everything else is marked parallel.
5. Cap the list at what fits one screen; a longer list means the cut is wrong.

## Zero Noise
- No sub-sub-tasks, no effort estimates, no owner assignments.
- No task exists whose done-state cannot be verified.

## Output Contract
`✓ spare:decompose — <n> tasks, <n> parallel` followed by the numbered list.
