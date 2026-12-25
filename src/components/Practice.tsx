import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { hashId, lessonText, seeded } from '../course/generate'
import { passes, targetWpm, type Lesson } from '../course/lessons'
import { generateText } from '../engine/generator'
import { sessionXp } from '../game/rewards'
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
import { LessonIntro } from './LessonIntro'
import { LiveStats } from './LiveStats'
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
  // current course pace; lesson targets are scaled from it
  pace?: number
  // Called from the result screen when a lesson was passed.
  onNext?: () => void
  onHelp?: () => void
  // where the pace stops: the third star is for typing a lesson at this speed
  goalWpm?: number
}

interface Run {
  targets: string[]
  session: SessionState
}

interface Result {
  record: SessionRecord
  strokes: Keystroke[]
  best: number
  // fixed when the run ends: the pace moves right after, which must not change the verdict
  target: number | null
  passed: boolean
  xp: number
  stars: number
}

const TIMED_CHUNK = 60

function makeRun(
  settings: Settings,
  keyStats: StatMap,
  bigramStats: StatMap,
  trigramStats: StatMap,
  lesson?: Lesson,
  variant = 0,
): Run {
  // Each lesson has fixed texts: retrying shows the same one, "new text" the next.
  if (lesson) return { targets: [], session: createSession(lessonText(lesson, seeded(hashId(lesson.id) + variant))) }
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
  pace = 30,
  onNext,
  onHelp,
  goalWpm = 60,
}: Props) {
  const variant = useRef(0)
  const [run, setRun] = useState(() => makeRun(settings, keyStats, bigramStats, trigramStats, lesson))
  const [result, setResult] = useState<Result | null>(null)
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

  const restart = (newText = true) => {
    if (newText) variant.current++
    const r = makeRun(settings, keyStats, bigramStats, trigramStats, lesson, variant.current)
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
      const ok = lesson !== undefined && passes(lesson, pace, record.wpm, record.accuracy)
      const atGoal = lesson !== undefined && ok && record.wpm >= targetWpm(lesson, goalWpm)
      const clean = lesson !== undefined && record.accuracy >= Math.max(98, lesson.accuracy + 2)
      setResult({
        record,
        strokes: next.strokes,
        best,
        target: lesson ? targetWpm(lesson, pace) : null,
        passed: ok,
        xp: sessionXp(record, ok, atGoal),
        stars: !ok ? 0 : atGoal ? 3 : clean ? 2 : 1,
      })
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

  const timeLimit = settings.duration * 1000

  // Ends a timed run exactly at the limit, without polling the clock.
  const updateRef = useRef(update)
  useLayoutEffect(() => {
    updateRef.current = update
  })
  useEffect(() => {
    if (!timed || !running || session.startTime === null) return
    const end = session.startTime + timeLimit
    const id = setTimeout(
      () => updateRef.current(finish(sessionRef.current, end)),
      Math.max(0, end - performance.now()),
    )
    return () => clearTimeout(id)
  }, [timed, running, session.startTime, timeLimit])

  const passed = result?.passed === true

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // In a lesson Esc leaves (handled by the app); in free practice it is another new-text key.
      if (e.key === 'Tab' || (e.key === 'Escape' && !lesson)) {
        e.preventDefault()
        restart()
      } else if (e.key === 'Enter' && result && !(e.target instanceof HTMLButtonElement)) {
        // Enter always moves on: next lesson once passed, otherwise another run.
        e.preventDefault()
        if (passed && onNext) onNext()
        else restart(!lesson)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const nextChar = session.target[session.typed.length] ?? null
  const lastStroke = session.strokes[session.strokes.length - 1]
  const shiftWarn = lastStroke && !lastStroke.correct && lastStroke.typed === lastStroke.expected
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
          lesson={
            lesson && result.target !== null ? { goalWpm: result.target, accuracy: lesson.accuracy, passed } : undefined
          }
          onNext={passed ? onNext : undefined}
          xp={result.xp}
          stars={lesson ? result.stars : undefined}
          goalWpm={lesson ? targetWpm(lesson, goalWpm) : undefined}
          onRetry={() => restart(false)}
          inLesson={lesson !== undefined}
        />
      ) : (
        <>
          <LiveStats
            session={session}
            timeLimitMs={timed ? timeLimit : null}
            wordsDone={wordsDone}
            wordTarget={timed ? null : wordTarget}
          />
          {lesson?.kind === 'intro' && lesson.newKeys && <LessonIntro keys={lesson.newKeys} first={lesson.n === 1} />}
          <TypingArea session={session} onChar={onChar} onBackspace={onBackspace} onShift={setHeld} disabled={false} />
          {(settings.showKeyboard || lesson?.fingers) && (
            <KeyboardGuide next={nextChar} held={held} fingers={lesson?.fingers} highlight={lesson?.newKeys} />
          )}
          <p className={'hint' + (shiftWarn ? ' warn' : '')} aria-live="polite">
            {shiftWarn ? (
              <>Right key, wrong Shift (purple). Hold Shift with the pinky of the other hand.</>
            ) : (
              <>
                {session.startTime === null ? 'Start typing to begin. ' : ''}
                {lesson ? (
                  <>
                    <kbd>Tab</kbd> new text · <kbd>Esc</kbd> back to the path
                  </>
                ) : (
                  <>
                    <kbd>Tab</kbd> / <kbd>Esc</kbd> new text
                  </>
                )}
                {onHelp && (
                  <button className="link" onClick={onHelp}>
                    What the colours mean
                  </button>
                )}
              </>
            )}
          </p>
        </>
      )}
    </div>
  )
}
