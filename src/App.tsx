import { useCallback, useEffect, useRef, useState } from 'react'
import { HelpSheet } from './components/HelpSheet'
import { LearnPath } from './components/LearnPath'
import { Practice } from './components/Practice'
import { Segmented } from './components/Segmented'
import { SettingsPanel } from './components/SettingsPanel'
import { Stats } from './components/Stats'
import { GamesHub } from './components/games/GamesHub'
import { RewardsChip, Toasts, type Toast } from './components/Rewards'
import { RewardsPanel, StartOver } from './components/RewardsPanel'
import { buildPath } from './course/curriculum'
import { clampPace, lessonById, nextLesson, passes, recordRun, targetWpm, upNext } from './course/lessons'
import { setLayout } from './engine/keyboard'
import {
  DAILY_GOAL_SEC,
  addPractice,
  applyGame,
  grantBadges,
  levelOf,
  newBadges,
  sessionXp,
  streak,
  type GameResult,
} from './game/rewards'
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
import { clear, emptyData, load, save, type StoredData } from './storage/store'
import type { Keystroke, SessionRecord } from './types'

type Tab = 'learn' | 'practice' | 'game' | 'stats'

const TABS = [
  { value: 'learn' as const, label: 'Learn' },
  { value: 'practice' as const, label: 'Practice' },
  { value: 'game' as const, label: 'Games' },
  { value: 'stats' as const, label: 'Progress' },
]

export default function App() {
  const [data, setData] = useState(load)
  const [tab, setTab] = useState<Tab>('learn')
  const [lessonId, setLessonId] = useState<string | null>(null)
  const [help, setHelp] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [gain, setGain] = useState<{ amount: number; key: number } | null>(null)
  const seq = useRef(0)
  const dropToast = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), [])
  // Bumped to force a fresh run after settings change or data reset.
  const [runKey, setRunKey] = useState(0)

  useEffect(() => save(data), [data])

  // Esc leaves a running lesson for the path.
  useEffect(() => {
    if (!lessonId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      setLessonId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lessonId])

  // Everything that reads key positions follows the chosen layout, so set it before rendering.
  const layout = data.settings.layout
  setLayout(layout)
  // Cached per path and layout.
  const path = buildPath(data.course.path, data.course.skipBasics)
  const lesson = lessonId ? lessonById(path, lessonId) : undefined

  // Applies XP and practice time, grants badges and announces what changed.
  // Works from the current data, not a state updater, so toasts fire exactly once.
  const commit = (next: StoredData, xp: number, game?: GameResult, extra: Omit<Toast, 'id'>[] = []) => {
    const before = data.rewards
    const found = newBadges({ rewards: next.rewards, sessions: next.sessions, course: next.course, path, game })
    const rewards = grantBadges(next.rewards, found)
    setData({ ...next, rewards })
    const news: Omit<Toast, 'id'>[] = [...extra]
    const lv = levelOf(rewards.xp).level
    if (lv > levelOf(before.xp).level)
      news.push({ kind: 'level', title: `Level ${lv}`, body: 'Keep going: every word counts.' })
    const was = streak(before).today
    const now = streak(rewards)
    if (was < DAILY_GOAL_SEC && now.today >= DAILY_GOAL_SEC) {
      news.push({
        kind: 'streak',
        title: `Daily goal reached`,
        body: `${now.current} ${now.current === 1 ? 'day' : 'days'} in a row.`,
      })
    }
    for (const b of found) news.push({ kind: 'badge', title: `Badge: ${b.title}`, body: b.description })
    if (news.length) setToasts((ts) => [...ts, ...news.map((t) => ({ ...t, id: ++seq.current }))])
    setGain({ amount: xp, key: ++seq.current })
  }

  const onComplete = (record: SessionRecord, strokes: Keystroke[]) => {
    const d = data
    const l = record.lessonId ? lessonById(path, record.lessonId) : undefined
    const passed = l !== undefined && passes(l, d.course.pace, record.wpm, record.accuracy)
    const atGoal = l !== undefined && passed && record.wpm >= targetWpm(l, d.course.goalWpm)
    const xp = sessionXp(record, passed, atGoal)
    commit(
      {
        ...d,
        sessions: [...d.sessions, record],
        keyStats: mergeStats(d.keyStats, keyStatsFrom(strokes)),
        bigramStats: mergeStats(d.bigramStats, bigramStatsFrom(strokes)),
        trigramStats: mergeStats(d.trigramStats, trigramStatsFrom(strokes)),
        transitionStats: mergeStats(d.transitionStats, transitionStatsFrom(strokes)),
        errorKinds: mergeCounts(d.errorKinds, errorKindsFrom(strokes)),
        shiftStats: mergeStats(d.shiftStats, shiftStatsFrom(strokes)),
        course: l ? recordRun(d.course, path, l, record.wpm, record.accuracy) : d.course,
        rewards: addPractice({ ...d.rewards, xp: d.rewards.xp + xp }, record.durationSec),
      },
      xp,
    )
  }

  const onGame = (g: GameResult) => {
    const { rewards, xp, newBest } = applyGame(data.rewards, g)
    const extra: Omit<Toast, 'id'>[] = newBest ? [{ kind: 'best', title: 'New personal best', body: `${g.score}` }] : []
    commit({ ...data, rewards }, xp, g, extra)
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
      goalWpm={data.course.goalWpm}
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
          <RewardsChip
            rewards={data.rewards}
            gain={gain}
            onClick={() => {
              setTab('stats')
              setLessonId(null)
            }}
          />
          <button className="help-button" onClick={() => setHelp(true)} aria-label="What the colours mean">
            ?
          </button>
        </div>
      </header>
      <HelpSheet open={help} onClose={() => setHelp(false)} />
      <Toasts toasts={toasts} onDone={dropToast} />

      <main>
        {tab === 'learn' &&
          (lesson ? (
            <div className="lesson-run" key={lesson.id}>
              <div className="lesson-bar">
                <button className="back" onClick={() => setLessonId(null)}>
                  <span aria-hidden>‹</span> Path <kbd className="back-key">Esc</kbd>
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
          <GamesHub rewards={data.rewards} defaultLang={data.course.path === 'de' ? 'de' : 'en'} onFinish={onGame} />
        )}

        {tab === 'stats' && <RewardsPanel rewards={data.rewards} />}
        {tab === 'stats' && (
          <Stats
            sessions={data.sessions}
            keyStats={data.keyStats}
            bigramStats={data.bigramStats}
            trigramStats={data.trigramStats}
            transitionStats={data.transitionStats}
            errorKinds={data.errorKinds}
            shiftStats={data.shiftStats}
          />
        )}
        {tab === 'stats' && (
          <StartOver
            onConfirm={() => {
              clear()
              setData({ ...emptyData(), settings: data.settings })
              setLessonId(null)
              setRunKey((k) => k + 1)
              setTab('learn')
            }}
          />
        )}
      </main>
    </div>
  )
}
