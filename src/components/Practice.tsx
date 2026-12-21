import { useEffect, useRef, useState } from 'react'
import { lessonText } from '../course/generate'
import { goalWpm, passes, type Lesson } from '../course/lessons'
import { generateText } from '../engine/generator'
import type { ShiftState } from '../engine/keyboard'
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
import { KeyboardGuide } from './KeyboardGuide'
import { ResultCard } from './ResultCard'
import { TypingArea } from './TypingArea'

interface Props {
  settings: Settings
  keyStats: StatMap
  bigramStats: StatMap
  trigramStats: StatMap
  best: number
  onComplete: (record: SessionRecord, strokes: Keystroke[]) => void
  lesson?: Lesson
  goal?: number
  // Called from the result screen when a lesson was passed.
  onNext?: () => void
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

function makeRun(
  settings: Settings,
  keyStats: StatMap,
  bigramStats: StatMap,
  trigramStats: StatMap,
  lesson?: Lesson,
): Run {
  if (lesson) return { targets: [], session: createSession(lessonText(lesson, settings.language)) }
  const targets = settings.mode === 'weak' ? drillTargets(keyStats, bigramStats, trigramStats) : []
  const count = settings.mode === 'timed' ? TIMED_CHUNK : settings.wordCount
  return { targets, session: createSession(generateText(settings, count, Math.random, targets)) }
}

function toRecord(s: SessionState, settings: Settings, lesson?: Lesson): SessionRecord {
  const ms = (s.endTime ?? 0) - (s.startTime ?? 0)
  return {
    date: Date.now(),
    mode: lesson ? 'lesson' : settings.mode,
    lessonId: lesson?.id,
    language: settings.language,
    complexity: settings.complexity,
    caseMode: settings.caseMode,
    wpm: wpm(correctChars(s.target, s.typed, s.shiftMiss), ms),
    rawWpm: wpm(s.typed.length, ms),
    accuracy: accuracy(s.strokes),
    chars: s.typed.length,
    errors: s.strokes.filter((k) => !k.correct).length,
    durationSec: ms / 1000,
  }
}

export function Practice({
  settings,
  keyStats,
  bigramStats,
  trigramStats,
  best,
  onComplete,
  lesson,
  goal = 40,
  onNext,
}: Props) {
  const [run, setRun] = useState(() => makeRun(settings, keyStats, bigramStats, trigramStats, lesson))
  const [result, setResult] = useState<Result | null>(null)
  const [now, setNow] = useState(() => performance.now())
  const [held, setHeld] = useState<ShiftState>('none')
  const { session } = run
  // Mirror of the latest session so several chars from one input event chain correctly.
  const sessionRef = useRef(session)
  const opts = {
    stopOnError: settings.stopOnError,
    allowBackspace: settings.allowBackspace,
    oppositeShift: settings.oppositeShift || lesson?.forceShift === true,
  }
  const timed = !lesson && settings.mode === 'timed'
  const wordTarget = lesson ? session.target.split(' ').length : settings.wordCount
  const running = session.startTime !== null && !isFinished(session)

  const restart = () => {
    const r = makeRun(settings, keyStats, bigramStats, trigramStats, lesson)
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
      const record = toRecord(next, settings, lesson)
      setResult({ record, strokes: next.strokes, best })
      onComplete(record, next.strokes)
    }
  }

  const onChar = (ch: string, shift: ShiftState) => {
    if (result) return
    let next = typeChar(sessionRef.current, ch, performance.now(), opts, shift)
    if (timed && next.target.length - next.typed.length < 120) {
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
    if (timed && running && elapsed >= timeLimit) {
      update(finish(sessionRef.current, (session.startTime ?? 0) + timeLimit))
    }
  })

  const target = lesson ? goalWpm(lesson, goal) : null
  const passed =
    result !== null && lesson !== undefined && passes(lesson, goal, result.record.wpm, result.record.accuracy)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab' || e.key === 'Escape') {
        e.preventDefault()
        restart()
      } else if (e.key === 'Enter' && result && passed && onNext) {
        e.preventDefault()
        onNext()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const liveWpm = running ? wpm(correctChars(session.target, session.typed, session.shiftMiss), elapsed) : 0
  const liveAcc = accuracy(session.strokes)
  const nextChar = session.target[session.typed.length] ?? null
  const lastStroke = session.strokes[session.strokes.length - 1]
  const shiftWarn = lastStroke && !lastStroke.correct && lastStroke.typed === lastStroke.expected
  const timeShown = timed ? Math.max(0, Math.ceil((timeLimit - elapsed) / 1000)) : Math.floor(elapsed / 1000)
  const wordsDone = session.typed.split(' ').length - (session.typed.length === 0 ? 1 : 0)

  return (
    <div className="practice">
      {!lesson && settings.mode === 'weak' && (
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
        <ResultCard
          record={result.record}
          strokes={result.strokes}
          best={result.best}
          lesson={lesson && target !== null ? { goalWpm: target, accuracy: lesson.accuracy, passed } : undefined}
          onNext={passed ? onNext : undefined}
          onRetry={restart}
        />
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
            {!timed && (
              <span>
                <b>{wordsDone}</b>/{wordTarget}
              </span>
            )}
          </div>
          <TypingArea session={session} onChar={onChar} onBackspace={onBackspace} onShift={setHeld} disabled={false} />
          {settings.showKeyboard && <KeyboardGuide next={nextChar} held={held} />}
          <p className={'hint' + (shiftWarn ? ' warn' : '')} aria-live="polite">
            {shiftWarn ? (
              <>Right key, wrong Shift. Hold Shift with the pinky of the other hand.</>
            ) : (
              <>
                {session.startTime === null ? 'Start typing to begin. ' : ''}
                <kbd>Tab</kbd> / <kbd>Esc</kbd> new text
              </>
            )}
          </p>
        </>
      )}
    </div>
  )
}
