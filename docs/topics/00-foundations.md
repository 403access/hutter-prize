# Topic 0 — Foundations & Deterministic Core (`hp-core`)

> **Phase:** 0 · **Module:** `hp-core` · **Crates/packages:** `hp-core`
> **Milestone:** M0 — Foundations

## Purpose

Establish the byte-exact, deterministic substrate that every other stage depends on:
bounded memory arenas, deterministic bit/byte I/O, the three binary container formats
(`.hpir`, `.hpdsl`, `.hp`) and their codecs (VarInt, checksums), and a reproducible
reference harness for acquiring and verifying `enwik9`.

Everything in this topic is **encoder/decoder shared** — it must be lean, fast and free of
nondeterminism (no float drift, no hash-seed order dependence, no uncontrolled threading).

## Scope

- Deterministic build & toolchain with a fixed compiler version and reproducible artifacts.
- Arena/bump allocator with hard bounds so peak RSS stays under the contest limit.
- Streaming bit/byte I/O with LEB128 VarInts and fixed-endian integers.
- Checksum utilities (SHA-256 for verification, BLAKE3/CRC32 for framing).

## Subtasks

| ID | Subtask | Key interface |
|----|---------|---------------|
| 00-01 | Repository, toolchain & deterministic build | Monorepo + CI matrix |
| 00-02 | Arena allocator & deterministic I/O | `Arena`, `BitWriter`/`BitReader` |
| 00-03 | Binary formats & codecs | `.hpir`, `.hpdsl`, `.hp`, `VarInt`, checksums |
| 00-04 | Corpus acquisition & reference harness | `fetch_enwik9`, `sha256`, roundtrip scaffold |

## Determinism contract

- All symbol tables are **insertion-ordered** (IDs assigned by first occurrence), never by
  randomized hash-seed order.
- Neural/SSM math uses **fixed-point (Q16.16 / Q8.24)** or deterministic `f32` with an
  explicit rounding mode and **no FMA-dependence** between code paths.
- A single fixed seed is recorded in the archive header and reused by the decoder.

## Acceptance criteria

- `decode(encode(x)) === x` on synthetic and real slices, verified by SHA-256.
- Peak RSS measurable and bounded by the arena configuration.
- Reproducible build: two clean builds produce bit-identical artifacts.
