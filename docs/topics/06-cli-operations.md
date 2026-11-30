# Topic 6 — CLI & Operations (`hp-cli`)

> **Phase:** 6 · **Module:** `hp-cli` · **Milestone:** M6 — Ship

## Purpose

Make the system runnable end-to-end, benchmarkable with a fast feedback loop, and shippable
as a slim, deterministic decoder binary for Hutter Prize submission.

## Scope

- Unified CLI: `compress`, `decompress`, `verify`, `bench` with telemetry output
  (archive size, peak RSS, CPU time).
- Benchmarking workflow that iterates on `enwik8` (100 MB) in minutes before committing to
  a full `enwik9` (1 GB) run of tens of hours.
- Fuzzing on malformed XML/wikitext and release packaging of the slim decoder.

## Subtasks

| ID | Subtask | Key interface |
|----|---------|---------------|
| 06-01 | CLI (`compress`/`decompress`/`verify`/`bench`) | single entry point + telemetry |
| 06-02 | Benchmarking (`enwik8` → `enwik9`) | feedback loop + regression tracking |
| 06-03 | Fuzzing & release packaging | robustness + slim decoder artifact |

## Acceptance criteria

- `hp compress enwik9 -o archive.hp && hp decompress archive.hp -o out` → `out == enwik9`.
- `hp bench` reports size/RSS/time and fails fast on any budget breach.
- Decoder artifact is a single small executable that reconstructs `enwik9` unaided.
