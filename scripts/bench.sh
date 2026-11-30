#!/usr/bin/env bash
# Benchmark a corpus slice with the release CLI.
#
#   scripts/bench.sh data/corpus/enwik8 --max-bytes 1000000 --bits 18 --repeats 3
#   scripts/bench.sh data/corpus/enwik9 --bits 20

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INPUT="${1:-}"
if [[ -z "$INPUT" ]]; then
  echo "usage: $0 <input> [bench options...]" >&2
  exit 2
fi
shift

cd "$ROOT"
cargo build --release --locked -p hp-cli
exec ./target/release/hp-cli bench --in "$INPUT" "$@"
