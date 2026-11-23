import type { SessionRecord, StatMap } from '../types'
import { weakest } from '../engine/metrics'

interface Props {
  record: SessionRecord
  runKeyStats: StatMap
  best: number
}

function keyLabel(k: string) {
  return k === ' ' ? 'space' : k
}

export function ResultCard({ record, runKeyStats, best }: Props) {
  const missed = Object.entries(runKeyStats)
    .filter(([, s]) => s.errors > 0)
    .sort((a, b) => b[1].errors - a[1].errors)
    .slice(0, 6)
  const slow = weakest(runKeyStats, { minAttempts: 3, limit: 5 })
  const isBest = record.wpm >= best && record.wpm > 0

  return (
    <div className="result">
      <div className="result-main">
        <div className="big">
          <span className="num">{Math.round(record.wpm)}</span>
          <span className="unit">wpm{isBest && <em className="pb"> new best</em>}</span>
        </div>
        <div className="big">
          <span className="num">{record.accuracy.toFixed(1)}%</span>
          <span className="unit">accuracy</span>
        </div>
      </div>
      <div className="result-sub">
        <span>raw {Math.round(record.rawWpm)} wpm</span>
        <span>{record.errors} errors</span>
        <span>{record.chars} chars</span>
        <span>{record.durationSec.toFixed(1)}s</span>
      </div>
      {missed.length > 0 && (
        <div className="result-keys">
          <span className="group-label">Missed</span>
          {missed.map(([k, s]) => (
            <kbd key={k}>
              {keyLabel(k)} <small>x{s.errors}</small>
            </kbd>
          ))}
        </div>
      )}
      {slow.length > 0 && (
        <div className="result-keys">
          <span className="group-label">Weakest</span>
          {slow.map((w) => (
            <kbd key={w.key}>{keyLabel(w.key)}</kbd>
          ))}
        </div>
      )}
      <p className="hint">
        Press <kbd>Tab</kbd> or <kbd>Esc</kbd> for a new run
      </p>
    </div>
  )
}
