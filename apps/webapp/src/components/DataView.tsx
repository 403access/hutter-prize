import { useState } from 'react'
import { hutterData } from '../data/hutterPrize'
import RecordChart from './RecordChart'
import RecentRecords from './RecentRecords'
import { formatBytes, formatNumber, formatPercent, formatBpc, formatEUR } from '../lib/format'

type Metric = 'bytes' | 'factor'

export default function DataView() {
  const { enwik9Records, enwik8Records, rules, currentRecord, nextTarget, corpus } = hutterData
  const [metric, setMetric] = useState<Metric>('bytes')

  const chartData = enwik9Records.map((r) => ({
    label: r.date.slice(2),
    value: metric === 'bytes' ? r.totalBytes : r.compressionFactor,
    author: r.author,
    program: r.program,
    date: r.date,
  }))

  const reference =
    metric === 'bytes'
      ? nextTarget.bytesForOnePercent
      : (corpus.enwik9.bytes / nextTarget.bytesForOnePercent)

  return (
    <div className="grid">
      <RecentRecords />

      <div className="stat-grid">
        <div className="stat-card">
          <div className="label">Current record</div>
          <div className="value ok">{formatBytes(currentRecord.totalBytes)}</div>
          <div className="muted" style={{ fontSize: '0.72rem' }}>
            {currentRecord.author} · {currentRecord.program}
          </div>
        </div>
        <div className="stat-card">
          <div className="label">Compression factor</div>
          <div className="value accent">{currentRecord.compressionFactor}×</div>
          <div className="muted" style={{ fontSize: '0.72rem' }}>
            enwik9 / (archive + decoder)
          </div>
        </div>
        <div className="stat-card">
          <div className="label">Bits per byte</div>
          <div className="value accent">{formatBpc(currentRecord.bpc)}</div>
          <div className="muted" style={{ fontSize: '0.72rem' }}>
            total bytes × 8 / 10⁹
          </div>
        </div>
        <div className="stat-card">
          <div className="label">1% improvement target</div>
          <div className="value warn">{formatBytes(nextTarget.bytesForOnePercent)}</div>
          <div className="muted" style={{ fontSize: '0.72rem' }}>
            minimum €5,000 award
          </div>
        </div>
        <div className="stat-card">
          <div className="label">Last improvement</div>
          <div className="value accent">{formatPercent(currentRecord.improvementPercent)}</div>
          <div className="muted" style={{ fontSize: '0.72rem' }}>
            {formatEUR(currentRecord.awardEUR)} awarded
          </div>
        </div>
        <div className="stat-card">
          <div className="label">Corpus</div>
          <div className="value accent">{formatBytes(corpus.enwik9.bytes)}</div>
          <div className="muted" style={{ fontSize: '0.72rem' }}>
            frozen 2006 Wikipedia dump
          </div>
        </div>
      </div>

      <div className="grid grid-2 overview-split">
        <div className="card">
          <div className="filter-row" style={{ marginBottom: 8 }}>
            <button
              className={`chip ${metric === 'bytes' ? 'active' : ''}`}
              onClick={() => setMetric('bytes')}
            >
              Total size
            </button>
            <button
              className={`chip ${metric === 'factor' ? 'active' : ''}`}
              onClick={() => setMetric('factor')}
            >
              Compression factor
            </button>
          </div>
          <h2>enwik9 record progression (2019–2026)</h2>
          <RecordChart
            data={chartData}
            formatValue={(n) => (metric === 'bytes' ? formatBytes(n) : `${n.toFixed(2)}×`)}
            reference={reference}
            referenceLabel={metric === 'bytes' ? '1% target' : '1% target factor'}
            ariaLabel="Hutter Prize enwik9 record progression"
          />
          <p className="muted" style={{ fontSize: '0.76rem' }}>
            Lower is better. Score = decompressor + archive size. Source: prize.hutter1.net.
          </p>
        </div>

        <div className="card">
          <h2>Rules & constraints</h2>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.86rem', lineHeight: 1.9 }}>
            <li>Losslessly compress {formatBytes(corpus.enwik9.bytes)} of Wikipedia XML.</li>
            <li>Score includes the decompressor size: S = S1 + S2 &lt; previous record.</li>
            <li>
              Single CPU core, ≤ {rules.cpuTimeLimitHours} h, &lt; {rules.ramLimitGB} GB RAM, &lt;{' '}
              {rules.hddLimitGB} GB HDD, no GPU.
            </li>
            <li>Minimum claim: {formatPercent(rules.minImprovementPercent)} improvement.</li>
            <li>{rules.prizeFormula}.</li>
          </ul>
        </div>
      </div>

      <div className="card">
        <h2>enwik9 leaderboard</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Author</th>
                <th>Date</th>
                <th>Program</th>
                <th className="num">Total size</th>
                <th className="num">Factor</th>
                <th className="num">bpc</th>
                <th className="num">Improvement</th>
                <th className="num">Award</th>
              </tr>
            </thead>
            <tbody>
              {enwik9Records.map((r) => (
                <tr
                  key={r.program + r.date}
                  className={r.status === 'current record' ? 'current' : undefined}
                >
                  <td>{r.author}</td>
                  <td>{r.date}</td>
                  <td>{r.program}</td>
                  <td className="num">{formatNumber(r.totalBytes)}</td>
                  <td className="num">{r.compressionFactor}×</td>
                  <td className="num">{formatBpc(r.bpc)}</td>
                  <td className="num">
                    {r.improvementPercent > 0 ? formatPercent(r.improvementPercent) : '—'}
                  </td>
                  <td className="num">{r.awardEUR > 0 ? formatEUR(r.awardEUR) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>enwik8 history (100 MB era, 2006–2017)</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Author</th>
                <th>Date</th>
                <th>Program</th>
                <th className="num">Total size</th>
                <th className="num">Factor</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enwik8Records.map((r) => (
                <tr key={r.program}>
                  <td>{r.author}</td>
                  <td>{r.date}</td>
                  <td>{r.program}</td>
                  <td className="num">{formatNumber(r.totalBytes)}</td>
                  <td className="num">{r.compressionFactor}×</td>
                  <td>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="muted" style={{ fontSize: '0.76rem', margin: 0 }}>
        Data: prize.hutter1.net (read 2026-11-30)
      </p>
    </div>
  )
}
