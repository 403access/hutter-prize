# Hutter Prize — Neuro-Symbolic Compression Pipeline: Roadmap

> **Goal:** losslessly compress `enwik9` (1,000,000,000 bytes) to **well below the
> 100,424,672-byte record** (target **< 70–80 MB**), under the hard contest limits:
> **≤ 50 h single-core CPU**, **< 10 GB RAM**, **< 100 GB HDD**, **no GPU**, with the
> decompressor size counted into the score.

This roadmap decomposes the work into **7 topics (phases)** and **24 subtasks (tasks)**.
Each topic has a dedicated document under `docs/topics/`; each subtask has its own document
under `docs/tasks/`. The interactive web app renders this roadmap live.

---

## Topic 0 — Foundations & Deterministic Core (`hp-core`)

Establishes the byte-exact, deterministic substrate every other stage relies on.

| ID | Subtask | Deliverable |
|----|---------|-------------|
| 00-01 | Repository, toolchain & deterministic build | Monorepo, CI, reproducible toolchain |
| 00-02 | Arena allocator & deterministic I/O | Bounded arenas, bit/byte streams, no float drift |
| 00-03 | Binary formats & codecs | `.hpir` / `.hpdsl` / `.hp`, VarInt, checksums |
| 00-04 | Corpus acquisition & reference harness | `enwik9` fetch + SHA-256 roundtrip scaffolding |

## Topic 1 — Pre-Processor (`hp-pre`)

Breaks the XML/MediaWiki stream into homogeneous, low-entropy channels.

| ID | Subtask | Deliverable |
|----|---------|-------------|
| 01-01 | Streaming XML/MediaWiki lexer | Zero-copy tokenizer splitting `<title>`/`<id>`/`<text>`/… |
| 01-02 | Wikitext AST builder | Typed AST for templates, links, headings, tables |
| 01-03 | SPO knowledge-graph extractor | (Subject, Predicate, Object) triples + string interning |
| 01-04 | Canonical normalization & exact patches | Canonical form + residual patch stream |

## Topic 2 — DSL Synthesizer (`hp-dsl`)

Encapsulates regular structures into compact generator programs.

| ID | Subtask | Deliverable |
|----|---------|-------------|
| 02-01 | Regular-pattern miner | Detects lists, tables, series, repeated template blocks |
| 02-02 | DSL bytecode VM | `OP_CONST_STR`, `OP_INC_INT`, `OP_EMIT_TEMPLATE`, … |
| 02-03 | Cost model & emission decision | Emit only if bytecode + residuals < direct encoding |

## Topic 3 — Neuro-Symbolic Mixer (`hp-mix`)

The core encoder: graph priors + compact online sequence model + context mixing + `rANS`.

| ID | Subtask | Deliverable |
|----|---------|-------------|
| 03-01 | Symbolic graph-prior predictor | Fact-conditioned probability priors |
| 03-02 | Online sequence model (SSM/RNN) | Linear-time model with deterministic online updates |
| 03-03 | Context mixer | Logit/linear mixing of all signal sources |
| 03-04 | `rANS` entropy codec | 16/32-bit range asymmetric numeral coder |

## Topic 4 — Container & Deterministic Decoder

Packages the archive and mirrors the encoder bit-for-bit.

| ID | Subtask | Deliverable |
|----|---------|-------------|
| 04-01 | `archive.hp` container format | Magic header, TOC, 6 streams, footer checksum |
| 04-02 | Deterministic decoder state machine | Synchronous replay of every encoder step |
| 04-03 | Stream stitcher & byte-exact reconstruction | Re-assemble channels + patches → `enwik9` |

## Topic 5 — QA, Verification & Budget Gatekeeping (`hp-qa`)

Proves correctness and enforces the contest limits.

| ID | Subtask | Deliverable |
|----|---------|-------------|
| 05-01 | Bit-exact roundtrip & bisection | SHA-256 equality + minimal failing-block isolation |
| 05-02 | Profiling & hard budget gates | Peak RSS / CPU / size enforcement in CI |
| 05-03 | Ablation & graph pruning | Per-module contribution + dead-triple removal |

## Topic 6 — CLI & Operations (`hp-cli`)

Makes the system runnable, benchmarkable and shippable.

| ID | Subtask | Deliverable |
|----|---------|-------------|
| 06-01 | CLI (`compress`/`decompress`/`verify`/`bench`) | Single entry point with telemetry |
| 06-02 | Benchmarking (`enwik8` → `enwik9`) | Fast feedback loop, then full run |
| 06-03 | Fuzzing & release packaging | Malformed-input robustness + slim decoder binary |

---

## Suggested execution order & milestones

```
 M0  Foundation          00-01 → 00-04            (byte-exact substrate + data harness)
 M1  Structural parse    01-01 → 01-04            (streams + AST + graph + patches)
 M2  Program synthesis   02-01 → 02-03            (DSL generators)
 M3  Core coder          03-01 → 03-04            (mixer + rANS)
 M4  Container & decode  04-01 → 04-03            (archive + deterministic decoder)
 M5  QA gates            05-01 → 05-03            (verification + budgets)
 M6  Ship                06-01 → 06-03            (CLI + benchmarking + release)
```

## Global budgets (must hold at every stage)

| Constraint | Budget | Notes |
|------------|--------|-------|
| Peak RAM (compress) | ≤ 8.5 GB (1.5 GB headroom) | arena-bounded, streaming 4 MB chunks |
| Peak RAM (decompress) | ≤ 6.0 GB | decoder must be lighter than encoder |
| Single-core CPU (compress) | ≤ 45 h (5 h headroom) | no GPU, no racing threads |
| Single-core CPU (decompress) | ≤ 35 h | replay cost ≤ encoder cost |
| Decoder binary | ≤ 2.5 MB | **counts into the score** |
| Archive + decoder | **< 100,424,672 B** | target **< 70–80 MB** |

## Definitions of done (global)

1. `SHA-256(decompress(compress(enwik9))) == SHA-256(enwik9)` — byte-exact.
2. Deterministic: fixed seed, insertion-ordered symbol tables, fixed-point arithmetic.
3. Every budget hard-gated in CI; a regressing change is auto-rejected.
4. Archive + decoder binary below the standing record by ≥1%.
