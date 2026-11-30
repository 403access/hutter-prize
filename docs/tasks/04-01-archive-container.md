# Task 04-01 — archive.hp container format

- **Topic:** 04-container-decoder · **Phase:** 4 · **Status:** planned
- **Depends on:** 00-03, 03-04 · **Enables:** 04-02

## Objective

Package all compressed channels into a single self-describing **`archive.hp`**.

## Layout

```text
Magic "HP26\0\x01" (6 B) | Flags/Version (2 B) | Original length (u64)
Original SHA-256 (32 B) | Deterministic seed (u64) | TOC (varint)
Stream 0: Symbol & Graph table
Stream 1: DSL bytecode programs
Stream 2: Page/Rev meta & deltas
Stream 3: AST & markup tokens
Stream 4: Prose token/byte stream
Stream 5: Exact patch / residual
Footer CRC32/BLAKE3 (8 B)
```

## Scope

- TOC entries: `stream_id`, `codec_type`, `uncompressed_len`, `compressed_len`, `checksum`.
- Self-contained: archive + decoder binary must reproduce `enwik9` with no external input.

## Budget

- Archive + decoder < 100,424,672 B (target < 70–80 MB).

## Acceptance criteria

- Valid archive parses and verifies its footer checksum.
- Corrupt/truncated archive is rejected cleanly (no crash).

## Risks

- Format drift — version the magic/version fields and reject unknown versions.
