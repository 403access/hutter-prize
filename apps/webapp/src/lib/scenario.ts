import {
  componentSlots,
  REFERENCE_BPC,
  RECORD_BYTES,
  ONE_PERCENT_BYTES,
  CORPUS_BYTES,
} from '../data/pipeline'
import type { ComponentOption } from '../data/pipeline'

export interface ScenarioResult {
  bpc: number
  archiveBytes: number
  decoderBytes: number
  totalBytes: number
  ramGB: number
  cpuH: number
  beatsRecord: boolean
  beatsOnePercent: boolean
  prizeEUR: number
  withinRam: boolean
  withinCpu: boolean
  compressionFactor: number
}

const BASE_RAM_GB = 1.0
const BASE_CPU_H = 8
const BASE_DECODER_MB = 0.3
const MIN_BPC = 0.35

export function resolveOption(slotId: string, optionId: string): ComponentOption | undefined {
  const slot = componentSlots.find((s) => s.id === slotId)
  return slot?.options.find((o) => o.id === optionId)
}

export function selectedOptions(selection: Record<string, string>): ComponentOption[] {
  const out: ComponentOption[] = []
  for (const slot of componentSlots) {
    const optionId = selection[slot.id]
    const option = slot.options.find((o) => o.id === optionId)
    if (option) out.push(option)
  }
  return out
}

/**
 * Compute an illustrative scenario estimate, anchored to the official 0.803 bpc
 * record. Each component option contributes a delta-bpc relative to that reference,
 * plus RAM/CPU/decoder-size costs. These are model estimates for comparing pipeline
 * architectures, NOT measured results.
 */
export function computeScenario(selection: Record<string, string>): ScenarioResult {
  const opts = selectedOptions(selection)
  const deltaBpc = opts.reduce((sum, o) => sum + o.deltaBpc, 0)
  const bpc = Math.max(MIN_BPC, REFERENCE_BPC + deltaBpc)

  // Total score (archive + decoder) is derived from bpc, matching the contest definition.
  const totalBytes = Math.round((bpc * CORPUS_BYTES) / 8)
  const decoderBytes = Math.round(
    (BASE_DECODER_MB + opts.reduce((s, o) => s + o.sizeMB, 0)) * 1_000_000,
  )
  const archiveBytes = totalBytes - decoderBytes

  const ramGB = BASE_RAM_GB + opts.reduce((s, o) => s + o.ramGB, 0)
  const cpuH = BASE_CPU_H + opts.reduce((s, o) => s + o.cpuH, 0)

  const beatsRecord = totalBytes < RECORD_BYTES
  const beatsOnePercent = totalBytes < ONE_PERCENT_BYTES

  let prizeEUR = 0
  if (beatsOnePercent) {
    prizeEUR = Math.max(5_000, Math.round(500_000 * (1 - totalBytes / RECORD_BYTES)))
  }

  return {
    bpc,
    archiveBytes,
    decoderBytes,
    totalBytes,
    ramGB,
    cpuH,
    beatsRecord,
    beatsOnePercent,
    prizeEUR,
    withinRam: ramGB <= 10,
    withinCpu: cpuH <= 50,
    compressionFactor: CORPUS_BYTES / totalBytes,
  }
}
