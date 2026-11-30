import { useMemo, useState } from 'react'
import { hutterData } from '../data/hutterPrize'
import type { Enwik9Record } from '../types'
import { formatBytes, formatNumber, formatPercent, formatBpc, formatEUR } from '../lib/format'

const keyOf = (r: Enwik9Record) => `${r.program}:${r.date}`

/**
 * Showcase of the three most recent solutions that broke the enwik9 record.
 * Selecting one of the cards reveals its full details.
 */
export default function RecentRecords() {
  const recent = useMemo<Enwik9Record[]>(
    () =>
      [...hutterData.enwik9Records]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 3),
    [],
  )

  const [selectedKey, setSelectedKey] = useState<string>(keyOf(recent[0]))
  const selected = recent.find((r) => keyOf(r) === selectedKey) ?? recent[0]

  const statusClass = (status: string) =>
    status === 'current record' ? 'enc' : 'container'

  return (
    <section className="card">
      <h2>Recent record-breaking solutions</h2>
      <p className="muted" style={{ fontSize: '0.8rem' }}>
        The three most recent solutions to improve the enwik9 record. Select one to inspect its
        details.
      </p>

      <div className="grid grid-3 recent-grid" role="group" aria-label="Recent record-breaking solutions">
        {recent.map((r, i) => {
          const key = keyOf(r)
          const active = key === selectedKey
          return (
            <button
              key={key}
              className={`recent-card ${active ? 'active' : ''}`}
              onClick={() => setSelectedKey(key)}
              aria-pressed={active}
              data-testid={`recent-${i + 1}`}
            >
              <div className="recent-rank">#{i + 1}</div>
              <div className="recent-program">{r.program}</div>
              <div className="recent-author">{r.author}</div>
              <div className="recent-size">{formatBytes(r.totalBytes)}</div>
              <div className="recent-date">{r.date}</div>
            </button>
          )
        })}
      </div>

      <div className="recent-detail" aria-live="polite">
        <div className="recent-detail-head">
          <h3>{selected.program}</h3>
          <span className={`badge ${statusClass(selected.status)}`}>{selected.status}</span>
        </div>
        <div className="recent-detail-meta">
          {selected.author} · {selected.date}
        </div>

        <div className="stat-grid">
          <div className="stat-card">
            <div className="label">Total size (score)</div>
            <div className="value ok">{formatBytes(selected.totalBytes)}</div>
            <div className="muted" style={{ fontSize: '0.72rem' }}>
              {formatNumber(selected.totalBytes)} bytes
            </div>
          </div>
          <div className="stat-card">
            <div className="label">Compression factor</div>
            <div className="value accent">{selected.compressionFactor}×</div>
            <div className="muted" style={{ fontSize: '0.72rem' }}>
              enwik9 / (archive + decoder)
            </div>
          </div>
          <div className="stat-card">
            <div className="label">Bits per byte</div>
            <div className="value accent">{formatBpc(selected.bpc)}</div>
            <div className="muted" style={{ fontSize: '0.72rem' }}>
              total bytes × 8 / 10⁹
            </div>
          </div>
          <div className="stat-card">
            <div className="label">Improvement</div>
            <div className="value accent">
              {selected.improvementPercent > 0 ? formatPercent(selected.improvementPercent) : '—'}
            </div>
            <div className="muted" style={{ fontSize: '0.72rem' }}>
              vs. previous record
            </div>
          </div>
          <div className="stat-card">
            <div className="label">Award</div>
            <div className="value warn">
              {selected.awardEUR > 0 ? formatEUR(selected.awardEUR) : '—'}
            </div>
            <div className="muted" style={{ fontSize: '0.72rem' }}>
              Hutter Prize payout
            </div>
          </div>
          <div className="stat-card">
            <div className="label">Runtime resources</div>
            <div className="value" style={{ fontSize: '1rem' }}>
              {selected.ram} · {selected.time}
            </div>
            <div className="muted" style={{ fontSize: '0.72rem' }}>
              RAM · CPU time (single core)
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
