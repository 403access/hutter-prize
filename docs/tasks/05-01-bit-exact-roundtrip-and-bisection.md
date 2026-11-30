# Task 05-01 — Bit-exact roundtrip & bisection

- **Topic:** 05-qa-gatekeeping · **Phase:** 5 · **Status:** planned
- **Depends on:** 04-03 · **Enables:** 05-02

## Objective

Prove byte-exact correctness and, on failure, isolate the **first diverging byte** and the
responsible stage.

## Scope

- Roundtrip check: `SHA-256(decompressed) == SHA-256(original)` on `enwik8` and `enwik9`
  slices (4 MB / 100 MB chunks).
- Automatic binary bisection over articles/blocks to find the minimal failing input.
- Attribution: report which stage (lexer/AST/graph/coder/stitcher) produced the divergence.

## Interfaces

```text
hp verify --in enwik9 --ref <sha256> [--bisect]
```

## Budget

- Dev/CI only — never shipped in the archive.

## Acceptance criteria

- Any single-byte corruption is bisected to a block and a stage automatically.
- Clean runs report `OK` with matching digests.

## Risks

- Non-reproducible failures — capture seed and input hash on every test run.
