# Task 06-02 — Benchmarking (`enwik8` → `enwik9`)

- **Topic:** 06-cli-operations · **Phase:** 6 · **Status:** planned
- **Depends on:** 06-01 · **Enables:** 06-03

## Objective

Provide a fast feedback loop on `enwik8` (100 MB, minutes) before committing to full
`enwik9` (1 GB, tens of hours) runs.

## Scope

- Standard benchmark targets: `enwik8` (fast) and `enwik9` (full) plus 100 MB `enwik9` slices.
- Trend tracking of size/RSS/CPU over commits; regression detection.

## Interfaces

```text
bench/run.sh <target>          # enwik8 | enwik9 | slice
bench/report.sh                # aggregate history
```

## Budget

- `enwik8` iteration ≤ minutes; `enwik9` full run ≤ 45 h (compress) / 35 h (decompress).

## Acceptance criteria

- `enwik8` result predicts `enwik9` behavior well enough to gate changes quickly.
- Full `enwik9` run fits within the contest budget.

## Risks

- Small-corpus overfitting — validate on multiple slices of `enwik9`.
