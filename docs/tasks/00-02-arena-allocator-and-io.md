# Task 00-02 — Arena allocator & deterministic I/O

- **Topic:** 00-foundations · **Phase:** 0 · **Status:** planned
- **Depends on:** 00-01 · **Enables:** 01-01, 03-04

## Objective

Provide **bounded memory arenas** and **deterministic bit/byte I/O** so that peak RSS never
exceeds the contest limit and every stage writes identical bytes for identical input.

## Scope

- Bump/arena allocator with a hard byte cap and reset-per-chunk semantics (no `free` drift).
- `BitWriter`/`BitReader` with LEB128 VarInts, fixed little-endian `u8/u16/u32/u64`.
- Explicit byte-order and bit-order (LSB-first) documented and tested.

## Interfaces

```text
Arena::new(cap) -> Arena
Arena::alloc(n) -> *mut u8        // bump, O(1), aborts if cap exceeded
BitWriter::put(varint | u32 | bytes)
BitReader::get(varint | u32 | bytes)
```

## Budget

- Arena cap configurable per stage; default derived from the ≤10 GB global limit.
- I/O adds zero dynamic allocation on the hot path.

## Acceptance criteria

- Deterministic: same input → byte-identical stream output.
- Arena cap is hard: exceeding it aborts cleanly (no OOM, no silent growth).
- Roundtrip `BitWriter → BitReader` recovers every encoded type.

## Risks

- Endianness/bit-order bugs surface only on real data — cover with property tests.
