import { Fragment, useState } from 'react'
import { pipelineStages } from '../data/pipeline'
import type { PipelineStage } from '../data/pipeline'
import StreamChart from './StreamChart'

const FLOW_GROUPS = ['input', 'encode', 'container', 'decode']

const STREAM_BREAKDOWN = [
  { name: 'Stream 0 · Graph', value: 12 },
  { name: 'Stream 1 · DSL', value: 6 },
  { name: 'Stream 2 · Meta', value: 8 },
  { name: 'Stream 3 · AST', value: 10 },
  { name: 'Stream 4 · Prose', value: 30 },
  { name: 'Stream 5 · Patches', value: 10 },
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
            <Fragment key={stage.id}>
              {i > 0 && (
                <div className="pipeline-arrow" aria-hidden="true">
                  →
                </div>
              )}
              <button
                type="button"
                className={`pipeline-node ${selectedId === stage.id ? 'selected' : ''}`}
                onClick={() => setSelectedId(stage.id)}
                aria-pressed={selectedId === stage.id}
                data-testid={`stage-${stage.id}`}
              >
                <span className={`badge ${GROUP_BADGE[stage.group]}`}>{stage.module}</span>
                <h3>{stage.name}</h3>
                <div className="size-flow">
                  {stage.inputSizeMB} MB <span className="arrow">→</span> {stage.outputSizeMB} MB
                </div>
              </button>
            </Fragment>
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
          <StreamChart data={STREAM_BREAKDOWN} ariaLabel="Illustrative archive.hp stream sizes" />
          <p className="muted" style={{ fontSize: '0.76rem', marginTop: 8 }}>
            Total ≈ 76 MB across six entropy-coded streams + header/TOC/footer.
          </p>
        </div>
      </div>

      {qaStage && (
        <div className="card card-qa">
          <StageDetail stage={qaStage} />
        </div>
      )}
    </div>
  )
}
