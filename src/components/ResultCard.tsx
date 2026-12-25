import { ERROR_LABELS, type ErrorKind } from '../engine/keyboard'
import { avgLatency, bigramStatsFrom, errorKindsFrom } from '../engine/metrics'
import type { Keystroke, SessionRecord } from '../types'
import { Stars } from './Rewards'

interface LessonOutcome {
  goalWpm: number
  accuracy: number
  passed: boolean
}

interface Props {
  record: SessionRecord
  strokes: Keystroke[]
  best: number
  lesson?: LessonOutcome
  onNext?: () => void
  onRetry?: () => void
  inLesson?: boolean
  xp?: number
  // lesson stars from this run
  stars?: number
  // the lesson's target at your goal speed, for the third star
  goalWpm?: number
}

// Accuracy is checked first: speed built on errors has to be unlearned later.
function verdict(o: LessonOutcome, wpm: number, acc: number): string {
  if (o.passed) return 'Passed. Your pace goes up a notch.'
  if (acc < o.accuracy)
    return `Accuracy ${acc.toFixed(1)}% is below ${o.accuracy}%. Slow down until every key lands, the speed follows.`
  return `Accurate, now ${Math.ceil(o.goalWpm - wpm)} wpm to go. Push a little harder; after a few close misses the target eases off.`
}

const show = (s: string) => s.replace(/ /g, '␣')

// Sequence of expected chars leading into each error, e.g. "th" when "h" was missed after "t".
function missedSequences(strokes: Keystroke[]) {
  const counts = new Map<string, { n: number; typed: string }>()
  for (const k of strokes) {
    if (k.correct) continue
    const seq = ((k.prev ?? '') + k.expected).toLowerCase()
    const e = counts.get(seq) ?? { n: 0, typed: k.typed }
    e.n++
    counts.set(seq, e)
  }
  return [...counts.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 8)
}

export function ResultCard({ record, strokes, best, lesson, onNext, onRetry, xp, stars, goalWpm, inLesson }: Props) {
  const missed = missedSequences(strokes)
  const kinds = Object.entries(errorKindsFrom(strokes)).sort((a, b) => b[1] - a[1]) as [ErrorKind, number][]
  const slowPairs = Object.entries(bigramStatsFrom(strokes))
    .filter(([, s]) => s.latencyCount >= 1)
    .sort((a, b) => (avgLatency(b[1]) ?? 0) - (avgLatency(a[1]) ?? 0))
    .slice(0, 6)
  const isBest = record.wpm >= best && record.wpm > 0

  return (
    <div className="result">
      {lesson && (
        <div className={'verdict' + (lesson.passed ? ' pass' : '')}>
          <span>{verdict(lesson, record.wpm, record.accuracy)}</span>
          <div className="verdict-actions">
            <button className="btn" onClick={onRetry}>
              Again
            </button>
            {onNext && (
              <button className="btn primary" onClick={onNext}>
                Next lesson
              </button>
            )}
          </div>
        </div>
      )}
      {(xp !== undefined || stars !== undefined) && (
        <div className="result-rewards">
          {stars !== undefined && (
            <span className="result-stars">
              <Stars n={stars} size="lg" />
              <span className="muted">
                {stars === 0
                  ? 'Pass for the first star'
                  : stars === 1
                    ? `Pass at ${Math.max(98, (lesson?.accuracy ?? 0) + 2)}% accuracy for the second star`
                    : stars === 2
                      ? `${goalWpm} wpm earns the third star`
                      : 'All three stars'}
              </span>
            </span>
          )}
          {xp !== undefined && <span className="result-xp">+{xp} XP</span>}
        </div>
      )}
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
          <span className="group-label">Missed in</span>
          {missed.map(([seq, e]) => (
            <kbd key={seq} title={`typed "${e.typed}"`}>
              {show(seq)} {e.n > 1 && <small>x{e.n}</small>}
            </kbd>
          ))}
        </div>
      )}
      {kinds.length > 0 && (
        <div className="result-keys">
          <span className="group-label">Error types</span>
          {kinds.map(([kind, n]) => (
            <span key={kind} className="chip">
              {ERROR_LABELS[kind]} <b>{n}</b>
            </span>
          ))}
        </div>
      )}
      {slowPairs.length > 0 && (
        <div className="result-keys">
          <span className="group-label">Slowest pairs</span>
          {slowPairs.map(([k, s]) => (
            <kbd key={k} title={`${Math.round(avgLatency(s) ?? 0)} ms`}>
              {k}
            </kbd>
          ))}
        </div>
      )}
      <p className="hint">
        <kbd>Enter</kbd> {onNext ? 'next lesson' : lesson ? 'try again' : 'next run'} · <kbd>Tab</kbd> new text
        {inLesson ? (
          <>
            {' '}
            · <kbd>Esc</kbd> back to the path
          </>
        ) : (
          <>
            {' '}
            · <kbd>Esc</kbd> new text
          </>
        )}
      </p>
    </div>
  )
}
