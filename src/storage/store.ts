import { emptyCourse, migrateCourse, type CourseProgress } from '../course/lessons'
import type { Counts } from '../engine/metrics'
import { LAYOUTS } from '../engine/keyboard'
import { emptyRewards, type Rewards } from '../game/rewards'
import type { SessionRecord, Settings, StatMap } from '../types'

const KEY = 'typing-trainer:v1'
const MAX_SESSIONS = 1000

export interface StoredData {
  version: 1
  settings: Settings
  sessions: SessionRecord[]
  keyStats: StatMap
  bigramStats: StatMap
  trigramStats: StatMap
  transitionStats: StatMap
  errorKinds: Counts
  // keyed by the Shift key that should have been used ('L' / 'R')
  shiftStats: StatMap
  course: CourseProgress
  rewards: Rewards
}

export const defaultSettings: Settings = {
  mode: 'words',
  wordCount: 25,
  duration: 60,
  language: 'en',
  complexity: 'easy',
  caseMode: 'lower',
  stopOnError: false,
  allowBackspace: true,
  oppositeShift: true,
  showKeyboard: true,
  layout: 'mine',
}

export function emptyData(): StoredData {
  return {
    version: 1,
    settings: defaultSettings,
    sessions: [],
    keyStats: {},
    bigramStats: {},
    trigramStats: {},
    transitionStats: {},
    errorKinds: {},
    shiftStats: {},
    course: emptyCourse(),
    rewards: emptyRewards(),
  }
}

export function load(): StoredData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyData()
    const parsed = JSON.parse(raw) as Partial<StoredData> & { gameBest?: number }
    if (parsed.version !== 1) return emptyData()
    return {
      ...emptyData(),
      ...parsed,
      settings: validSettings({ ...defaultSettings, ...parsed.settings }),
      rewards: migrateRewards(parsed),
      course: migrateCourse(
        parsed.course,
        (parsed.sessions ?? []).slice(-10).map((s) => s.wpm),
      ),
    } as StoredData
  } catch {
    return emptyData()
  }
}

// Stored data is edited by hand sometimes; an unknown layout would break every key lookup.
function validSettings(s: Settings): Settings {
  return s.layout in LAYOUTS ? s : { ...s, layout: defaultSettings.layout }
}

// Rewards were added later; the first game only kept a best score.
function migrateRewards(parsed: Partial<StoredData> & { gameBest?: number }): Rewards {
  const r = { ...emptyRewards(), ...parsed.rewards }
  if (parsed.gameBest && !r.games.rain) r.games = { ...r.games, rain: { best: parsed.gameBest, plays: 1 } }
  return r
}

export function save(data: StoredData): void {
  const trimmed = { ...data, sessions: data.sessions.slice(-MAX_SESSIONS) }
  localStorage.setItem(KEY, JSON.stringify(trimmed))
}

export function clear(): void {
  localStorage.removeItem(KEY)
}
