import {
  GOALS,
  LESSONS,
  MIN_PACE,
  UNITS,
  isPassed,
  lessonState,
  targetWpm,
  upNext,
  type CourseProgress,
  type Lesson,
} from '../course/lessons'
import { useEffect } from 'react'
import { Segmented } from './Segmented'

interface Props {
  course: CourseProgress
  onStart: (lesson: Lesson) => void
  onGoal: (wpm: number) => void
  onPace: (wpm: number) => void
  onWeakSpots: () => void
}

function Ring({ value }: { value: number }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <svg className="ring" viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r={r} className="ring-track" />
      <circle
        cx="32"
        cy="32"
        r={r}
        className="ring-fill"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value)}
        transform="rotate(-90 32 32)"
      />
    </svg>
  )
}

export function LearnPath({ course, onStart, onGoal, onPace, onWeakSpots }: Props) {
  const next = upNext(course)
  const done = LESSONS.filter((l) => isPassed(course, l.id)).length
  const goal = course.goalWpm
  const pace = course.pace
  const speedRound = next !== undefined && isPassed(course, next.id)
  // Share of the climb from the slowest pace to the goal.
  const climb = goal > MIN_PACE ? (pace - MIN_PACE) / (goal - MIN_PACE) : 1

  // Enter starts the next lesson, so the whole path can be run from the keyboard.
  useEffect(() => {
    if (!next) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.target instanceof HTMLButtonElement) return
      e.preventDefault()
      onStart(next)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, onStart])

  return (
    <div className="learn">
      <section className="hero">
        <div className="hero-progress">
          <Ring value={done / LESSONS.length} />
          <span className="hero-count">
            {done}
            <small>/{LESSONS.length}</small>
          </span>
        </div>
        <div className="hero-body">
          <span className="group-label">{!next ? 'Path mastered' : speedRound ? 'Speed round' : 'Up next'}</span>
          <h2>{next ? next.title : `Every lesson at ${goal} wpm`}</h2>
          <p className="muted">
            {next
              ? `${next.focus} · target ${targetWpm(next, pace)} wpm at ${next.accuracy}% accuracy`
              : 'Pick a higher goal to keep climbing.'}
          </p>
          <div className="hero-actions">
            {next && (
              <button className="btn primary" onClick={() => onStart(next)}>
                {course.lessons[next.id] ? 'Continue' : 'Start'} <kbd className="on-accent">Enter</kbd>
              </button>
            )}
            <button className="btn" onClick={onWeakSpots}>
              Drill weak spots
            </button>
          </div>
        </div>
        <div className="hero-goal">
          <span className="group-label">Pace</span>
          <div className="pace">
            <button className="pace-step" onClick={() => onPace(pace - 5)} aria-label="Lower pace by 5">
              −
            </button>
            <span className="pace-value">
              {pace}
              <small> wpm</small>
            </span>
            <button className="pace-step" onClick={() => onPace(pace + 5)} aria-label="Raise pace by 5">
              +
            </button>
          </div>
          <div className="pace-bar" aria-hidden>
            <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, climb))})` }} />
          </div>
          <span className="hero-goal-note">
            Rises with every pass, eases off after a few close misses. Targets scale from it: symbols aim lower, sprints
            higher.
          </span>
          <span className="group-label goal-label">Goal</span>
          <Segmented
            small
            label="Goal speed"
            value={goal}
            onChange={onGoal}
            options={GOALS.map((g) => ({ value: g, label: String(g) }))}
          />
        </div>
      </section>

      <section className="method">
        <div>
          <b>1. Accuracy first</b>
          <span>A lesson only counts at 95–97% accuracy. Errors you practise get learned too.</span>
        </div>
        <div>
          <b>2. Then speed</b>
          <span>Your pace starts near your real speed and climbs 1-2 wpm with every pass, up to your goal.</span>
        </div>
        <div>
          <b>3. Real words</b>
          <span>Speed comes from typing whole words as one motion. Drills use real words wherever possible.</span>
        </div>
        <div>
          <b>4. Little and often</b>
          <span>10–20 minutes a day: one warm-up, the next lesson, then your weak spots.</span>
        </div>
      </section>

      {UNITS.map((unit) => {
        const passed = unit.lessons.filter((l) => isPassed(course, l.id)).length
        return (
          <section className="unit card" key={unit.id}>
            <header className="unit-head">
              <div>
                <h3>{unit.title}</h3>
                <p className="muted">{unit.summary}</p>
              </div>
              <span className="unit-count">
                {passed}/{unit.lessons.length}
              </span>
            </header>
            <ol className="lessons">
              {unit.lessons.map((l) => {
                const p = course.lessons[l.id]
                const ls = lessonState(course, l.id)
                const state = ls === 'new' && p ? 'started' : ls
                return (
                  <li key={l.id}>
                    <button className={'lesson' + (l === next ? ' current' : '')} onClick={() => onStart(l)}>
                      <span className={'status ' + state} aria-label={state} />
                      <span className="lesson-text">
                        <span className="lesson-title">{l.title}</span>
                        <span className="lesson-focus">{l.focus}</span>
                      </span>
                      <span className="lesson-score">
                        {p ? <b>{Math.round(p.bestWpm)}</b> : '–'} / {targetWpm(l, pace)} wpm
                      </span>
                      <span className="chevron" aria-hidden>
                        ›
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
