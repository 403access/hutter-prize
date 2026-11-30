#!/usr/bin/env bash
# Build and package the slim release decoder binary.
#
#   scripts/package.sh
#
# Output: dist/hp-cli (+ SHA-256). The release profile strips symbols and uses
# panic=abort so the decoder stays small.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

cargo build --release --locked -p hp-cli

mkdir -p dist
cp target/release/hp-cli dist/hp-cli
chmod 755 dist/hp-cli

if stat -f%z dist/hp-cli >/dev/null 2>&1; then
  SIZE="$(stat -f%z dist/hp-cli)"
else
  SIZE="$(stat -c%s dist/hp-cli)"
fi
if command -v sha256sum >/dev/null 2>&1; then
  DIGEST="$(sha256sum dist/hp-cli | awk '{print $1}')"
else
  DIGEST="$(shasum -a 256 dist/hp-cli | awk '{print $1}')"
fi

cat > dist/MANIFEST.txt <<EOF
hp-cli $("$ROOT/dist/hp-cli" --version | awk '{print $2}')
bytes: $SIZE
sha256: $DIGEST
EOF

echo "package: dist/hp-cli ($SIZE bytes)"
echo "package: sha256 $DIGEST"
