# Hutter Prize — Neuro-Symbolic Compression Pipeline

A modular, byte-exact, deterministic implementation of a **neuro-symbolic compression
pipeline for `enwik9`** (1,000,000,000 bytes of Wikipedia), targeting the Hutter Prize
record of **100,424,672 bytes** (Vladimir Ivanov, `fx2-cmix-T`, 2026-07-24) with a
**< 70–80 MB** design goal.

> The Hutter Prize awards **€500,000 × (1 − S/L)** for each ≥1% improvement, where
> `S = decompressor size + archive size` and `L` is the previous record. Entries must run
> on a **single CPU core**, in **≤ 50 h**, using **< 10 GB RAM** and **< 100 GB HDD**, with
> **no GPU**.

## Repository layout

```
hutter-prize/
├── data/                  # Canonical Hutter Prize dataset (records, rules, corpus facts)
├── docs/
│   ├── roadmap.md         # High-level roadmap (topics + tasks)
│   ├── topics/            # One document per topic (phase)
│   └── tasks/             # One document per subtask (24 tasks)
├── crates/                # Native deterministic pipeline (Rust workspace)
│   ├── hp-core/           # Arenas, deterministic I/O, checksums, container
│   ├── hp-pre/            # XML/MediaWiki lexer, AST, SPO graph, patches, channels
│   ├── hp-dsl/            # Pattern miner and DSL bytecode VM
│   ├── hp-model/          # Graph prior, sequence model, mixer, range/rANS coders
│   ├── hp-pipeline/       # Archive assembly + deterministic decoder
│   ├── hp-qa/             # Round-trip, bisection, budgets, ablation, fuzzing
│   └── hp-cli/            # compress / decompress / verify / bench / analyze / fuzz
├── scripts/               # Corpus fetch, repro, telemetry, bench, fuzz, packaging
├── apps/
│   ├── webapp/            # Interactive pipeline explorer (React + TypeScript + Vite)
│   ├── marketing/         # Marketing landing site (React + TypeScript + Vite)
│   └── website/           # Docusaurus documentation site
└── hutter_prize_pipeline_diagram.html   # Original static reference diagram
```

## The architecture at a glance

The design switches from *pure statistical character/token prediction* to **structural,
symbolic and causal knowledge compression** — a three-layer pipeline:

1. **`hp-pre` — Structure & knowledge decomposition.** Deterministically splits the
   MediaWiki-XML dump into separate channels (metadata, wikitext AST, SPO knowledge graph,
   exact patches) so homogeneous patterns cluster and facts are stored once.
2. **`hp-dsl` — Pattern & program synthesis.** Synthesizes compact generator bytecode for
   regular structures (lists, tables, coordinate series) *only* when the generator plus
   its residuals is smaller than a direct encoding.
3. **`hp-mix` — Neuro-symbolic prediction & coding.** Combines graph priors, AST context and
   a small CPU-friendly online sequence model through a context mixer, then writes the
   result with a range/arithmetic (`rANS`) coder into `archive.hp`.

Every stage is mirrored by a deterministic decoder, verified bit-for-bit (`SHA-256`) and
gated against the hard RAM / CPU / size budgets.

## Implementation status

**All 24 roadmap tasks are implemented**; see [`docs/implementation.md`](docs/implementation.md)
for the task-by-task map and verification commands.

> The pipeline is a working, byte-exact research implementation. It is tested on
> samples, synthetic data and fuzzing, but the full `enwik9` contest run is not
> executed in CI. The current lightweight mixer is not expected to beat the record yet.

### Current enwik9 result

Raw mode, full 1 GB round-trip:

| Variant | Archive | bpc |
| --- | ---: | ---: |
| Baseline context mixer (bits 20) | 322,799,775 B | 2.582 |
| + match model + SSE/APM (bits 20) | 246,972,083 B | 1.976 |
| + higher-order contexts + tuning (bits 24) | **200,669,514 B** | **1.605** |

The tuned version is 37.8% smaller than the baseline, but still about
2.00× the 100,424,672-byte record. See
[`docs/benchmarks/enwik9.md`](docs/benchmarks/enwik9.md) for timings and RSS.

## Quick start

Prerequisites: **Rust 1.99.1** (pinned by `rust-toolchain.toml`) and **Node 22+**
(pinned by `.nvmrc`).

```bash
# Install JS workspaces
npm install

# Native pipeline (deterministic Rust workspace)
npm run build:native      # release build of every crate
npm run test:native       # unit tests
npm run lint              # rustfmt + clippy
npm run repro             # two clean builds → identical binary
npm run telemetry         # size / RSS / CPU + sample archive report
npm run dev:cli -- help

# End-to-end CLI
./target/release/hp-cli compress --in sample.xml --out sample.hp --bits 16
./target/release/hp-cli verify   --in sample.xml --archive sample.hp
./target/release/hp-cli bench    --in sample.xml --bits 16 --repeats 3
./target/release/hp-cli analyze  --in sample.xml
./target/release/hp-cli fuzz     --iterations 200

# Real corpus (not committed; ~1.3 GB download)
npm run fetch:corpus
npm run bench:corpus -- data/corpus/enwik8 --max-bytes 1000000 --bits 18

# Fuzzing / release packaging
npm run fuzz
npm run package

# Everything (native + webapp + marketing)
npm run build

# Interactive web app (React + TypeScript)
npm run dev:webapp

# Tests (unit + component + e2e)
npm run test:webapp
npm run test:e2e:webapp

# Marketing site
npm run dev:marketing

# Docusaurus docs
cd apps/website && npm install && npm start
```

See [`docs/roadmap.md`](docs/roadmap.md) for the full plan.
