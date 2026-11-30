# Task 03-01 — Symbolic graph-prior predictor

- **Topic:** 03-neuro-symbolic-mixer · **Phase:** 3 · **Status:** planned
- **Depends on:** 01-03 · **Enables:** 03-03

## Objective

Bias symbol probabilities toward facts already present in the **SPO knowledge graph** and
the current AST context — e.g. inside a person infobox, boost the likely occupation /
birthplace values — so known facts are cheap to code.

## Scope

- Convert graph/AST context into prior logits over the next token/byte.
- Fact lookup by subject + predicate returning ranked object candidates.
- Merge with `FACT_REF` surface forms for synonym/flexion reconstruction.

## Interfaces

```text
graph_prior(ctx: &Graph, ast_ctx: &AstCtx) -> [f32; VOCAB]
```

## Budget

- Lookup `O(1)` via interning; priors kept as fixed-point where needed.

## Acceptance criteria

- Deterministic: same ctx → identical priors.
- Reduces coded cost of fact-repetitive prose (validated by ablation, 05-03).

## Risks

- Stale/incorrect graph facts hurt prediction — trust weighting handled in 03-03.
