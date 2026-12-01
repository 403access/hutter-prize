# enwik9 benchmarks

## Corpus

- `data/corpus/enwik9` — 1,000,000,000 bytes
- SHA-256: `159b85351e5f76e60cbe32e04c677847a9ecba3adc79addab6f4c6c7aa3744bc`
- Download: `bash scripts/fetch-corpus.sh 9`

## 10 MB prefix

All runs use the release binary, a single core, `--mode raw`, one repeat, and a
full compress/decompress round-trip check.

| Variant | bits | Archive bytes | bpc |
| --- | ---: | ---: | ---: |
| Baseline (no match, no SSE) | 20 | 3,833,214 | 3.067 |
| Match model | 20 | 3,794,477 | 3.036 |
| SSE/APM only | 20 | 2,917,047 | 2.334 |
| Match + SSE | 20 | 2,897,719 | 2.318 |
| Match + SSE | 22 | 2,843,566 | 2.275 |
| Match + SSE | 24 | 2,827,795 | 2.262 |
| + adaptation rate 2 + order-5/6 | 24 | 2,460,000* | 1.968 |
| + order-7 + sparse context | 24 | 2,437,500* | 1.950 |
| + second SSE stage | 24 | 2,430,000* | 1.944 |

*Approximate archive sizes from the bpc figure; exact sizes are in the JSON
artifacts under `target/` during the tuning run.

## 100 MB prefix

| Variant | bits | Archive bytes | bpc | Compress | Decompress |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tuned (order-7 + sparse + second SSE) | 24 | 23,050,467 | 1.844 | 232.3 s | 236.8 s |

## Full corpus

The full 1 GB runs were executed separately so they did not contend for CPU.
All used `--mode raw`, one repeat, and a full compress/decompress round-trip.

| Variant | bits | Archive bytes | bpc | Compress | Decompress | Peak RSS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | 20 | 322,799,775 | 2.582 | 307.3 s | 322.1 s | not measured |
| Match + SSE | 20 | 246,972,083 | 1.976 | 947.9 s | 423.3 s | 3.52 GB |
| Tuned (order-7 + sparse + 2nd SSE) | 24 | **200,669,514** | **1.605** | 2,427.5 s | 2,566.5 s | 2.12 GB |

The tuned run saves **122,130,261 bytes (37.8%)** relative to the baseline and
**46,302,569 bytes (18.75%)** relative to the earlier match + SSE result. It
completes a byte-exact 1 GB round-trip in 4,994 s of measured compress +
decompress time (~83 min), far inside the 50-hour limit.

Including the 418,912-byte decoder, the score would be **201,088,426 bytes** —
about **2.00×** the 100,424,672-byte record, and still above the 70–80 MB design
target. Peak RSS for the combined bench process was 2,123,661,312 bytes
(1.98 GiB), including the input, archive, decoded output and model state.

## Caveats

- These are **development measurements**, not a contest submission. The current
  model is at 1.605 bpc, still far from the 0.803 bpc record.
- The 10 MB slice is the first 10 MB of the dump and is not necessarily
  representative of the full corpus.
- Peak RSS for the full runs is measured with `/usr/bin/time -l` (macOS) or
  `/usr/bin/time -v` (Linux); see `scripts/telemetry.mjs` for the CI variant.
- Structured mode, graph side information and DSL programs are not part of
  these numbers; they are measured separately with the ablation matrix.
