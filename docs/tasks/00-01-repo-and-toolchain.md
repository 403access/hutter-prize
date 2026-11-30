# Task 00-01 — Repository, toolchain & deterministic build

- **Topic:** 00-foundations · **Phase:** 0 · **Status:** done
- **Depends on:** — · **Enables:** 00-02, 00-03

## Objective

Set up the monorepo and a **reproducible, deterministic toolchain** so that two clean
builds produce bit-identical artifacts and CI can enforce the Hutter Prize budgets.

## Scope

- Monorepo layout (`hp-core`, `hp-pre`, `hp-dsl`, `hp-model`, `hp-cli`, plus the React
  webapp, marketing site and Docusaurus docs).
- Pinned toolchain version (compiler, Rust/Go or C++ toolchain, Node for the web apps).
- CI matrix running unit, component and e2e tests, plus budget-gate jobs.

## Interfaces

- Root `package.json` scripts: `build`, `test`, `test:e2e`, `lint`, `dev:*`.
- CI workflow files under `.github/workflows/`.

## Budget

- No runtime budget — build-time only. CI must complete within a bounded time per job.

## Acceptance criteria

- `npm run build` and `npm run test` pass from a clean checkout.
- Two clean builds produce identical artifacts (reproducibility check).
- CI reports archive-size / RSS / CPU telemetry for every commit.

## Risks

- Toolchain drift breaks reproducibility — mitigate with pinned versions and a lockfile.

## Implementation (M0)

The native workspace lives at the repository root and is pinned end-to-end:

```text
Cargo.toml                 # workspace + deterministic release profile
Cargo.lock                 # committed for `--locked` builds
rust-toolchain.toml        # Rust 1.99.1 + rustfmt/clippy
rustfmt.toml               # edition 2024, LF, 100 columns
.nvmrc                     # Node 22
crates/
├── hp-core/               # deterministic substrate (tasks 00-02/00-03)
├── hp-pre/                # XML lexer, AST, SPO graph (topic 1)
├── hp-dsl/                # pattern miner + bytecode VM (topic 2)
├── hp-model/              # graph priors, sequence model, mixer, rANS (topic 3)
└── hp-cli/                # entry point (topic 6)
scripts/
├── repro-build.mjs        # two clean builds → byte-identical binary
└── telemetry.mjs          # size / RSS / CPU report + hard binary gate
```

### Commands

```bash
npm run build:native     # cargo build --release --locked
npm run test:native      # cargo test --workspace --all-targets --locked
npm run lint             # rustfmt --check + clippy -D warnings
npm run repro            # two clean builds must hash identically
npm run telemetry        # emit the telemetry table + JSON
npm run gate:budget      # fail if the shipped binary exceeds 2.5 MB
```

`npm run build` now builds the native workspace first, then the webapp and
marketing site. The CLI is also runnable via `npm run dev:cli -- selftest`.

### Determinism controls

- `rust-toolchain.toml` pins the compiler; `Cargo.lock` is committed and every
  CI command uses `--locked`.
- The release profile disables incremental compilation, uses `codegen-units = 1`,
  fat LTO, symbol stripping and no debug info.
- `repro-build.mjs` rebuilds from two empty target directories with
  `--remap-path-prefix=<checkout>=/build`, so checkout paths cannot leak into
  the artifact.
- The manifest order of symbols is fixed in source; future hash tables must use
  insertion order (see the topic determinism contract).

### CI matrix

`.github/workflows/ci.yml` adds:

- **Native** on Ubuntu and macOS: format check, clippy (warnings denied),
  workspace tests, release build.
- **Reproducibility & budget telemetry** on Ubuntu: `npm run repro` plus
  `npm run telemetry -- --gate`, with the telemetry JSON uploaded as an
  artifact and the table posted to the GitHub step summary.

### Telemetry contract

`scripts/telemetry.mjs` emits `hutter-prize/telemetry@1`:

| Field | Meaning |
| --- | --- |
| `artifacts.decoderBinaryBytes` | Shipped `hp-cli` size — **hard-gated at 2.5 MB** |
| `archive.bytes` | `null` until the `.hp` container lands in task 04-01 |
| `workload.peakRssBytes` / `cpuSeconds` | Deterministic `hp-cli selftest` measurements |
| `budgets.*` | Contest limits, marked `enforced: false` until task 05-02 |

The archive-size, RSS and CPU gates are wired now and become hard failures in
task 05-02 once a real corpus round-trip exists.
