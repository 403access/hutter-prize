import {
  formatBytes,
  formatNumber,
  formatPercent,
  formatBpc,
  bpcToBytes,
  bytesToBpc,
  formatEUR,
} from './format'

describe('formatBytes', () => {
  it('formats bytes into KB, MB and GB', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(2048)).toBe('2.0 KB')
    expect(formatBytes(1_000_000_000)).toBe('953.67 MB')
    expect(formatBytes(10 * 1024 ** 3)).toBe('10.00 GB')
  })
})

describe('formatNumber', () => {
  it('adds thousands separators', () => {
    expect(formatNumber(100_424_672)).toBe('100,424,672')
  })
})

describe('formatPercent / formatBpc', () => {
  it('formats percentages and bits-per-byte', () => {
    expect(formatPercent(7.46)).toBe('7.46%')
    expect(formatBpc(0.803397376)).toBe('0.803')
  })
})

describe('bpc <-> bytes', () => {
  it('converts both ways', () => {
    expect(bpcToBytes(0.8)).toBe(100_000_000)
    expect(bytesToBpc(100_000_000)).toBe(0.8)
    expect(bytesToBpc(100_424_672)).toBeCloseTo(0.803397376, 9)
  })
})

describe('formatEUR', () => {
  it('formats euro amounts', () => {
    expect(formatEUR(37_300)).toBe('37,300 €')
  })
})
