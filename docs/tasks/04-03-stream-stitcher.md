# Task 04-03 — Stream stitcher & byte-exact reconstruction

- **Topic:** 04-container-decoder · **Phase:** 4 · **Status:** planned
- **Depends on:** 04-02, 01-04 · **Enables:** 05-01

## Objective

Re-assemble the decoded channels in the original order and apply the exact-patch stream to
reproduce `enwik9` byte-for-byte.

## Scope

- Merge metadata + AST + prose channels back into canonical pages.
- Apply `PatchOp`s (REPLACE/INSERT/DELETE) to the canonical form.
- Write the final 1,000,000,000-byte output stream.

## Interfaces

```text
stitch(channels, patches) -> enwik9 bytes
```

## Budget

- Streaming output; no full-file buffer required beyond channel buffers.

## Acceptance criteria

- `SHA-256(stitch(...)) == SHA-256(enwik9)`.
- Patches apply in ascending offset order deterministically.

## Risks

- Off-by-one offsets — verified by bisection (05-01).
