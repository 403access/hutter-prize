#!/usr/bin/env bash
# Fetch and verify the frozen Hutter Prize corpora.
#
#   scripts/fetch-corpus.sh            # enwik8 + enwik9 into data/corpus
#   scripts/fetch-corpus.sh 8          # enwik8 only
#   REF=<sha256> scripts/fetch-corpus.sh 9
#
# The archives are large (~36 MB and ~322 MB) and are never committed.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="${CORPUS_DIR:-$ROOT/data/corpus}"
WHICH="${1:-all}"
REF="${REF:-}"

mkdir -p "$DEST"

sha256_file() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  else
    shasum -a 256 "$1" | awk '{print $1}'
  fi
}

fetch_one() {
  local name="$1" url="$2"
  local zip="$DEST/$name.zip"
  local out="$DEST/$name"
  if [[ -f "$out" ]]; then
    echo "fetch: $out already exists"
  else
    echo "fetch: downloading $url"
    curl --fail --location --retry 3 --output "$zip" "$url"
    unzip -o "$zip" -d "$DEST"
    rm -f "$zip"
  fi
  local digest
  digest="$(sha256_file "$out")"
  echo "sha256($name) = $digest"
  if [[ -n "$REF" && "$digest" != "$REF" ]]; then
    echo "fetch: ERROR digest mismatch for $name (expected $REF)" >&2
    exit 1
  fi
}

case "$WHICH" in
  8) fetch_one enwik8 "https://mattmahoney.net/dc/enwik8.zip" ;;
  9) fetch_one enwik9 "https://mattmahoney.net/dc/enwik9.zip" ;;
  all)
    fetch_one enwik8 "https://mattmahoney.net/dc/enwik8.zip"
    fetch_one enwik9 "https://mattmahoney.net/dc/enwik9.zip"
    ;;
  *)
    echo "usage: $0 [8|9|all]" >&2
    exit 2
    ;;
esac

echo "fetch: corpora in $DEST"
