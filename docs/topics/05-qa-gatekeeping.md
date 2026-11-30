# Topic 5 — QA, Verification & Budget Gatekeeping (`hp-qa`)

> **Phase:** 5 · **Module:** `hp-qa` · **Milestone:** M5 — QA gates
> **Note:** dev/CI only — never shipped in the archive.

## Purpose

Complex pipelines fail at boundaries and edge cases. This topic proves **bit-exact
correctness**, isolates the first failing byte, and enforces every Hutter Prize budget as a
**hard gate** in CI.

## Scope

- Bit-exact roundtrip verification with SHA-256 on `enwik8` and `enwik9` slices.
- Automatic binary bisection to isolate the minimal failing article/block.
- Profiling of peak RSS, single-core CPU time and archive size after every change.
- Ablation to attribute entropy reduction to each module, and graph pruning to remove
  triples that cost more bytes than they save.

## Subtasks

| ID | Subtask | Key interface |
|----|---------|---------------|
| 05-01 | Bit-exact roundtrip & bisection | SHA-256 + bisect runner |
| 05-02 | Profiling & hard budget gates | RSS/CPU/size gatekeeping |
| 05-03 | Ablation & graph pruning | module contribution + triple pruning |

## Hard gates (CI)

| Gate | Limit |
|------|-------|
| Peak RSS | `< 10,737,418,240` bytes (< 10 GiB) |
| Single-core CPU | `< 180,000` s (< 50 h) |
| Archive + decoder | `< L` (previous record) |

## Acceptance criteria

- A commit that regresses the byte-to-time or byte-to-RAM tradeoff is auto-rejected.
- Any SHA-256 mismatch is bisected to a single block and a single responsible stage.
