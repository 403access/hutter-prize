# Task 05-03 — Ablation & graph pruning

- **Topic:** 05-qa-gatekeeping · **Phase:** 5 · **Status:** planned
- **Depends on:** 05-02, 01-03 · **Enables:** — (continuous)

## Objective

Determine which modules actually reduce entropy and remove knowledge-graph triples that
cost more bytes than they save.

## Scope

- Ablate each module (no graph, no DSL, no online update, no mixer) and measure the size
  delta to attribute entropy reduction per feature.
- Prune triples with too-low reuse or too-high coding overhead, falling back to the normal
  stream/patch.

## Interfaces

```text
ablation(matrix) -> { module -> size_delta }
prune(graph) -> { kept, removed }
```

## Budget

- No runtime budget; drives the Pareto decisions in 05-02.

## Acceptance criteria

- Every module has a measured, reproducible size contribution.
- Pruning never increases total archive size.

## Risks

- Ablation combinatorics — test per-module toggles independently, not the full 2^N grid.
