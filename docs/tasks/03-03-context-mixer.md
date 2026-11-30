# Task 03-03 — Context mixer

- **Topic:** 03-neuro-symbolic-mixer · **Phase:** 3 · **Status:** planned
- **Depends on:** 03-01, 03-02 · **Enables:** 03-04

## Objective

Dynamically weight all signal sources into a single probability distribution for the
entropy coder.

## Scope

- Sources: Order-0..8 / PPM / context-tree models, graph priors (03-01), neural logits
  (03-02), and DSL generator presence.
- Logistic / linear logit mixing with per-source adaptive weights (learned online).

## Interfaces

```text
mix(sources: [Dist]) -> Dist          // combined symbol probabilities
```

## Budget

- Mixer is flat and cheap — a small constant factor over the source costs.

## Acceptance criteria

- Combined distribution is a valid probability mass function (sums to 1, no negative mass).
- Mixing strictly improves coded size vs. the best single source on `enwik8`.

## Risks

- Weight instability — clamp/regularize and keep updates deterministic.
