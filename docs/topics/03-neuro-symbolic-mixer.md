# Topic 3 — Neuro-Symbolic Mixer (`hp-mix`)

> **Phase:** 3 · **Module:** `hp-mix` · **Milestone:** M3 — Core coder
> **Budget:** ≤ 5.0 GB RAM · ~25–30 h single-core CPU · ~1.5–3.0 MB model

## Purpose

The heart of the system. It predicts each symbol from **three coupled signal sources** and
codes the result with an entropy coder:

1. **Symbolic graph prior** — the SPO knowledge graph and AST context bias the probability
   toward facts already known (e.g. "person X has occupation Y / birthplace Z").
2. **Compact online sequence model** — a linear-time SSM / RNN (a few MB of parameters)
   that captures long-range semantic context, updated deterministically after each chunk.
3. **Context mixer** — dynamically weights all sources (Order-N/PPM, graph priors, neural
   logits) into a single probability distribution for the **`rANS` coder**.

## Why online, not pretrained

A pretrained model's weights would count against the archive size. Instead the model
**learns online** (deterministic gradient/Hebbian updates) over the already-decoded data.
Because encoder and decoder see identical reconstructed chunks, **no weight checkpoints are
stored** — the decoder replays the same updates.

## Subtasks

| ID | Subtask | Key interface |
|----|---------|---------------|
| 03-01 | Symbolic graph-prior predictor | fact-conditioned probability priors |
| 03-02 | Online sequence model (SSM/RNN) | linear-time `O(1)`/step model + online updater |
| 03-03 | Context mixer | weighted logit/linear combination |
| 03-04 | `rANS` entropy codec | 16/32-bit range asymmetric numeral coder |

## Interfaces

- **Input:** `.hpir`/`.hpdsl` streams + live model state.
- **Output:** compressed bit streams for `archive.hp`.

## Acceptance criteria

- Deterministic: same input + same seed → byte-identical output.
- Inference `O(1)`/step; peak RAM and CPU inside budget on `enwik8`.
- Mixer + coder beat a standalone context-mixing baseline (Order-N + PPM) on `enwik8`.
