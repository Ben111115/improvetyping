import { useEffect, useState } from 'react'
import { HelpSheet } from './components/HelpSheet'
import { LearnPath } from './components/LearnPath'
import { Practice } from './components/Practice'
import { Segmented } from './components/Segmented'
import { SettingsPanel } from './components/SettingsPanel'
import { Stats } from './components/Stats'
import { WordRain } from './components/WordRain'
import { buildPath } from './course/curriculum'
import { clampPace, lessonById, nextLesson, recordRun, targetWpm, upNext } from './course/lessons'
import { setLayout } from './engine/keyboard'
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

type Tab = 'learn' | 'practice' | 'game' | 'stats'

const TABS = [
  { value: 'learn' as const, label: 'Learn' },
  { value: 'practice' as const, label: 'Practice' },
  { value: 'game' as const, label: 'Game' },
  { value: 'stats' as const, label: 'Progress' },
]

export default function App() {
  const [data, setData] = useState(load)
  const [tab, setTab] = useState<Tab>('learn')
  const [lessonId, setLessonId] = useState<string | null>(null)
  const [help, setHelp] = useState(false)
  // Bumped to force a fresh run after settings change or data reset.
  const [runKey, setRunKey] = useState(0)

  useEffect(() => save(data), [data])

  // Everything that reads key positions follows the chosen layout, so set it before rendering.
  const layout = data.settings.layout
  setLayout(layout)
  // Cached per path and layout.
  const path = buildPath(data.course.path, data.course.skipBasics)
  const lesson = lessonId ? lessonById(path, lessonId) : undefined

  const onComplete = (record: SessionRecord, strokes: Keystroke[]) => {
    setData((d) => {
      const l = record.lessonId ? lessonById(path, record.lessonId) : undefined
      return {
        ...d,
        sessions: [...d.sessions, record],
        keyStats: mergeStats(d.keyStats, keyStatsFrom(strokes)),
        bigramStats: mergeStats(d.bigramStats, bigramStatsFrom(strokes)),
        trigramStats: mergeStats(d.trigramStats, trigramStatsFrom(strokes)),
        transitionStats: mergeStats(d.transitionStats, transitionStatsFrom(strokes)),
        errorKinds: mergeCounts(d.errorKinds, errorKindsFrom(strokes)),
        shiftStats: mergeStats(d.shiftStats, shiftStatsFrom(strokes)),
        course: l ? recordRun(d.course, path, l, record.wpm, record.accuracy) : d.course,
      }
    })
  }

  const best = data.sessions.reduce((m, s) => Math.max(m, s.wpm), 0)
  // After a pass: the next unpassed lesson, or in speed rounds the slowest one.
  const upcoming = upNext(data.course, path)
  const following = lesson
    ? upcoming && upcoming.id !== lesson.id
      ? upcoming
      : nextLesson(path, lesson.id)
    : undefined

  const practice = (
    <Practice
      key={`${runKey}-${layout}-${lessonId ?? ''}`}
      settings={data.settings}
      keyStats={data.keyStats}
      bigramStats={data.bigramStats}
      trigramStats={data.trigramStats}
      best={best}
      onComplete={onComplete}
      lesson={tab === 'learn' ? lesson : undefined}
      pace={data.course.pace}
      onNext={following ? () => setLessonId(following.id) : undefined}
      onHelp={() => setHelp(true)}
    />
  )

  return (
    <div className="app">
      <header className="topbar">
        <h1>
          type<span>drill</span>
        </h1>
        <div className="topbar-right">
          <Segmented
            label="Section"
            value={tab}
            options={TABS}
            onChange={(t) => {
              setTab(t)
              setLessonId(null)
            }}
          />
          <button className="help-button" onClick={() => setHelp(true)} aria-label="What the colours mean">
            ?
          </button>
        </div>
      </header>
      <HelpSheet open={help} onClose={() => setHelp(false)} />

      <main>
        {tab === 'learn' &&
          (lesson ? (
            <div className="lesson-run" key={lesson.id}>
              <div className="lesson-bar">
                <button className="back" onClick={() => setLessonId(null)}>
                  <span aria-hidden>‹</span> Path
                </button>
                <div className="lesson-bar-title">
                  <h2>
                    <span className="lesson-n">{lesson.n}</span> {lesson.title}
                  </h2>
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
              path={path}
              course={data.course}
              layout={layout}
              onPath={(p) => setData((d) => ({ ...d, course: { ...d.course, path: p } }))}
              onSkipBasics={(skip) => setData((d) => ({ ...d, course: { ...d.course, skipBasics: skip } }))}
              onLayout={(l) => setData((d) => ({ ...d, settings: { ...d.settings, layout: l } }))}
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

        {tab === 'game' && (
          <WordRain
            best={data.gameBest ?? 0}
            defaultLang={data.course.path === 'de' ? 'de' : 'en'}
            onScore={(score) => setData((d) => ({ ...d, gameBest: Math.max(d.gameBest ?? 0, score) }))}
          />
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
