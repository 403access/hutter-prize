#!/usr/bin/env bash
# Deterministic malformed-input and round-trip fuzzing.
#
#   scripts/fuzz.sh                 # 200 iterations, max length 2048
#   scripts/fuzz.sh 1000 4096
#   SEED=0x1234 scripts/fuzz.sh

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ITERATIONS="${1:-200}"
MAX_LEN="${2:-2048}"
SEED="${SEED:-0x5eed1234abcd0001}"

cd "$ROOT"
cargo test -p hp-qa fuzz_smoke --locked
cargo run --release --locked -p hp-cli -- fuzz --iterations "$ITERATIONS" --max-len "$MAX_LEN" --seed "$SEED"
