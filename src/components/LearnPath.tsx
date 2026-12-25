import { useEffect, useState } from 'react'
import {
  GOALS,
  MIN_PACE,
  PATHS,
  isPassed,
  lessonProgress,
  lessonState,
  targetWpm,
  upNext,
  type CourseProgress,
  type Lesson,
  type Path,
  type PathId,
} from '../course/lessons'
import { LAYOUTS, type LayoutId } from '../engine/keyboard'
import { lessonStars } from '../game/rewards'
import { Stars } from './Rewards'
import { Segmented } from './Segmented'

interface Props {
  path: Path
  course: CourseProgress
  layout: LayoutId
  onStart: (lesson: Lesson) => void
  onGoal: (wpm: number) => void
  onPace: (wpm: number) => void
  onPath: (id: PathId) => void
  onSkipBasics: (skip: boolean) => void
  onLayout: (id: LayoutId) => void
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

export function LearnPath({
  path,
  course,
  layout,
  onStart,
  onGoal,
  onPace,
  onPath,
  onSkipBasics,
  onLayout,
  onWeakSpots,
}: Props) {
  const next = upNext(course, path)
  const done = path.lessons.filter((l) => isPassed(course, path, l.id)).length
  const goal = course.goalWpm
  const pace = course.pace
  const speedRound = next !== undefined && isPassed(course, path, next.id)
  const climb = goal > MIN_PACE ? (pace - MIN_PACE) / (goal - MIN_PACE) : 1
  const currentSection = next && path.sections.find((s) => s.units.some((u) => u.lessons.includes(next)))?.id
  // Sections opened or closed by hand; the one holding the next lesson starts open.
  const [toggled, setToggled] = useState<Set<string>>(new Set())
  const isOpen = (id: string) => (id === currentSection) !== toggled.has(id)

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
      <div className="path-bar">
        <Segmented
          label="Learning path"
          value={path.id}
          onChange={onPath}
          options={PATHS.map((p) => ({ value: p.id, label: p.label }))}
        />
        {path.id !== 'numsym' && (
          <div className="layout-pick">
            <span className="group-label">Start</span>
            <Segmented
              small
              label="Starting point"
              value={course.skipBasics ? 'skip' : 'zero'}
              onChange={(v) => onSkipBasics(v === 'skip')}
              options={[
                { value: 'zero', label: 'From zero', title: 'Learn every key with its finger, starting at F and J' },
                {
                  value: 'skip',
                  label: 'Skip basics',
                  title: 'Skip the key lessons and start with Shift, punctuation and common words',
                },
              ]}
            />
          </div>
        )}
        <div className="layout-pick">
          <span className="group-label">Keyboard</span>
          <Segmented
            small
            label="Keyboard layout"
            value={layout}
            onChange={onLayout}
            options={Object.values(LAYOUTS).map((l) => ({
              value: l.id,
              label: l.short,
              title: `${l.name}: ${l.description}`,
            }))}
          />
        </div>
      </div>

      <section className="hero">
        <div className="hero-progress">
          <Ring value={done / path.lessons.length} />
          <span className="hero-count">
            {done}
            <small>/{path.lessons.length}</small>
          </span>
        </div>
        <div className="hero-body">
          <span className="group-label">
            {!next ? 'Path mastered' : speedRound ? `Speed round · lesson ${next.n}` : `Up next · lesson ${next.n}`}
          </span>
          <h2>{next ? next.title : `Every lesson at ${goal} wpm`}</h2>
          <p className="muted">
            {next
              ? `${next.focus} · target ${targetWpm(next, pace)} wpm at ${next.accuracy}% accuracy`
              : 'Pick a higher goal to keep climbing.'}
          </p>
          <div className="hero-actions">
            {next && (
              <button className="btn primary" onClick={() => onStart(next)}>
                {lessonProgress(course, path, next.id) ? 'Continue' : 'Start'} <kbd className="on-accent">Enter</kbd>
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
            Rises with every pass, eases off after a few close misses. New keys and symbols aim lower, sprints higher.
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
          <b>1. From zero</b>
          <span>Two new keys at a time, each shown with its finger. Eyes on the screen, fingers back home.</span>
        </div>
        <div>
          <b>2. Accuracy first</b>
          <span>A lesson counts at 90–96% accuracy. Errors you practise get learned too.</span>
        </div>
        <div>
          <b>3. Real words</b>
          <span>Frequent words and word combinations build speed. They come in small groups, again and again.</span>
        </div>
        <div>
          <b>4. Little and often</b>
          <span>10–20 minutes a day. Your pace climbs 1–2 wpm with every pass, up to your goal.</span>
        </div>
      </section>

      {path.sections.map((section) => {
        const lessons = section.units.flatMap((u) => u.lessons)
        const passed = lessons.filter((l) => isPassed(course, path, l.id)).length
        const open = isOpen(section.id)
        return (
          <section className="card path-section" key={section.id}>
            <button
              className="section-head"
              aria-expanded={open}
              onClick={() =>
                setToggled((t) => {
                  const n = new Set(t)
                  if (n.has(section.id)) n.delete(section.id)
                  else n.add(section.id)
                  return n
                })
              }
            >
              <span className="section-title">
                <h3>{section.title}</h3>
                <span className="muted">{section.summary}</span>
              </span>
              <span className="section-meta">
                <span className="section-count">
                  {passed}/{lessons.length}
                </span>
                <span className="section-bar" aria-hidden>
                  <span style={{ transform: `scaleX(${passed / lessons.length})` }} />
                </span>
              </span>
              <span className={'chevron' + (open ? ' open' : '')} aria-hidden>
                ›
              </span>
            </button>
            {open && (
              <div className="units">
                {section.units.map((unit) => (
                  <div className="unit-row" key={unit.id}>
                    <span className="unit-title">{unit.title}</span>
                    <div className="ltiles">
                      {unit.lessons.map((l) => {
                        const p = lessonProgress(course, path, l.id)
                        const state = lessonState(course, path, l.id)
                        const stars = lessonStars(course, path, l)
                        // Passed is done; goal speed only adds the third star.
                        const cls = ['ltile', state === 'mastered' ? 'passed' : state, `kind-${l.kind}`]
                        if (l === next) cls.push('current')
                        return (
                          <button
                            key={l.id}
                            className={cls.join(' ')}
                            onClick={() => onStart(l)}
                            title={`${l.n}. ${l.title}: ${l.focus}\nTarget ${targetWpm(l, pace)} wpm at ${l.accuracy}%${p ? `\nBest ${Math.round(p.bestWpm)} wpm` : ''}${stars ? `\n${stars} of 3 stars` : ''}`}
                          >
                            <span className="tile-n">{l.n}</span>
                            {stars > 0 && <Stars n={stars} />}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )
      })}

      <p className="legend-line">
        <span className="tile-dot passed" /> passed
        <span className="legend-stars">
          <Stars n={1} />
        </span>
        passed
        <span className="legend-stars">
          <Stars n={2} />
        </span>
        98%+ accuracy
        <span className="legend-stars">
          <Stars n={3} />
        </span>
        at your goal speed ({goal} wpm) <span className="tile-dot kind-test" /> unit test
      </p>
    </div>
  )
}
