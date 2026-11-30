export interface LinePoint {
  label: string
  value: number
}

interface LineChartProps {
  data: LinePoint[]
  formatValue?: (n: number) => string
  height?: number
  color?: string
  referenceValue?: number
  referenceLabel?: string
  ariaLabel?: string
}

const W = 800

export default function LineChart({
  data,
  formatValue = (n) => String(n),
  height = 260,
  color = '#38bdf8',
  referenceValue,
  referenceLabel,
  ariaLabel = 'Line chart',
}: LineChartProps) {
  const pad = { top: 18, right: 24, bottom: 42, left: 64 }
  const h = height
  const values = data.map((d) => d.value)
  const minV = Math.min(...values, referenceValue ?? Infinity)
  const maxV = Math.max(...values)
  const span = maxV - minV || 1

  const x = (i: number) => pad.left + (i * (W - pad.left - pad.right)) / Math.max(1, data.length - 1)
  const y = (v: number) => pad.top + (1 - (v - minV) / span) * (h - pad.top - pad.bottom)

  const points = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ')
  const ticks = [minV, minV + span / 2, maxV]

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${h}`} role="img" aria-label={ariaLabel}>
        <g className="chart-grid">
          {ticks.map((t) => (
            <line key={t} x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} />
          ))}
        </g>

        {referenceValue !== undefined && (
          <g>
            <line
              x1={pad.left}
              x2={W - pad.right}
              y1={y(referenceValue)}
              y2={y(referenceValue)}
              stroke="#f87171"
              strokeDasharray="5 4"
            />
            <text x={W - pad.right} y={y(referenceValue) - 6} textAnchor="end" fill="#f87171">
              {referenceLabel ?? formatValue(referenceValue)}
            </text>
          </g>
        )}

        <polyline points={points} fill="none" stroke={color} strokeWidth={2.5} />

        {data.map((d, i) => (
          <g key={d.label}>
            <circle cx={x(i)} cy={y(d.value)} r={4} fill={color}>
              <title>{`${d.label}: ${formatValue(d.value)}`}</title>
            </circle>
            <text x={x(i)} y={h - pad.bottom + 16} textAnchor="middle" className="chart-axis">
              {d.label}
            </text>
          </g>
        ))}

        <g className="chart-axis">
          {ticks.map((t) => (
            <text key={t} x={pad.left - 8} y={y(t) + 3} textAnchor="end">
              {formatValue(t)}
            </text>
          ))}
        </g>
      </svg>
    </div>
  )
}
