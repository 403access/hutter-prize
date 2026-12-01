import { useEffect, useState } from 'react'
import RoadmapView from './components/RoadmapView'
import DataView from './components/DataView'
import PipelineView from './components/PipelineView'
import ScenarioView from './components/ScenarioView'
import BuilderView from './components/BuilderView'
import ThemeSelect from './components/ThemeSelect'
import { hutterData } from './data/hutterPrize'
import { formatNumber } from './lib/format'

type Tab = 'roadmap' | 'data' | 'pipeline' | 'scenarios'
type Route = 'explorer' | 'builder'

const TABS: { id: Tab; label: string }[] = [
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'data', label: 'Data & Records' },
  { id: 'pipeline', label: 'Pipeline' },
  { id: 'scenarios', label: 'Scenarios' },
]

function routeFromPath(pathname = window.location.pathname): Route {
  const segment = decodeURIComponent(pathname).replace(/\/+$/, '').split('/').pop()
  return segment === 'builder' ? 'builder' : 'explorer'
}

/** App root, preserving sub-path deployments such as /app/. */
function basePath(): string {
  const path = window.location.pathname
  const trimmed = path.replace(/\/+$/, '')
  if (trimmed.endsWith('/builder')) {
    return `${trimmed.slice(0, -'/builder'.length)}/`
  }
  if (path.endsWith('/')) return path
  if (path.endsWith('/index.html')) return path.slice(0, -'index.html'.length)
  return `${path}/`
}

function builderPath(): string {
  return `${basePath()}builder`
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => routeFromPath())
  const [tab, setTab] = useState<Tab>('data')
  const record = hutterData.currentRecord

  useEffect(() => {
    const handlePopState = () => setRoute(routeFromPath())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    document.title =
      route === 'builder' ? 'Hutter Prize — Builder' : 'Hutter Prize — Pipeline Explorer'
  }, [route])

  const openBuilder = () => {
    window.history.pushState({}, '', builderPath())
    setRoute('builder')
  }

  const selectTab = (nextTab: Tab) => {
    setTab(nextTab)
  }

  if (route === 'builder') {
    return (
      <div className="builder-standalone" data-testid="builder-standalone">
        <BuilderView />
      </div>
    )
  }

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
            onClick={() => selectTab(t.id)}
            aria-pressed={tab === t.id}
          >
            {t.label}
          </button>
        ))}
        <button className="tab tab-builder" onClick={openBuilder}>
          Builder
        </button>
      </nav>

      <main className="app-main">
        {tab === 'roadmap' && <RoadmapView />}
        {tab === 'data' && <DataView />}
        {tab === 'pipeline' && <PipelineView />}
        {tab === 'scenarios' && <ScenarioView />}
      </main>
    </div>
  )
}
