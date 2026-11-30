import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'

export interface StreamDatum {
  name: string
  value: number
}

interface StreamChartProps {
  data: StreamDatum[]
  ariaLabel: string
}

export default function StreamChart({ data, ariaLabel }: StreamChartProps) {
  return (
    <div className="chart-frame" role="img" aria-label={ariaLabel} style={{ height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart layout="vertical" data={data} margin={{ top: 8, right: 24, bottom: 8, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
          <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} unit=" MB" />
          <YAxis
            type="category"
            dataKey="name"
            width={128}
            tick={{ fill: '#cbd5e1', fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: 'rgba(56, 189, 248, 0.08)' }}
            formatter={(v) => [`${v} MB`, 'size']}
          />
          <Bar dataKey="value" fill="#38bdf8" radius={[0, 4, 4, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
