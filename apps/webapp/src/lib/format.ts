const MB = 1024 * 1024
const GB = 1024 * 1024 * 1024

export function formatBytes(bytes: number): string {
  if (bytes >= GB) return `${(bytes / GB).toFixed(2)} GB`
  if (bytes >= MB) return `${(bytes / MB).toFixed(2)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${bytes} B`
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US')
}

export function formatPercent(p: number, digits = 2): string {
  return `${p.toFixed(digits)}%`
}

export function formatBpc(bpc: number): string {
  return bpc.toFixed(3)
}

/** Convert bits-per-byte to total compressed bytes for a corpus. */
export function bpcToBytes(bpc: number, corpusBytes = 1_000_000_000): number {
  return Math.round((bpc * corpusBytes) / 8)
}

/** Convert total compressed bytes to bits-per-byte for a corpus. */
export function bytesToBpc(bytes: number, corpusBytes = 1_000_000_000): number {
  return (bytes * 8) / corpusBytes
}

export function formatEUR(n: number): string {
  return `${formatNumber(n)} €`
}
