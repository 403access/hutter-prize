# Task 02-01 — Regular-pattern miner

- **Topic:** 02-dsl-synthesizer · **Phase:** 2 · **Status:** planned
- **Depends on:** 01-02, 01-04 · **Enables:** 02-03

## Objective

Detect **regular, repeatable structures** — numbered lists, table rows, coordinate series,
date ranges, repeated infobox blocks — that a statistical model codes inefficiently.

## Scope

- Scan AST/metadata streams for arithmetic series (`start, step, count`), list mappings and
  repeated template blocks.
- Produce candidate generators with parameter sets.
- Anchor candidates to source spans so residuals can be computed.

## Interfaces

```text
Candidate { kind, params, span, direct_cost, generator_cost }
```

## Budget

- ≤1.0 GB RAM; heuristic search bounded (no exhaustive combinatorial explosion).

## Acceptance criteria

- Miner finds all synthetic patterns in a fixture corpus.
- No false-positive generator that would raise total size (guarded by 02-03).

## Risks

- Search cost — cap candidates per block and prioritize high-yield patterns.
