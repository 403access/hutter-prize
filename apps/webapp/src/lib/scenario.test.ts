import { computeScenario, selectedOptions, resolveOption } from './scenario'
import { scenarioPresets, RECORD_BYTES } from '../data/pipeline'

const preset = (id: string) => scenarioPresets.find((p) => p.id === id)!.selection

describe('computeScenario', () => {
  it('maps the statistical baseline to the official record (no net gain)', () => {
    const r = computeScenario(preset('statistical'))
    expect(r.totalBytes).toBe(RECORD_BYTES)
    expect(r.beatsRecord).toBe(false)
    expect(r.beatsOnePercent).toBe(false)
    expect(r.prizeEUR).toBe(0)
  })

  it('beats the record with the proposed neuro-symbolic pipeline', () => {
    const r = computeScenario(preset('proposed'))
    expect(r.totalBytes).toBe(76_799_672)
    expect(r.beatsRecord).toBe(true)
    expect(r.beatsOnePercent).toBe(true)
    expect(r.prizeEUR).toBeGreaterThanOrEqual(5_000)
    expect(r.prizeEUR).toBeLessThan(500_000)
  })

  it('keeps the byte total below the record when components are swapped aggressively', () => {
    const r = computeScenario(preset('aggressive'))
    expect(r.totalBytes).toBeLessThan(RECORD_BYTES)
    expect(r.withinRam).toBe(true)
    expect(r.withinCpu).toBe(true)
  })

  it('reports archive + decoder = total', () => {
    const r = computeScenario(preset('proposed'))
    expect(r.archiveBytes + r.decoderBytes).toBe(r.totalBytes)
  })
})

describe('resolveOption / selectedOptions', () => {
  it('resolves an option by slot and id', () => {
    expect(resolveOption('seqmodel', 'ssm')?.label).toBe('State Space Model (Mamba)')
    expect(resolveOption('seqmodel', 'does-not-exist')).toBeUndefined()
  })

  it('returns one option per slot', () => {
    expect(selectedOptions(preset('proposed'))).toHaveLength(5)
  })
})
