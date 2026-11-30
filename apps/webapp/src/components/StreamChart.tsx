import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useTheme } from '../theme'

export interface StreamDatum {
  name: string
  value: number
}

interface StreamChartProps {
  data: StreamDatum[]
  ariaLabel: string
}

export default function StreamChart({ data, ariaLabel }: StreamChartProps) {
  const { chart } = useTheme()

  const tooltipStyle = {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 10,
    color: 'var(--text)',
  }

  return (
    <div className="chart-frame chart-frame-sm" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart layout="vertical" data={data} margin={{ top: 8, right: 24, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: chart.axis, fontSize: 11 }}
            axisLine={{ stroke: chart.grid }}
            tickLine={false}
            unit=" MB"
          />
          <YAxis
            type="category"
            dataKey="name"
            width={140}
            tick={{ fill: chart.text, fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: chart.cursor }}
            contentStyle={tooltipStyle}
            itemStyle={{ color: 'var(--text)' }}
            formatter={(v) => [`${v} MB`, 'size']}
          />
          <Bar
            dataKey="value"
            fill={chart.accent}
            radius={[0, 5, 5, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
