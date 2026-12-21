import { avgLatency, errorRate, weakest, type Counts, type WeakItem } from '../engine/metrics'
import type { SessionRecord, StatMap } from '../types'
import { KeyboardHeatmap } from './KeyboardHeatmap'
import { ProgressChart } from './ProgressChart'
import { SequenceInsights } from './SequenceInsights'

interface Props {
  sessions: SessionRecord[]
  keyStats: StatMap
  bigramStats: StatMap
  trigramStats: StatMap
  transitionStats: StatMap
  errorKinds: Counts
  shiftStats: StatMap
  onReset: () => void
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

function WeakTable({ title, column, items }: { title: string; column: string; items: WeakItem[] }) {
  return (
    <div className="weak-table">
      <h3>{title}</h3>
      {items.length === 0 ? (
        <p className="muted">Not enough data yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{column}</th>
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

function ShiftCard({ shiftStats }: { shiftStats: StatMap }) {
  const sides = (['R', 'L'] as const).map((side) => ({ side, s: shiftStats[side] })).filter((x) => x.s?.attempts >= 3)
  if (sides.length === 0) return null
  return (
    <div className="card">
      <h3>Shift technique</h3>
      <table>
        <thead>
          <tr>
            <th>Should use</th>
            <th>For</th>
            <th>Errors</th>
            <th>Avg ms</th>
          </tr>
        </thead>
        <tbody>
          {sides.map(({ side, s }) => (
            <tr key={side}>
              <td>{side === 'R' ? 'Right Shift' : 'Left Shift'}</td>
              <td className="muted">
                {side === 'R' ? 'left-hand capitals, ! @ # $ %' : 'right-hand capitals, ^ & * ( ) _ +'}
              </td>
              <td>{(errorRate(s) * 100).toFixed(1)}%</td>
              <td>{Math.round(avgLatency(s) ?? 0) || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Stats({
  sessions,
  keyStats,
  bigramStats,
  trigramStats,
  transitionStats,
  errorKinds,
  shiftStats,
  onReset,
}: Props) {
  const sequences = [
    ...weakest(trigramStats, { minAttempts: 3, limit: 5 }),
    ...weakest(bigramStats, { minAttempts: 3, limit: 7 }),
  ]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)

  const recent = sessions.slice(-10)
  const chartData = sessions.slice(-100)
  const best = sessions.reduce((m, s) => Math.max(m, s.wpm), 0)

  if (sessions.length === 0) {
    return <p className="empty">No runs yet. Finish a lesson or a practice run and your progress will show up here.</p>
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

      <SequenceInsights transitionStats={transitionStats} errorKinds={errorKinds} />

      <div className="weak-tables">
        <WeakTable title="Tricky sequences" column="Sequence" items={sequences} />
        <WeakTable title="Weakest single keys" column="Key" items={weakest(keyStats, { minAttempts: 5, limit: 8 })} />
      </div>

      <ShiftCard shiftStats={shiftStats} />

      <KeyboardHeatmap keyStats={keyStats} shiftStats={shiftStats} />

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
