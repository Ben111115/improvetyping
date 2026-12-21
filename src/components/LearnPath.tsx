import { GOALS, LESSONS, UNITS, goalWpm, isPassed, upNext, type CourseProgress, type Lesson } from '../course/lessons'
import { useEffect } from 'react'
import { Segmented } from './Segmented'

interface Props {
  course: CourseProgress
  onStart: (lesson: Lesson) => void
  onGoal: (wpm: number) => void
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

export function LearnPath({ course, onStart, onGoal, onWeakSpots }: Props) {
  const next = upNext(course)
  const done = LESSONS.filter((l) => isPassed(course, l.id)).length
  const goal = course.goalWpm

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
          <span className="group-label">{next ? 'Up next' : 'Path complete'}</span>
          <h2>{next ? next.title : 'Every lesson passed'}</h2>
          <p className="muted">
            {next
              ? `${next.focus} · goal ${goalWpm(next, goal)} wpm at ${next.accuracy}% accuracy`
              : 'Raise your goal speed to go through the path again at a faster pace.'}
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
          <span className="group-label">Goal speed</span>
          <Segmented
            small
            label="Goal speed"
            value={goal}
            onChange={onGoal}
            options={GOALS.map((g) => ({ value: g, label: String(g) }))}
          />
          <span className="hero-goal-note">wpm on plain words. Numbers and symbols aim lower.</span>
        </div>
      </section>

      <section className="method">
        <div>
          <b>1. Accuracy first</b>
          <span>A lesson only counts at 95–97% accuracy. Errors you practise get learned too.</span>
        </div>
        <div>
          <b>2. Then speed</b>
          <span>Once accurate, push slightly past comfortable until you reach the goal.</span>
        </div>
        <div>
          <b>3. Little and often</b>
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
                const state = isPassed(course, l.id) ? 'passed' : p ? 'started' : 'new'
                return (
                  <li key={l.id}>
                    <button className={'lesson' + (l === next ? ' current' : '')} onClick={() => onStart(l)}>
                      <span className={'status ' + state} aria-label={state} />
                      <span className="lesson-text">
                        <span className="lesson-title">{l.title}</span>
                        <span className="lesson-focus">{l.focus}</span>
                      </span>
                      <span className="lesson-score">
                        {p ? <b>{Math.round(p.bestWpm)}</b> : '–'} / {goalWpm(l, goal)} wpm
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
