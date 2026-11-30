export interface BarDatum {
  label: string
  value: number
  color?: string
}

interface BarChartProps {
  data: BarDatum[]
  formatValue?: (n: number) => string
  ariaLabel?: string
}

export default function BarChart({
  data,
  formatValue = (n) => String(n),
  ariaLabel = 'Bar chart',
}: BarChartProps) {
  const maxV = Math.max(...data.map((d) => d.value), 1)
  const rowH = 34

  return (
    <div className="chart" role="img" aria-label={ariaLabel}>
      {data.map((d) => {
        const wPct = Math.max(2, (d.value / maxV) * 100)
        return (
          <div key={d.label} className="bar-row" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div style={{ width: 150, flexShrink: 0, fontSize: '0.78rem', color: 'var(--muted)' }}>{d.label}</div>
            <div style={{ flex: 1, background: 'var(--panel-2)', borderRadius: 4, height: rowH - 12, position: 'relative' }}>
              <div
                style={{
                  width: `${wPct}%`,
                  height: '100%',
                  background: d.color ?? '#38bdf8',
                  borderRadius: 4,
                  minWidth: 2,
                }}
              />
            </div>
            <div style={{ width: 90, flexShrink: 0, textAlign: 'right', fontSize: '0.78rem', fontVariantNumeric: 'tabular-nums' }}>
              {formatValue(d.value)}
            </div>
          </div>
        )
      })}
    </div>
  )
}
