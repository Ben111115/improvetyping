import { useEffect, useState } from 'react'
import { LearnPath } from './components/LearnPath'
import { Practice } from './components/Practice'
import { Segmented } from './components/Segmented'
import { SettingsPanel } from './components/SettingsPanel'
import { Stats } from './components/Stats'
import { clampPace, lessonById, nextLesson, recordRun, targetWpm, upNext } from './course/lessons'
import {
  bigramStatsFrom,
  errorKindsFrom,
  keyStatsFrom,
  mergeCounts,
  mergeStats,
  shiftStatsFrom,
  transitionStatsFrom,
  trigramStatsFrom,
} from './engine/metrics'
import { clear, emptyData, load, save } from './storage/store'
import type { Keystroke, SessionRecord } from './types'

type Tab = 'learn' | 'practice' | 'stats'

const TABS = [
  { value: 'learn' as const, label: 'Learn' },
  { value: 'practice' as const, label: 'Practice' },
  { value: 'stats' as const, label: 'Progress' },
]

export default function App() {
  const [data, setData] = useState(load)
  const [tab, setTab] = useState<Tab>('learn')
  const [lessonId, setLessonId] = useState<string | null>(null)
  // Bumped to force a fresh run after settings change or data reset.
  const [runKey, setRunKey] = useState(0)

  useEffect(() => save(data), [data])

  const lesson = lessonId ? lessonById(lessonId) : undefined

  const onComplete = (record: SessionRecord, strokes: Keystroke[]) => {
    setData((d) => {
      const l = record.lessonId ? lessonById(record.lessonId) : undefined
      return {
        ...d,
        sessions: [...d.sessions, record],
        keyStats: mergeStats(d.keyStats, keyStatsFrom(strokes)),
        bigramStats: mergeStats(d.bigramStats, bigramStatsFrom(strokes)),
        trigramStats: mergeStats(d.trigramStats, trigramStatsFrom(strokes)),
        transitionStats: mergeStats(d.transitionStats, transitionStatsFrom(strokes)),
        errorKinds: mergeCounts(d.errorKinds, errorKindsFrom(strokes)),
        shiftStats: mergeStats(d.shiftStats, shiftStatsFrom(strokes)),
        course: l ? recordRun(d.course, l, record.wpm, record.accuracy) : d.course,
      }
    })
  }

  const best = data.sessions.reduce((m, s) => Math.max(m, s.wpm), 0)
  // After a pass: the next unpassed lesson, or in speed rounds the slowest one.
  const upcoming = upNext(data.course)
  const following = lesson ? (upcoming && upcoming.id !== lesson.id ? upcoming : nextLesson(lesson.id)) : undefined

  const practice = (
    <Practice
      key={`${runKey}-${lessonId ?? ''}`}
      settings={data.settings}
      keyStats={data.keyStats}
      bigramStats={data.bigramStats}
      trigramStats={data.trigramStats}
      best={best}
      onComplete={onComplete}
      lesson={tab === 'learn' ? lesson : undefined}
      pace={data.course.pace}
      onNext={following ? () => setLessonId(following.id) : undefined}
    />
  )

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          type<span>drill</span>
        </h1>
        <Segmented
          label="Section"
          value={tab}
          options={TABS}
          onChange={(t) => {
            setTab(t)
            setLessonId(null)
          }}
        />
      </header>

      <main>
        {tab === 'learn' &&
          (lesson ? (
            <div className="lesson-run" key={lesson.id}>
              <div className="lesson-bar">
                <button className="back" onClick={() => setLessonId(null)}>
                  <span aria-hidden>‹</span> Path
                </button>
                <div className="lesson-bar-title">
                  <h2>{lesson.title}</h2>
                  <span className="muted">
                    {lesson.focus} · target {targetWpm(lesson, data.course.pace)} wpm at {lesson.accuracy}%
                    {lesson.forceShift && ' · opposite Shift'}
                  </span>
                </div>
              </div>
              {practice}
            </div>
          ) : (
            <LearnPath
              course={data.course}
              onStart={(l) => setLessonId(l.id)}
              onGoal={(g) =>
                setData((d) => ({ ...d, course: { ...d.course, goalWpm: g, pace: clampPace(d.course.pace, g) } }))
              }
              onPace={(p) => setData((d) => ({ ...d, course: { ...d.course, pace: clampPace(p, d.course.goalWpm) } }))}
              onWeakSpots={() => {
                setData((d) => ({ ...d, settings: { ...d.settings, mode: 'weak' } }))
                setTab('practice')
                setRunKey((k) => k + 1)
              }}
            />
          ))}

        {tab === 'practice' && (
          <>
            <SettingsPanel
              settings={data.settings}
              onChange={(settings) => {
                setData((d) => ({ ...d, settings }))
                setRunKey((k) => k + 1)
              }}
            />
            {practice}
          </>
        )}

        {tab === 'stats' && (
          <Stats
            sessions={data.sessions}
            keyStats={data.keyStats}
            bigramStats={data.bigramStats}
            trigramStats={data.trigramStats}
            transitionStats={data.transitionStats}
            errorKinds={data.errorKinds}
            shiftStats={data.shiftStats}
            onReset={() => {
              clear()
              setData({ ...emptyData(), settings: data.settings })
              setRunKey((k) => k + 1)
            }}
          />
        )}
      </main>
    </div>
  )
}
