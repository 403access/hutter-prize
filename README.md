# Hutter Prize — Neuro-Symbolic Compression Pipeline

A modular, byte-exact, deterministic system design to **losslessly compress `enwik9`
(1,000,000,000 bytes of Wikipedia)** well below the current Hutter Prize record of
**100,424,672 bytes** (Vladimir Ivanov, `fx2-cmix-T`, 2026-07-24) — targeting
**< 70–80 MB** with a neuro-symbolic hybrid architecture.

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
│   ├── hp-core/           # Arenas, deterministic I/O, binary codecs
│   ├── hp-pre/            # XML/MediaWiki lexer, AST, SPO graph
│   ├── hp-dsl/            # Pattern miner and DSL bytecode VM
│   ├── hp-model/          # Graph priors, sequence model, mixer, rANS
│   └── hp-cli/            # Single entry point (compress/decompress/verify/bench)
├── scripts/               # Reproducibility + budget telemetry harnesses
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
npm run telemetry         # size / RSS / CPU report + budget gate
npm run dev:cli -- help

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
