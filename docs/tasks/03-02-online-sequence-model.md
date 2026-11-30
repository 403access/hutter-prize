# Task 03-02 — Online sequence model (SSM/RNN)

- **Topic:** 03-neuro-symbolic-mixer · **Phase:** 3 · **Status:** planned
- **Depends on:** 00-02 · **Enables:** 03-03

## Objective

Provide a **compact, linear-time sequence model** for the free prose a symbolic layer
cannot cover. Because a pretrained model's weights would count against the archive, the
model **learns online** over already-decoded data — so no weight checkpoints are stored.

## Scope

- Small model (≈1–2 M parameters; `int8`/`bf16`/Q16.16 → a few MB) with `O(1)` work/step —
  a State Space Model (Mamba-style), RWKV, or a byte-level RNN/byte-latent transformer.
- Deterministic online update (small LR schedule, fixed-point, no FMA drift) after each
  chunk; the decoder replays the exact same updates.

## Interfaces

```text
Model::predict(ctx) -> [logit; VOCAB]
Model::update(observed)       // deterministic, no checkpoint persisted
```

## Budget

- ≤ ~1.5–3.0 MB parameters; CPU vectorized; inference `O(1)`/step.

## Acceptance criteria

- Encoder and decoder produce identical predictions given identical observed history.
- Deterministic across platforms (no float drift; fixed rounding mode).

## Risks

- Silent numeric divergence between code paths — lock the rounding mode and test cross-build.
