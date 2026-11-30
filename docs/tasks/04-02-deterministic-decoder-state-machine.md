# Task 04-02 — Deterministic decoder state machine

- **Topic:** 04-container-decoder · **Phase:** 4 · **Status:** planned
- **Depends on:** 04-01 · **Enables:** 04-03

## Objective

Reconstruct every channel by **replaying the encoder's steps exactly** — same context
mixer, same predictors, same deterministic online weight updates.

## Scope

- Materialize symbol table, knowledge graph and DSL programs first (bounded arenas).
- Read header + TOC, then decode each stream with its declared codec.
- Replay online model updates chunk-by-chunk (mirroring the encoder order).

## Interfaces

```text
Decoder::decode(archive) -> Channels
```

## Budget

- Peak RAM ≤ 6.0 GB; CPU ≤ 35 h single-core.

## Acceptance criteria

- Produces channels identical to the encoder's inputs.
- Deterministic: same archive → same channels on any platform.

## Risks

- Encoder/decoder state drift — enforce a shared, versioned state-machine library.
