import { useMemo, useState } from 'react'
import { componentSlots, scenarioPresets } from '../data/pipeline'
import { computeScenario } from '../lib/scenario'
import { RECORD_BYTES, ONE_PERCENT_BYTES } from '../data/pipeline'
import { formatBytes, formatBpc, formatEUR, formatNumber } from '../lib/format'

export default function ScenarioView() {
  const [selection, setSelection] = useState<Record<string, string>>(
    scenarioPresets.find((p) => p.id === 'proposed')!.selection,
  )

  const result = useMemo(() => computeScenario(selection), [selection])

  const applyPreset = (id: string) => {
    const preset = scenarioPresets.find((p) => p.id === id)
    if (preset) setSelection({ ...preset.selection })
  }

  const pickOption = (slotId: string, optionId: string) =>
    setSelection((s) => ({ ...s, [slotId]: optionId }))

  const isActivePreset = (preset: (typeof scenarioPresets)[number]) =>
    Object.keys(preset.selection).every((key) => preset.selection[key] === selection[key]) &&
    Object.keys(selection).every((key) => key in preset.selection)

  const verdict = result.beatsOnePercent
    ? 'win'
    : result.beatsRecord
      ? 'win'
      : 'lose'

  const verdictText = result.beatsOnePercent
    ? `Beats the record by ≥1% — eligible for ≥ ${formatEUR(5_000)}`
    : result.beatsRecord
      ? 'Beats the record (but <1% improvement)'
      : 'Does not beat the record'

  return (
    <div className="split-layout">
      <div className="card">
        <h2>Pipeline presets</h2>
        <p className="muted" style={{ fontSize: '0.8rem' }}>
          Swap components of the technical architecture to explore different scenarios.
        </p>
        <div className="filter-row">
          {scenarioPresets.map((p) => (
            <button
              key={p.id}
              className={`chip ${isActivePreset(p) ? 'active' : ''}`}
              onClick={() => applyPreset(p.id)}
              title={p.description}
              aria-pressed={isActivePreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {componentSlots.map((slot) => {
          const selectedId = selection[slot.id]
          return (
            <div className="slot-group" key={slot.id} data-testid={`slot-${slot.id}`}>
              <label>{slot.label}</label>
              <p className="muted" style={{ fontSize: '0.76rem', margin: '0 0 8px' }}>
                {slot.description}
              </p>
              <div className="option-grid">
                {slot.options.map((opt) => (
                  <button
                    key={opt.id}
                    className={`option ${selectedId === opt.id ? 'active' : ''}`}
                    onClick={() => pickOption(slot.id, opt.id)}
                    aria-pressed={selectedId === opt.id}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {(() => {
                const opt = slot.options.find((o) => o.id === selectedId)
                return opt ? <div className="option-note">{opt.note}</div> : null
              })()}
            </div>
          )
        })}
      </div>

      <aside className="card side-panel">
        <h2>Scenario estimate</h2>
        <div className={`verdict ${verdict}`}>{verdictText}</div>

        <div className="result-bar">
          <div className="stat-card">
            <div className="label">Est. bpc</div>
            <div className="value accent">{formatBpc(result.bpc)}</div>
          </div>
          <div className="stat-card">
            <div className="label">Est. archive</div>
            <div className="value accent">{formatBytes(result.archiveBytes)}</div>
          </div>
          <div className="stat-card">
            <div className="label">Decoder</div>
            <div className="value">{formatBytes(result.decoderBytes)}</div>
          </div>
          <div className="stat-card">
            <div className="label">Total (score)</div>
            <div className="value ok">{formatBytes(result.totalBytes)}</div>
          </div>
          <div className="stat-card">
            <div className="label">Factor</div>
            <div className="value accent">{result.compressionFactor.toFixed(2)}×</div>
          </div>
          <div className="stat-card">
            <div className="label">Est. RAM</div>
            <div className="value">{result.ramGB.toFixed(1)} GB</div>
          </div>
          <div className="stat-card">
            <div className="label">Est. CPU</div>
            <div className="value">{result.cpuH.toFixed(0)} h</div>
          </div>
          <div className="stat-card">
            <div className="label">Award (if ≥1%)</div>
            <div className="value warn">{result.prizeEUR > 0 ? formatEUR(result.prizeEUR) : '—'}</div>
          </div>
        </div>

        <p className="muted" style={{ fontSize: '0.78rem' }}>
          Record: {formatNumber(RECORD_BYTES)} B · 1% target: {formatNumber(ONE_PERCENT_BYTES)} B.
          {result.withinRam && result.withinCpu
            ? ' RAM and CPU within contest limits.'
            : ' ⚠ ' +
              [result.withinRam ? '' : 'exceeds RAM', result.withinCpu ? '' : 'exceeds CPU']
                .filter(Boolean)
                .join(' and ')}
        </p>
        <p className="muted" style={{ fontSize: '0.74rem' }}>
          Scenario metrics are illustrative estimates, not measured results. They are anchored to
          the official 0.803 bpc record.
        </p>
      </aside>
    </div>
  )
}
