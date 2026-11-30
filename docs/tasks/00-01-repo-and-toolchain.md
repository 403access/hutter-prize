# Task 00-01 — Repository, toolchain & deterministic build

- **Topic:** 00-foundations · **Phase:** 0 · **Status:** planned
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
