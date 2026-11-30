# enwik9 benchmarks

## Corpus

- `data/corpus/enwik9` — 1,000,000,000 bytes
- SHA-256: `159b85351e5f76e60cbe32e04c677847a9ecba3adc79addab6f4c6c7aa3744bc`
- Download: `bash scripts/fetch-corpus.sh 9`

## 10 MB prefix

All runs use the release binary, a single core, `--mode raw --bits 20`, one
repeat, and a full compress/decompress round-trip check.

| Variant | Archive bytes | bpc | Compress | Decompress |
| --- | ---: | ---: | ---: | ---: |
| Baseline (no match, no SSE) | 3,833,214 | 3.067 | 3.1 s | 4.6 s |
| Match model | 3,794,477 | 3.036 | 5.5 s | 5.4 s |
| SSE/APM only | 2,917,047 | 2.334 | 6.5 s | 6.2 s |
| Match + SSE | 2,897,719 | 2.318 | 6.3 s | 6.2 s |

Match + SSE improves the 10 MB slice by **24.4%** relative to the baseline
(3.067 → 2.318 bpc). The SSE stage is responsible for most of the gain; the
match model adds a small additional win after being given match-state-aware
mixer weights.

## Full corpus

The full 1 GB baseline and the full match + SSE run were executed separately so
they did not contend for CPU.

| Variant | Archive bytes | bpc | Compress | Decompress | Peak RSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Baseline | 322,799,775 | 2.582 | 307.3 s | 322.1 s | not measured |
| Match + SSE | 246,972,083 | 1.976 | 947.9 s | 423.3 s | 3.52 GB |

The full match + SSE run saves **75,827,692 bytes (23.5%)** relative to the
baseline and completes a byte-exact 1 GB round-trip. Including the 418,912-byte
decoder, the score would be **247,390,995 bytes** — still about **2.46×** the
100,424,672-byte record, and well above the 70–80 MB design target.

The match model makes compression slower (947.9 s vs 307.3 s) because it keeps a
byte history and performs context lookups, but it remains far inside the 50-hour
limit. Peak RSS for the combined bench process was 3,519,774,720 bytes (3.28 GiB),
which includes the input, archive, decoded output and match history.

## Caveats

- These are **development measurements**, not a contest submission. The current
  model is far from the 0.803 bpc record.
- The 10 MB slice is the first 10 MB of the dump and is not necessarily
  representative of the full corpus.
- Peak RSS for the full runs is measured with `/usr/bin/time -l` (macOS) or
  `/usr/bin/time -v` (Linux); see `scripts/telemetry.mjs` for the CI variant.
- Structured mode, graph side information and DSL programs are not part of
  these numbers; they are measured separately with the ablation matrix.
