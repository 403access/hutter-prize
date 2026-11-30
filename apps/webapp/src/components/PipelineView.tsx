import { useState } from 'react'
import { pipelineStages } from '../data/pipeline'
import type { PipelineStage } from '../data/pipeline'
import BarChart from './BarChart'

const FLOW_GROUPS = ['input', 'encode', 'container', 'decode']

const STREAM_BREAKDOWN = [
  { label: 'Stream 0 — Symbol & Graph table', value: 12 },
  { label: 'Stream 1 — DSL bytecode', value: 6 },
  { label: 'Stream 2 — Meta & deltas', value: 8 },
  { label: 'Stream 3 — AST & markup', value: 10 },
  { label: 'Stream 4 — Prose', value: 30 },
  { label: 'Stream 5 — Exact patches', value: 10 },
]

const GROUP_BADGE: Record<string, string> = {
  input: 'in',
  encode: 'enc',
  container: 'container',
  decode: 'dec',
  qa: 'qa',
}

function StageDetail({ stage }: { stage: PipelineStage }) {
  return (
    <div>
      <h3>{stage.name}</h3>
      <span className={`badge ${GROUP_BADGE[stage.group]}`}>{stage.module}</span>
      <p className="muted" style={{ fontSize: '0.86rem' }}>
        {stage.description}
      </p>
      <div className="node-metrics">
        {stage.ramGB !== undefined && <span className="metric">RAM: {stage.ramGB} GB</span>}
        {stage.cpuH !== undefined && <span className="metric">CPU: ~{stage.cpuH} h</span>}
        {stage.binaryMB !== undefined && <span className="metric">Binary: {stage.binaryMB} MB</span>}
      </div>
      <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: '0.82rem' }}>
        {stage.details.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
    </div>
  )
}

export default function PipelineView() {
  const [selectedId, setSelectedId] = useState<string>('mix')
  const flowStages = pipelineStages.filter((s) => FLOW_GROUPS.includes(s.group))
  const qaStage = pipelineStages.find((s) => s.group === 'qa')
  const selected = pipelineStages.find((s) => s.id === selectedId)

  return (
    <div className="grid">
      <div className="card">
        <h2>Data processing pipeline (encoder → decoder)</h2>
        <p className="muted" style={{ fontSize: '0.8rem', marginBottom: 14 }}>
          Illustrative information-content sizes per stage; the final archive targets{' '}
          &lt; 70–80 MB.
        </p>
        <div className="pipeline-flow">
          {flowStages.map((stage, i) => (
            <div key={stage.id} style={{ display: 'flex', alignItems: 'stretch', gap: 8 }}>
              {i > 0 && <div className="pipeline-arrow">→</div>}
              <div
                className={`pipeline-node ${selectedId === stage.id ? 'selected' : ''}`}
                onClick={() => setSelectedId(stage.id)}
                data-testid={`stage-${stage.id}`}
              >
                <span className={`badge ${GROUP_BADGE[stage.group]}`}>{stage.module}</span>
                <h3>{stage.name}</h3>
                <div className="size-flow">
                  {stage.inputSizeMB} MB <span className="arrow">→</span> {stage.outputSizeMB} MB
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Stage inspector</h2>
          {selected ? (
            <StageDetail stage={selected} />
          ) : (
            <p className="muted">Click a stage to inspect it.</p>
          )}
        </div>

        <div className="card">
          <h2>archive.hp stream breakdown (illustrative)</h2>
          <BarChart
            data={STREAM_BREAKDOWN}
            formatValue={(n) => `${n} MB`}
            ariaLabel="Illustrative archive.hp stream sizes"
          />
          <p className="muted" style={{ fontSize: '0.76rem', marginTop: 8 }}>
            Total ≈ 76 MB across six entropy-coded streams + header/TOC/footer.
          </p>
        </div>
      </div>

      {qaStage && (
        <div className="card" style={{ borderColor: 'rgba(251,191,36,0.4)' }}>
          <StageDetail stage={qaStage} />
        </div>
      )}
    </div>
  )
}
