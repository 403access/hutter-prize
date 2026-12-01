import { useState } from 'react'
import RoadmapView from './components/RoadmapView'
import DataView from './components/DataView'
import PipelineView from './components/PipelineView'
import ScenarioView from './components/ScenarioView'
import BuilderView from './components/BuilderView'
import ThemeSelect from './components/ThemeSelect'
import { hutterData } from './data/hutterPrize'
import { formatNumber } from './lib/format'

type Tab = 'roadmap' | 'data' | 'pipeline' | 'scenarios' | 'builder'

const TABS: { id: Tab; label: string }[] = [
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'data', label: 'Data & Records' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'scenarios', label: 'Scenarios' },
  { id: 'builder', label: 'Builder' },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('data')
  const record = hutterData.currentRecord

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand">
            <h1>Hutter Prize — Pipeline Explorer</h1>
            <p className="brand-sub">
              Neuro-symbolic lossless compression of <code>enwik9</code> (1,000,000,000 bytes)
            </p>
          </div>
          <div className="header-actions">
            <div className="record-pill" title="Current official record">
              <span className="record-label">Record</span>
              <span className="record-value">{formatNumber(record.totalBytes)} B</span>
              <span className="record-meta">
                {record.author} · {record.program} · {record.date}
              </span>
            </div>
            <ThemeSelect />
          </div>
        </div>
      </header>

      <nav className="tab-bar" aria-label="Primary">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="app-main">
        {tab === 'roadmap' && <RoadmapView />}
        {tab === 'data' && <DataView />}
        {tab === 'pipeline' && <PipelineView />}
        {tab === 'scenarios' && <ScenarioView />}
        {tab === 'builder' && <BuilderView />}
      </main>

      <footer className="app-footer">
        <span>
          Data: prize.hutter1.net (read 2026-11-30) · Scenario metrics are illustrative
          estimates, not measured results.
        </span>
      </footer>
    </div>
  )
}
