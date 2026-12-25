// Rewards across the app: XP and levels, a daily practice streak, lesson
// stars, badges and game records. Everything here is pure so it can be tested
// and recomputed from stored data.

import { isPassed, lessonProgress, lessonState, type CourseProgress, type Lesson, type Path } from '../course/lessons'
import type { SessionRecord } from '../types'

export type GameId = 'rain' | 'sprint' | 'survival' | 'hunt' | 'chain' | 'daily'

export interface GameRecord {
  best: number
  plays: number
}

export interface Rewards {
  xp: number
  // seconds practised per local day (yyyy-mm-dd)
  days: Record<string, number>
  // badge id -> time earned
  badges: Record<string, number>
  games: Partial<Record<GameId, GameRecord>>
  // best run per race text: ms at which each char was typed
  ghosts: Record<string, number[]>
  // best wpm in the daily challenge, per day
  daily: Record<string, number>
}

export interface GameResult {
  game: GameId
  // the number the game ranks by (score, wpm, seconds survived ...)
  score: number
  chars: number
  accuracy: number
  seconds: number
  // game-specific figures badges look at, e.g. level reached or longest chain
  extra?: Record<string, number>
  // race games: when each char was typed, kept if it beats the stored ghost
  ghost?: { key: string; times: number[] }
}

export const DAILY_GOAL_SEC = 10 * 60

export function emptyRewards(): Rewards {
  return { xp: 0, days: {}, badges: {}, games: {}, ghosts: {}, daily: {} }
}

export function dayKey(t: number | Date = Date.now()): string {
  const d = new Date(t)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

// ---------- XP and levels ----------

// One XP per word typed, weighted by accuracy squared so careless speed pays
// less than clean typing. Passing and goal speed add a bonus.
export function runXp(chars: number, accuracy: number, bonus = 0): number {
  const acc = Math.max(0, Math.min(100, accuracy)) / 100
  return Math.max(1, Math.round((chars / 5) * acc * acc)) + bonus
}

export function sessionXp(record: SessionRecord, passed: boolean, atGoal: boolean): number {
  return runXp(record.chars, record.accuracy, (passed ? 15 : 0) + (atGoal ? 15 : 0))
}

// Level L starts at 25·L·(L-1) XP: 50 for level 2, 150 for 3, 2250 for 10.
const levelStart = (l: number) => 25 * l * (l - 1)

export function levelOf(xp: number): { level: number; into: number; span: number } {
  let level = 1
  while (levelStart(level + 1) <= xp) level++
  const start = levelStart(level)
  return { level, into: xp - start, span: levelStart(level + 1) - start }
}

// ---------- Streak ----------

function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + n))
}

export function addPractice(r: Rewards, seconds: number, now = Date.now()): Rewards {
  const k = dayKey(now)
  return { ...r, days: { ...r.days, [k]: (r.days[k] ?? 0) + Math.max(0, seconds) } }
}

const goalMet = (r: Rewards, key: string) => (r.days[key] ?? 0) >= DAILY_GOAL_SEC

// Days in a row that met the daily goal. Today still counts as open: the
// streak shown in the morning is yesterday's until today's goal is reached.
export function streak(r: Rewards, now = Date.now()): { current: number; best: number; today: number } {
  const today = dayKey(now)
  let day = goalMet(r, today) ? today : addDays(today, -1)
  let current = 0
  while (goalMet(r, day)) {
    current++
    day = addDays(day, -1)
  }
  let best = 0
  let run = 0
  let prev = ''
  for (const k of Object.keys(r.days).sort()) {
    if (!goalMet(r, k)) continue
    run = prev && addDays(prev, 1) === k ? run + 1 : 1
    best = Math.max(best, run)
    prev = k
  }
  return { current, best: Math.max(best, current), today: r.days[today] ?? 0 }
}

// Practice calendar: weeks × 7 days, Monday first, ending with the current week.
// level: -1 future, 0 none, 1 some, 2 half the goal, 3 goal met.
export function calendar(r: Rewards, weeks: number, now = Date.now()): { key: string; sec: number; level: number }[] {
  const today = new Date(now)
  const offset = (today.getDay() + 6) % 7
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset - (weeks - 1) * 7)
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const key = dayKey(d)
    const sec = r.days[key] ?? 0
    const level = d > today ? -1 : sec === 0 ? 0 : sec >= DAILY_GOAL_SEC ? 3 : sec >= DAILY_GOAL_SEC / 2 ? 2 : 1
    return { key, sec, level }
  })
}

// ---------- Stars ----------

// 1 star for passing, 2 for passing with near-perfect accuracy, 3 at goal speed.
export function lessonStars(course: CourseProgress, path: Path, lesson: Lesson): 0 | 1 | 2 | 3 {
  const state = lessonState(course, path, lesson.id)
  if (state === 'mastered') return 3
  if (state !== 'passed') return 0
  const p = lessonProgress(course, path, lesson.id)
  return p && p.bestAccuracy >= Math.max(98, lesson.accuracy + 2) ? 2 : 1
}

// ---------- Games ----------

export function applyGame(r: Rewards, g: GameResult): { rewards: Rewards; xp: number; newBest: boolean } {
  const prev = r.games[g.game] ?? { best: 0, plays: 0 }
  const newBest = g.score > prev.best && prev.plays > 0
  const xp = runXp(g.chars, g.accuracy, newBest ? 10 : 0)
  let ghosts = r.ghosts
  if (g.ghost) {
    const old = r.ghosts[g.ghost.key]
    const done = (t: number[]) => t[t.length - 1] ?? Infinity
    if (!old || done(g.ghost.times) < done(old)) ghosts = { ...ghosts, [g.ghost.key]: g.ghost.times }
  }
  const today = dayKey()
  const daily = g.game === 'daily' ? { ...r.daily, [today]: Math.max(r.daily[today] ?? 0, g.score) } : r.daily
  return {
    xp,
    newBest,
    rewards: addPractice(
      {
        ...r,
        xp: r.xp + xp,
        ghosts,
        daily,
        games: { ...r.games, [g.game]: { best: Math.max(prev.best, g.score), plays: prev.plays + 1 } },
      },
      g.seconds,
    ),
  }
}

// ---------- Badges ----------

export interface BadgeContext {
  rewards: Rewards
  sessions: SessionRecord[]
  course: CourseProgress
  path: Path
  // the game that just ended, if any
  game?: GameResult
}

export interface Badge {
  id: string
  title: string
  description: string
  group: 'lessons' | 'speed' | 'streak' | 'games'
  earned: (c: BadgeContext) => boolean
}

const passedCount = (c: CourseProgress) =>
  Object.values(c.tracks).reduce((n, t) => n + Object.values(t).filter((p) => p.passedPace > 0).length, 0)

const cleanWpm = (c: BadgeContext, wpm: number) => c.sessions.some((s) => s.wpm >= wpm && s.accuracy >= 95)

const gameExtra = (c: BadgeContext, game: GameResult['game'], key: string, min: number) =>
  c.game?.game === game && (c.game.extra?.[key] ?? 0) >= min

const lessons = (n: number, title: string): Badge => ({
  id: `lessons-${n}`,
  title,
  description: n === 1 ? 'Pass your first lesson' : `Pass ${n} lessons`,
  group: 'lessons',
  earned: (c) => passedCount(c.course) >= n,
})

const speed = (wpm: number, title: string): Badge => ({
  id: `wpm-${wpm}`,
  title,
  description: `Type ${wpm} wpm at 95% accuracy or better`,
  group: 'speed',
  earned: (c) => cleanWpm(c, wpm),
})

const days = (n: number, title: string): Badge => ({
  id: `streak-${n}`,
  title,
  description: `Practise ${DAILY_GOAL_SEC / 60} minutes a day, ${n} days in a row`,
  group: 'streak',
  earned: (c) => streak(c.rewards).best >= n,
})

export const BADGES: Badge[] = [
  lessons(1, 'First steps'),
  lessons(25, 'Getting going'),
  lessons(100, 'Hundred club'),
  lessons(300, 'Long haul'),
  {
    id: 'keys-done',
    title: 'Every key',
    description: 'Finish the keys from zero',
    group: 'lessons',
    earned: (c) => {
      const keys = c.path.sections.find((s) => s.id === 'keys')
      return keys !== undefined && keys.units.every((u) => u.lessons.every((l) => isPassed(c.course, c.path, l.id)))
    },
  },
  {
    id: 'flawless',
    title: 'Flawless',
    description: 'Finish a run with 100% accuracy',
    group: 'lessons',
    earned: (c) => c.sessions.some((s) => s.accuracy >= 100 && s.chars >= 50),
  },
  speed(30, 'Warmed up'),
  speed(40, 'Fluent'),
  speed(50, 'Quick'),
  speed(60, 'Fast'),
  speed(80, 'Rapid'),
  speed(100, 'Blazing'),
  days(3, 'Three in a row'),
  days(7, 'Full week'),
  days(30, 'Habit'),
  {
    id: 'rain-10',
    title: 'Storm chaser',
    description: 'Reach level 10 in Word rain',
    group: 'games',
    earned: (c) => gameExtra(c, 'rain', 'level', 10),
  },
  {
    id: 'ghost',
    title: 'Ghostbuster',
    description: 'Beat your own ghost in Sprint race',
    group: 'games',
    earned: (c) => gameExtra(c, 'sprint', 'beatGhost', 1),
  },
  {
    id: 'survive-90',
    title: 'Survivor',
    description: 'Last 90 seconds in Survival',
    group: 'games',
    earned: (c) => c.game?.game === 'survival' && c.game.score >= 90,
  },
  {
    id: 'hunt-60',
    title: 'Sharpshooter',
    description: 'Hit 60 keys in one round of Key hunt',
    group: 'games',
    earned: (c) => c.game?.game === 'hunt' && c.game.score >= 60,
  },
  {
    id: 'chain-15',
    title: 'Unbroken',
    description: 'Chain 15 phrases in Phrase chain',
    group: 'games',
    earned: (c) => gameExtra(c, 'chain', 'chain', 15),
  },
  {
    id: 'daily-7',
    title: 'Daily regular',
    description: 'Play 7 daily challenges',
    group: 'games',
    earned: (c) => Object.keys(c.rewards.daily).length >= 7,
  },
  {
    id: 'level-10',
    title: 'Level 10',
    description: 'Reach level 10',
    group: 'games',
    earned: (c) => levelOf(c.rewards.xp).level >= 10,
  },
]

// Badges earned now that were not before; game badges only check the game just played.
export function newBadges(c: BadgeContext): Badge[] {
  return BADGES.filter((b) => !c.rewards.badges[b.id] && b.earned(c))
}

export function grantBadges(r: Rewards, badges: Badge[], now = Date.now()): Rewards {
  if (badges.length === 0) return r
  return { ...r, badges: { ...r.badges, ...Object.fromEntries(badges.map((b) => [b.id, now])) } }
}
