import { weakest, type WeakItem } from '../engine/metrics'
import type { SessionRecord, StatMap } from '../types'
import { KeyboardHeatmap } from './KeyboardHeatmap'
import { ProgressChart } from './ProgressChart'

interface Props {
  sessions: SessionRecord[]
  keyStats: StatMap
  bigramStats: StatMap
  onReset: () => void
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

function WeakTable({ title, items }: { title: string; items: WeakItem[] }) {
  return (
    <div className="weak-table">
      <h3>{title}</h3>
      {items.length === 0 ? (
        <p className="muted">Not enough data yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Key</th>
              <th>Errors</th>
              <th>Avg ms</th>
            </tr>
          </thead>
          <tbody>
            {items.map((w) => (
              <tr key={w.key}>
                <td>
                  <kbd>{w.key === ' ' ? 'space' : w.key}</kbd>
                </td>
                <td>{(w.errorRate * 100).toFixed(1)}%</td>
                <td>{w.avgLatency ? Math.round(w.avgLatency) : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export function Stats({ sessions, keyStats, bigramStats, onReset }: Props) {
  const recent = sessions.slice(-10)
  const chartData = sessions.slice(-100)
  const best = sessions.reduce((m, s) => Math.max(m, s.wpm), 0)

  if (sessions.length === 0) {
    return <p className="empty">No runs yet. Finish a run in Practice and your progress will show up here.</p>
  }

  return (
    <div className="stats">
      <div className="tiles">
        <div className="tile">
          <span className="tile-num">{Math.round(avg(recent.map((s) => s.wpm)))}</span>
          <span className="tile-label">avg wpm (last 10)</span>
        </div>
        <div className="tile">
          <span className="tile-num">{avg(recent.map((s) => s.accuracy)).toFixed(1)}%</span>
          <span className="tile-label">avg accuracy (last 10)</span>
        </div>
        <div className="tile">
          <span className="tile-num">{Math.round(best)}</span>
          <span className="tile-label">best wpm</span>
        </div>
        <div className="tile">
          <span className="tile-num">{sessions.length}</span>
          <span className="tile-label">runs</span>
        </div>
      </div>

      <div className="charts">
        <ProgressChart sessions={chartData} metric="wpm" title="WPM" />
        <ProgressChart sessions={chartData} metric="accuracy" title="Accuracy" />
      </div>

      <KeyboardHeatmap keyStats={keyStats} />

      <div className="weak-tables">
        <WeakTable title="Weakest keys" items={weakest(keyStats, { minAttempts: 5, limit: 8 })} />
        <WeakTable title="Weakest letter pairs" items={weakest(bigramStats, { minAttempts: 3, limit: 8 })} />
      </div>

      <button
        className="danger"
        onClick={() => {
          if (confirm('Delete all runs and key statistics?')) onReset()
        }}
      >
        Reset all data
      </button>
    </div>
  )
}
