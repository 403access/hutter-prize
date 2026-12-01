# Implementation Status — 24 / 24 tasks

All roadmap tasks are implemented as a deterministic Rust workspace, with unit,
component and end-to-end verification wired into CI.

> **Scope note:** the pipeline is byte-exact and tested on samples, synthetic
> data and fuzz inputs. The full 1 GB `enwik9` corpus and the 50-hour contest
> run are **not** executed in this repository or in CI. The current model is a
> lightweight context mixer; it demonstrates the architecture but is not
> expected to beat the 100,424,672-byte record yet.

## Task map

| Task | Implementation | Verification |
| --- | --- | --- |
| 00-01 Repository, toolchain & build | `Cargo.toml`, `rust-toolchain.toml`, `crates/*`, `.github/workflows/ci.yml`, `scripts/repro-build.mjs` | `cargo fmt`, `clippy`, tests, `npm run repro` |
| 00-02 Arena & deterministic I/O | `hp-core/src/arena.rs`, `bitio.rs`, `varint.rs` | `hp-core` unit tests |
| 00-03 Binary formats & codecs | `hp-core/src/checksum.rs`, `sha256.rs`, `container.rs`; `hp-dsl/src/vm.rs` | checksum/SHA/container/VM tests |
| 00-04 Corpus acquisition & harness | `scripts/fetch-corpus.sh`; `hp-qa::roundtrip`; SHA-256 | `verify` command, fetch script |
| 01-01 Streaming XML lexer | `hp-pre/src/xml.rs` | token-coverage + classification tests |
| 01-02 Wikitext AST | `hp-pre/src/wikitext.rs` | span-preserving render tests |
| 01-03 SPO graph | `hp-pre/src/spo.rs` | interning/encode/decode tests |
| 01-04 Canonical form & patches | `hp-pre/src/canonical.rs` | CRLF/whitespace restore tests |
| 02-01 Pattern miner | `hp-dsl/src/miner.rs` | series/repeat mining tests |
| 02-02 DSL bytecode VM | `hp-dsl/src/vm.rs` | encode/execute/limit tests |
| 02-03 Cost model | `hp-dsl/src/cost.rs` | savings-threshold tests |
| 03-01 Graph prior | `hp-model/src/graph.rs` | continuation-prior tests |
| 03-02 Online sequence model | `hp-model/src/sequence.rs` | recurrent determinism tests |
| 03-03 Context mixer | `hp-model/src/mixer.rs`, `model.rs` | bounded/deterministic/adaptation tests |
| 03-04 Entropy codecs | `hp-model/src/rans.rs` (static rANS), `range.rs` (adaptive) | randomized round-trip tests |
| 04-01 `archive.hp` container | `hp-core/src/container.rs` | TOC/checksum/digest tests |
| 04-02 Deterministic decoder | `hp-model/src/coder.rs`, `hp-pipeline::decompress` | round-trip + truncation tests |
| 04-03 Stream stitcher | `hp-pre/src/channels.rs`, `hp-pipeline::decompress` | XML/binary recomposition tests |
| 05-01 Bit-exact roundtrip & bisection | `hp-qa` `roundtrip`, `bisect` | mismatch/bisection tests |
| 05-02 Profiling & budget gates | `hp-qa` `budgets`, `scripts/telemetry.mjs` | budget violation tests + CI gate |
| 05-03 Ablation & pruning | `hp-qa` `run_ablation`; `SpoGraph::prune` | ablation matrix tests |
| 06-01 CLI | `crates/hp-cli` (`compress`/`decompress`/`verify`/`analyze`) | command/help/self-test tests |
| 06-02 Benchmarking | `hp-cli bench`, `scripts/bench.sh` | bench round-trip check |
| 06-03 Fuzzing & release | `hp-qa::fuzz`, `scripts/fuzz.sh`, `scripts/package.sh` | deterministic fuzz smoke test |

## Verifying everything

```bash
npm install
npm run lint                 # rustfmt + clippy -D warnings
npm run test                 # native + webapp unit/component tests
npm run test:e2e:webapp      # Playwright
npm run repro                # two clean builds → identical binary
npm run telemetry -- --gate  # size/RSS/CPU + sample archive telemetry
bash scripts/fuzz.sh         # deterministic malformed-input/roundtrip fuzz
```

End-to-end CLI:

```bash
npm run build:native
./target/release/hp-cli compress --in sample.xml --out sample.hp --bits 16
./target/release/hp-cli verify --in sample.xml --archive sample.hp
./target/release/hp-cli bench --in sample.xml --bits 16 --repeats 3
```

## Real corpus

```bash
bash scripts/fetch-corpus.sh 9         # downloads enwik9 into data/corpus
bash scripts/bench.sh data/corpus/enwik9 --max-bytes 10000000 --bits 24 --repeats 1
bash scripts/bench.sh data/corpus/enwik9 --bits 24 --repeats 1
```

The fetch script prints the SHA-256 of each corpus; set `REF=<digest>` to make a
mismatch fatal. Current enwik9 measurements are in
[`docs/benchmarks/enwik9.md`](benchmarks/enwik9.md).

## Recent improvements

- **Match model** — verified 6-byte context lookups with a coarse match-length
  state; the mixer learns separate weights per match state.
- **SSE/APM** — interpolated secondary probability estimation keyed by the bit
  prefix and previous byte, with a second stage keyed by match state and the
  previous byte.
- **Higher-order contexts** — order-5/6/7 plus a sparse skip-byte context.
- **Faster adaptation** — context-table learning rate changed from shift 5 to
  shift 2.

On the full enwik9 corpus the tuned bits-24 raw model improves from **2.582 bpc**
(322,799,775 bytes) to **1.605 bpc** (200,669,514 bytes), a 37.8% reduction with
a byte-exact 1 GB round-trip. Peak RSS was 2.12 GB; compress and decompress took
2,427.5 s and 2,566.5 s. See
[`docs/benchmarks/enwik9.md`](benchmarks/enwik9.md).

## Known limitations

- The full `enwik9` run is executed manually outside CI because it is slow; the
  CI telemetry runs a small structured sample plus the decoder-binary gate.
- The current model is at 1.605 bpc, about 2.00× the 100,424,672-byte record.
  These are development measurements, not a contest submission.
- The adaptive coder is a range coder; the rANS implementation is a static stack
  codec used for block experiments. Both are deterministic and tested.
- The graph prior is used only when the extracted graph is small enough to be
  plausible side information; large dumps fall back to the raw model.
- The repository is a complete, testable implementation of the proposed
  architecture, not yet a record-breaking compressor.
