# Task 05-02 — Profiling & hard budget gates

- **Topic:** 05-qa-gatekeeping · **Phase:** 5 · **Status:** planned
- **Depends on:** 05-01 · **Enables:** 05-03

## Objective

Measure and **hard-gate** the three contest budgets after every change, rejecting any
regression.

## Scope

- Measure peak RSS, single-core CPU time and archive size (incl. decoder binary).
- Enforce: RSS `< 10 GiB`, CPU `< 50 h`, archive + decoder `< L` (record).
- Pareto gate: a change is accepted only if it improves the byte↔time/RAM tradeoff.

## Interfaces

```text
hp bench --in enwik8|enwik9 --out archive.hp   # reports size/RSS/time, exit code = gate
```

## Budget

- Gates are the contest limits; the CI must fail fast on breach.

## Acceptance criteria

- A commit that regresses size-per-time or size-per-RAM is auto-rejected.
- `bench` output is machine-readable for trend tracking.

## Risks

- Noisy timing in shared CI — use dedicated runners and repeat/median.
