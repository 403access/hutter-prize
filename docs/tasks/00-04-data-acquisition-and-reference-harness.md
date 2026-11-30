# Task 00-04 — Corpus acquisition & reference harness

- **Topic:** 00-foundations · **Phase:** 0 · **Status:** planned
- **Depends on:** 00-01 · **Enables:** 01-01, 05-01, 06-02

## Objective

Provide a reproducible way to obtain `enwik8`/`enwik9` and a **reference harness** that
verifies bit-exact round-trips, so every later stage can be tested against the real corpus.

## Scope

- Fetch script for `enwik9.zip` (≈300 MB download → 1 GB `enwik9`) and `enwik8` (100 MB).
- SHA-256 reference computation + storage of the expected digest in the harness.
- `decode(encode(x)) === x` scaffolding wired to `enwik8` slices and full `enwik9`.

## Interfaces

```text
fetch.sh            # download + verify corpus
hp verify --in enwik9 --ref <sha256>
```

## Budget

- Disk: corpus is ~1 GB; not committed to the repo (git-ignored).

## Acceptance criteria

- Fresh checkout → `fetch.sh` → local `enwik9` whose SHA-256 matches the published digest.
- Harness rejects any output differing by even one byte, reporting the first bad offset.

## Risks

- Large download size in CI — cache the corpus; use `enwik8` for fast feedback.
