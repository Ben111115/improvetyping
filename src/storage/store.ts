import { emptyCourse, migrateCourse, type CourseProgress } from '../course/lessons'
import type { Counts } from '../engine/metrics'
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
  gameBest?: number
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
  }
}

export function load(): StoredData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return emptyData()
    const parsed = JSON.parse(raw) as Partial<StoredData>
    if (parsed.version !== 1) return emptyData()
    return {
      ...emptyData(),
      ...parsed,
      settings: { ...defaultSettings, ...parsed.settings },
      course: migrateCourse(
        parsed.course,
        (parsed.sessions ?? []).slice(-10).map((s) => s.wpm),
      ),
    } as StoredData
  } catch {
    return emptyData()
  }
}

export function save(data: StoredData): void {
  const trimmed = { ...data, sessions: data.sessions.slice(-MAX_SESSIONS) }
  localStorage.setItem(KEY, JSON.stringify(trimmed))
}

export function clear(): void {
  localStorage.removeItem(KEY)
}
