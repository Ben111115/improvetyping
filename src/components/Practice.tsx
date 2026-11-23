import { useEffect, useRef, useState } from 'react'
import { generateText } from '../engine/generator'
import { accuracy, correctChars, drillTargets, wpm } from '../engine/metrics'
import {
  backspace,
  createSession,
  extendTarget,
  finish,
  isFinished,
  typeChar,
  type SessionState,
} from '../engine/session'
import type { Keystroke, SessionRecord, Settings, StatMap } from '../types'
import { ResultCard } from './ResultCard'
import { TypingArea } from './TypingArea'

interface Props {
  settings: Settings
  keyStats: StatMap
  bigramStats: StatMap
  trigramStats: StatMap
  best: number
  onComplete: (record: SessionRecord, strokes: Keystroke[]) => void
}

interface Run {
  targets: string[]
  session: SessionState
}

interface Result {
  record: SessionRecord
  strokes: Keystroke[]
  best: number
}

const TIMED_CHUNK = 60

function makeRun(settings: Settings, keyStats: StatMap, bigramStats: StatMap, trigramStats: StatMap): Run {
  const targets = settings.mode === 'weak' ? drillTargets(keyStats, bigramStats, trigramStats) : []
  const count = settings.mode === 'timed' ? TIMED_CHUNK : settings.wordCount
  return { targets, session: createSession(generateText(settings, count, Math.random, targets)) }
}

function toRecord(s: SessionState, settings: Settings): SessionRecord {
  const ms = (s.endTime ?? 0) - (s.startTime ?? 0)
  return {
    date: Date.now(),
    mode: settings.mode,
    language: settings.language,
    complexity: settings.complexity,
    caseMode: settings.caseMode,
    wpm: wpm(correctChars(s.target, s.typed), ms),
    rawWpm: wpm(s.typed.length, ms),
    accuracy: accuracy(s.strokes),
    chars: s.typed.length,
    errors: s.strokes.filter((k) => !k.correct).length,
    durationSec: ms / 1000,
  }
}

export function Practice({ settings, keyStats, bigramStats, trigramStats, best, onComplete }: Props) {
  const [run, setRun] = useState(() => makeRun(settings, keyStats, bigramStats, trigramStats))
  const [result, setResult] = useState<Result | null>(null)
  const [now, setNow] = useState(() => performance.now())
  const { session } = run
  // Mirror of the latest session so several chars from one input event chain correctly.
  const sessionRef = useRef(session)
  const opts = { stopOnError: settings.stopOnError, allowBackspace: settings.allowBackspace }
  const running = session.startTime !== null && !isFinished(session)

  const restart = () => {
    const r = makeRun(settings, keyStats, bigramStats, trigramStats)
    sessionRef.current = r.session
    setRun(r)
    setResult(null)
  }

  const update = (next: SessionState) => {
    const prev = sessionRef.current
    if (next === prev) return
    sessionRef.current = next
    setRun((r) => ({ ...r, session: next }))
    if (isFinished(next) && !isFinished(prev)) {
      const record = toRecord(next, settings)
      setResult({ record, strokes: next.strokes, best })
      onComplete(record, next.strokes)
    }
  }

  const onChar = (ch: string) => {
    if (result) return
    let next = typeChar(sessionRef.current, ch, performance.now(), opts)
    if (settings.mode === 'timed' && next.target.length - next.typed.length < 120) {
      next = extendTarget(next, generateText(settings, TIMED_CHUNK))
    }
    update(next)
  }

  const onBackspace = () => {
    if (!result) update(backspace(sessionRef.current, opts))
  }

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(performance.now()), 200)
    return () => clearInterval(id)
  }, [running])

  const elapsed = running ? Math.max(0, now - (session.startTime ?? now)) : 0
  const timeLimit = settings.duration * 1000

  useEffect(() => {
    if (settings.mode === 'timed' && running && elapsed >= timeLimit) {
      update(finish(sessionRef.current, (session.startTime ?? 0) + timeLimit))
    }
  })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.key === 'Escape') {
        e.preventDefault()
        restart()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const liveWpm = running ? wpm(correctChars(session.target, session.typed), elapsed) : 0
  const liveAcc = accuracy(session.strokes)
  const timeShown =
    settings.mode === 'timed' ? Math.max(0, Math.ceil((timeLimit - elapsed) / 1000)) : Math.floor(elapsed / 1000)
  const wordsDone = session.typed.split(' ').length - (session.typed.length === 0 ? 1 : 0)

  return (
    <div className="practice">
      {settings.mode === 'weak' && (
        <div className="drill-info">
          {run.targets.length > 0 ? (
            <>
              <span className="group-label">Drilling</span>
              {run.targets.map((t) => (
                <kbd key={t}>{t}</kbd>
              ))}
            </>
          ) : (
            <span className="muted">
              Not enough data yet. Complete a few runs in Words or Timed mode first so your tricky letter sequences can
              be found; showing all words for now.
            </span>
          )}
        </div>
      )}

      {result ? (
        <ResultCard record={result.record} strokes={result.strokes} best={result.best} />
      ) : (
        <>
          <div className="live">
            <span>
              <b>{Math.round(liveWpm)}</b> wpm
            </span>
            <span>
              <b>{liveAcc.toFixed(0)}%</b> acc
            </span>
            <span>
              <b>{timeShown}</b>s
            </span>
            {settings.mode !== 'timed' && (
              <span>
                <b>{wordsDone}</b>/{settings.wordCount}
              </span>
            )}
          </div>
          <TypingArea session={session} onChar={onChar} onBackspace={onBackspace} disabled={false} />
          <p className="hint">
            {session.startTime === null ? 'Start typing to begin. ' : ''}
            <kbd>Tab</kbd> / <kbd>Esc</kbd> new text
          </p>
        </>
      )}
    </div>
  )
}
