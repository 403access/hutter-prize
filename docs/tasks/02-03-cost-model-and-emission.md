# Task 02-03 — Cost model & emission decision

- **Topic:** 02-dsl-synthesizer · **Phase:** 2 · **Status:** planned
- **Depends on:** 02-01, 02-02 · **Enables:** 04-01

## Objective

Decide, per candidate, whether to emit a generator. A program is emitted **only when**

```
sizeof(bytecode + residual_patches) < sizeof(direct_stream_encoding)
```

otherwise the data stays in the normal stream.

## Scope

- Byte-cost estimator for bytecode, residuals and the direct alternative.
- Residual packer that stores the difference between generator output and source.
- Global pass that selects a non-overlapping, size-minimizing set of candidates.

## Interfaces

```text
decide(candidates) -> Vec<AcceptedProgram>   // { program, residuals }
```

## Budget

- Emission never increases total archive size (hard guarantee).

## Acceptance criteria

- `apply_dsl(dsl, base) == base_without_dsl` in isolation tests.
- Every accepted program strictly reduces encoded size; rejected ones fall through.

## Risks

- Cost estimation error → always use exact residual sizes, never estimates, in the final pass.
