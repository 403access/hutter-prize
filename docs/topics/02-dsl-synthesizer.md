# Topic 2 — DSL Synthesizer (`hp-dsl`)

> **Phase:** 2 · **Module:** `hp-dsl` · **Milestone:** M2 — Program synthesis
> **Budget:** ≤ 1.0 GB RAM · ~3–5 h single-core CPU · ~0.2 MB decoder code

## Purpose

Pure statistical models are inefficient on *regular* structures — numbered lists, table
rows, coordinate series, repeated infobox blocks, date ranges. The DSL synthesizer detects
these patterns and encapsulates them into **compact generator programs** (bytecode).

A program is emitted **only** when `sizeof(bytecode + residual_patches) <
sizeof(direct_stream_encoding)` — otherwise the data stays in the normal stream.

## Scope

- Pattern miner that scans AST/stream data for repeatable sequences and templates.
- A tiny deterministic bytecode VM (shared with the decoder) that materializes generators.
- A cost model that decides emit-vs-direct per candidate.

## Subtasks

| ID | Subtask | Key interface |
|----|---------|---------------|
| 02-01 | Regular-pattern miner | candidate generators + parameter sets |
| 02-02 | DSL bytecode VM | `OP_CONST_STR`, `OP_INC_INT`, `OP_MAP_LIST`, `OP_EMIT_TEMPLATE`, `OP_FALLBACK_PATCH` |
| 02-03 | Cost model & emission decision | byte-cost comparator + residual packer |

## Interfaces

- **Input:** `.hpir` streams (AST, metadata).
- **Output:** `.hpdsl` — bytecode programs + residual patches.

## Acceptance criteria

- VM is deterministic and bounded (no unbounded loops, fixed opcode set).
- Emission never increases total archive size (guarded by the cost model).
- Decoder VM footprint ≤ ~0.2 MB.
