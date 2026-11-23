import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { SessionRecord } from '../types'

interface Props {
  sessions: SessionRecord[]
  metric: 'wpm' | 'accuracy'
  title: string
}

const fmtDate = (t: number) =>
  new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

export function ProgressChart({ sessions, metric, title }: Props) {
  const data = sessions.map((s, i) => ({
    n: i + 1,
    date: s.date,
    value: metric === 'wpm' ? Math.round(s.wpm) : Math.round(s.accuracy * 10) / 10,
  }))
  const unit = metric === 'wpm' ? ' wpm' : '%'

  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--grid)" vertical={false} />
          <XAxis dataKey="n" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} stroke="var(--grid)" tickLine={false} />
          <YAxis
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            stroke="var(--grid)"
            tickLine={false}
            domain={metric === 'accuracy' ? ['dataMin - 2', 100] : [0, 'auto']}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ stroke: 'var(--text-muted)', strokeDasharray: '3 3' }}
            contentStyle={{ background: 'var(--surface-2)', border: '1px solid var(--grid)', borderRadius: 6 }}
            labelStyle={{ color: 'var(--text-muted)' }}
            itemStyle={{ color: 'var(--text)' }}
            labelFormatter={(_, p) => (p?.[0] ? `Run ${p[0].payload.n} - ${fmtDate(p[0].payload.date)}` : '')}
            formatter={(v) => [`${v}${unit}`, title]}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--series-1)"
            strokeWidth={2}
            dot={
              data.length < 40 ? { r: 3, fill: 'var(--series-1)', stroke: 'var(--surface-1)', strokeWidth: 2 } : false
            }
            activeDot={{ r: 5, stroke: 'var(--surface-1)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  )
}
