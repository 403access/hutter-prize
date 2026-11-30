# Topic 4 — Container & Deterministic Decoder

> **Phase:** 4 · **Module:** `hp-core` + decoder · **Milestone:** M4 — Container & decode
> **Budget:** ≤ 6.0 GB RAM · ≤ 35 h CPU · ≤ 2.5 MB binary (counts into score)

## Purpose

Package the compressed streams into a self-contained **`archive.hp`** and mirror the
encoder bit-for-bit during decompression. The decoder is the *only* artifact whose size is
added to the archive size — so it must stay small, fast and deterministic.

## Scope

- Container format with magic header, flags, original length + SHA-256, seed, TOC, six
  streams and a footer checksum.
- A synchronous deterministic state machine that replays every encoder step (same mixer,
  same predictors, same online updates) to reconstruct each channel.
- A stream stitcher that re-assembles the channels and applies the exact-patch stream.

## Subtasks

| ID | Subtask | Key interface |
|----|---------|---------------|
| 04-01 | `archive.hp` container format | header + TOC + stream framing + footer |
| 04-02 | Deterministic decoder state machine | synchronous replay of encoder steps |
| 04-03 | Stream stitcher & byte-exact reconstruction | channel re-assembly + patch application |

## Interfaces

- **Input:** `archive.hp` + decoder binary.
- **Output:** `enwik9` (byte-identical to the original).

## Acceptance criteria

- `SHA-256(decompress(archive)) == SHA-256(enwik9)`.
- Decoder peak RAM ≤ 6.0 GB; decoder binary ≤ 2.5 MB.
- Decoder CPU time ≤ 35 h on a single core.
