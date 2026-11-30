# Task 01-04 — Canonical normalization & exact patches

- **Topic:** 01-preprocessor · **Phase:** 1 · **Status:** planned
- **Depends on:** 01-02, 01-03 · **Enables:** 02-01, 04-03

## Objective

Canonicalize whitespace variants, escape sequences and redundant formatting into a
**canonical form**, while capturing every exact deviation in a **residual patch stream** so
reconstruction is byte-exact.

## Scope

- Delta-encode timestamps/IDs (integer deltas, VarInt/bitmask).
- Canonicalize whitespace, entity escapes, and repeated formatting.
- Emit `PatchOp { offset_in_page, op_kind, len, raw_bytes }` for every deviation.

## Interfaces

```text
PatchOp { offset: varint, op_kind: u8 (REPLACE|INSERT|DELETE), len: varint, raw: bytes }
```

## Budget

- Patch stream should be small (< a few % of the text channel) for normal data.

## Acceptance criteria

- `apply(canonical, patches) == original` for every page.
- No deviation is silently dropped — anything non-canonical must produce a patch.

## Risks

- Patch placement bugs are subtle — bisection (05-01) catches first-bad-byte errors.
