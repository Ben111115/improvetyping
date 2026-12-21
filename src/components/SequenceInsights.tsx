import { ERROR_LABELS, TRANSITION_LABELS, type ErrorKind, type Transition } from '../engine/keyboard'
import { avgLatency, errorRate, type Counts } from '../engine/metrics'
import type { StatMap } from '../types'

interface Props {
  transitionStats: StatMap
  errorKinds: Counts
}

const TRANSITIONS: Transition[] = ['alternate', 'same-hand', 'neighbor', 'same-finger', 'repeat']
const EXAMPLES: Record<Transition, string> = {
  alternate: 'th, ak, en',
  'same-hand': 'wb, ex, ca',
  neighbor: 'as, er, io, we',
  'same-finger': 'ed, rt, un, ce',
  repeat: 'll, ee, ss',
}
const KINDS: ErrorKind[] = ['swap', 'neighbor', 'case', 'shift', 'other']

function overall(map: StatMap) {
  let a = 0
  let e = 0
  for (const s of Object.values(map)) {
    a += s.attempts
    e += s.errors
  }
  return a > 0 ? e / a : 0
}

export function SequenceInsights({ transitionStats, errorKinds }: Props) {
  const avgErr = overall(transitionStats)
  const rows = TRANSITIONS.map((t) => ({ t, s: transitionStats[t] })).filter((r) => r.s && r.s.attempts >= 5)
  const maxErr = Math.max(0.0001, ...rows.map((r) => errorRate(r.s)))
  const worst = [...rows].sort((a, b) => errorRate(b.s) - errorRate(a.s))[0]
  const ratio = worst && avgErr > 0 ? errorRate(worst.s) / avgErr : 0

  const totalErrors = KINDS.reduce((n, k) => n + (errorKinds[k] ?? 0), 0)

  if (rows.length === 0) {
    return (
      <div className="card">
        <h3>Sequences</h3>
        <p className="muted">Not enough data yet.</p>
      </div>
    )
  }

  return (
    <div className="card sequences">
      <h3>Sequences</h3>
      {worst && ratio >= 1.3 && (
        <p className="insight">
          Most of your errors happen on <b>{TRANSITION_LABELS[worst.t].toLowerCase()}</b>: {ratio.toFixed(1)}x your
          average error rate.
        </p>
      )}
      <table>
        <thead>
          <tr>
            <th>Movement into the key</th>
            <th>Errors</th>
            <th className="bar-col" aria-hidden />
            <th>Avg ms</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ t, s }) => (
            <tr key={t}>
              <td>
                {TRANSITION_LABELS[t]}
                <span className="example"> {EXAMPLES[t]}</span>
              </td>
              <td>{(errorRate(s) * 100).toFixed(1)}%</td>
              <td className="bar-col">
                <span className="bar" style={{ width: `${(errorRate(s) / maxErr) * 100}%` }} />
              </td>
              <td>{Math.round(avgLatency(s) ?? 0) || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {totalErrors > 0 && (
        <>
          <h4>What kind of errors</h4>
          <table>
            <tbody>
              {KINDS.filter((k) => (errorKinds[k] ?? 0) > 0).map((k) => {
                const share = (errorKinds[k] ?? 0) / totalErrors
                return (
                  <tr key={k}>
                    <td>{ERROR_LABELS[k]}</td>
                    <td>{(share * 100).toFixed(0)}%</td>
                    <td className="bar-col">
                      <span className="bar" style={{ width: `${share * 100}%` }} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {(errorKinds.swap ?? 0) / totalErrors >= 0.25 && (
            <p className="tip">
              Many errors are swapped letters: your fingers run ahead of the text. Try <b>Stop on error</b> and a
              slightly slower, even rhythm on the sequences below.
            </p>
          )}
        </>
      )}
    </div>
  )
}
