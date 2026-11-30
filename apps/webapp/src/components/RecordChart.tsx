import {
  ResponsiveContainer,
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Line,
  ReferenceLine,
} from 'recharts'
import { useTheme } from '../theme'

export interface RecordDatum {
  label: string
  value: number
  author: string
  program: string
  date: string
}

interface RecordChartProps {
  data: RecordDatum[]
  reference: number
  referenceLabel: string
  formatValue: (n: number) => string
  ariaLabel: string
}

function ChartTooltip({
  active,
  payload,
  formatValue,
}: {
  active?: boolean
  payload?: Array<{ payload: RecordDatum }>
  formatValue: (n: number) => string
}) {
  if (!active || !payload || payload.length === 0) return null
  const d = payload[0].payload
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-program">{d.program}</div>
      <div className="chart-tooltip-meta">
        {d.author} · {d.date}
      </div>
      <div className="chart-tooltip-value">{formatValue(d.value)}</div>
    </div>
  )
}

export default function RecordChart({
  data,
  reference,
  referenceLabel,
  formatValue,
  ariaLabel,
}: RecordChartProps) {
  const { chart } = useTheme()
  const values = data.map((d) => d.value)
  const lo = Math.min(...values, reference)
  const hi = Math.max(...values, reference)
  const pad = (hi - lo) * 0.15
  const domain: [number, number] = [lo - pad, hi + pad]

  return (
    <div className="chart-frame" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 16, right: 20, bottom: 4, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: chart.axis, fontSize: 11 }}
            axisLine={{ stroke: chart.grid }}
            tickLine={false}
          />
          <YAxis
            domain={domain}
            width={90}
            tick={{ fill: chart.axis, fontSize: 11 }}
            tickFormatter={(v: number) => formatValue(v)}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={<ChartTooltip formatValue={formatValue} />}
            cursor={{ stroke: chart.grid }}
          />
          <ReferenceLine
            y={reference}
            stroke={chart.danger}
            strokeDasharray="5 4"
            label={{
              value: referenceLabel,
              fill: chart.danger,
              position: 'insideTopRight',
              fontSize: 11,
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={chart.accent}
            strokeWidth={2.5}
            dot={{ r: 4, fill: chart.accent, strokeWidth: 0 }}
            activeDot={{ r: 6 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
