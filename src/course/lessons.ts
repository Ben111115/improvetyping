// Lesson model, pace and progress. The lessons themselves are generated per
// learning path and keyboard layout in curriculum.ts.

export type PathLang = 'en' | 'de'

export type SnippetSet = 'brackets' | 'operators' | 'code' | 'code2' | 'shell' | 'paths' | 'web' | 'acronyms' | 'camel'

export type LessonSource =
  // fragments of the new keys among the known ones; intro is mostly the new keys
  | { kind: 'keys'; newKeys: string; known: string; mode: 'intro' | 'drill' }
  // real words typed only with the known letters, favouring the new ones
  | { kind: 'known'; chars: string; focus: string; mode: 'words' | 'phrases' | 'rhythm' | 'review' }
  // a slice of the frequency list; sentences and tests also use everything before it
  | { kind: 'band'; from: number; to: number; mode: 'new' | 'repeat' | 'pairs' | 'sentences' | 'test' }
  // a slice of the most frequent word combinations
  | { kind: 'phrases'; from: number; to: number; mode: 'learn' | 'mix' | 'speed' }
  // words that contain these letter sequences
  | { kind: 'ngrams'; grams: string[] }
  | { kind: 'oneHand'; hand: 'L' | 'R' }
  | { kind: 'alternate' }
  // capitalised words whose first letter is typed by this hand
  | { kind: 'capitals'; hand: 'L' | 'R' | 'both' }
  // sentences where this punctuation mark shows up often
  | { kind: 'punct'; mark: string; mode: 'drill' | 'sentences' }
  | { kind: 'digits'; chars: string }
  | { kind: 'numberFormats'; style: 'year' | 'date' | 'time' | 'money' | 'percent' | 'long' | 'version' | 'mixed' }
  | { kind: 'numbersInText'; digits?: string }
  // short tokens mixing these symbols with words and digits
  | { kind: 'symbols'; chars: string; mode: 'intro' | 'drill' | 'words' }
  | { kind: 'snippets'; set: SnippetSet }
  // the same short phrase repeated, to build it into one motion
  | { kind: 'burst' }
  | { kind: 'commonWords'; top: number }
  | { kind: 'sentences'; numbers?: boolean; symbols?: boolean }

export type LessonKind = 'intro' | 'practice' | 'test'

export interface Lesson {
  id: string
  // position in the path, from 1
  n: number
  title: string
  // the keys or sequences, shown as the lesson's subtitle
  focus: string
  source: LessonSource
  // target WPM = current pace * speed
  speed: number
  // minimum accuracy in percent
  accuracy: number
  words: number
  kind: LessonKind
  lang: PathLang
  // keys this lesson introduces; shown with their finger before typing
  newKeys?: string[]
  // colour the keyboard guide by finger (first part of a path)
  fingers?: boolean
  // lessons that exist to train Shift always enforce the opposite-hand rule
  forceShift?: boolean
}

export interface Unit {
  id: string
  title: string
  lessons: Lesson[]
}

export interface Section {
  id: string
  title: string
  summary: string
  units: Unit[]
}

export type PathId = 'en' | 'de' | 'numsym'

export interface Path {
  id: PathId
  // progress key: path and layout, since lessons differ per layout
  track: string
  title: string
  sections: Section[]
  lessons: Lesson[]
}

export const PATHS: { id: PathId; label: string; title: string }[] = [
  { id: 'en', label: 'English', title: 'English from zero' },
  { id: 'de', label: 'Deutsch', title: 'Deutsch von Null' },
  { id: 'numsym', label: 'Numbers & symbols', title: 'Numbers and symbols' },
]

// Looked up for every tile on the Learn page, so indexed once per path.
const index = new WeakMap<Path, Map<string, Lesson>>()

export function lessonById(path: Path, id: string): Lesson | undefined {
  let m = index.get(path)
  if (!m) {
    m = new Map(path.lessons.map((l) => [l.id, l]))
    index.set(path, m)
  }
  return m.get(id)
}

export function nextLesson(path: Path, id: string): Lesson | undefined {
  const i = path.lessons.findIndex((l) => l.id === id)
  return i >= 0 ? path.lessons[i + 1] : undefined
}

// ---------- Pace and progress ----------

export interface LessonProgress {
  runs: number
  bestWpm: number
  bestAccuracy: number
  // highest pace this lesson was passed at; 0 if never
  passedPace: number
  // fastest run that also met the accuracy bar
  bestCleanWpm?: number
}

export type TrackProgress = Record<string, LessonProgress>

export interface CourseProgress {
  // where the pace stops climbing
  goalWpm: number
  // current working speed; every lesson target is scaled from it
  pace: number
  // runs in a row that were accurate but under the target
  slowStreak: number
  path: PathId
  // already touch types: language paths start after the key lessons
  skipBasics?: boolean
  tracks: Record<string, TrackProgress>
}

export const GOALS = [40, 50, 60, 70, 80, 100, 120]
export const MIN_PACE = 15
// Slow runs in a row before the pace eases off, so it never stays out of reach.
const EASE_AFTER = 3

export function emptyCourse(pace = 25): CourseProgress {
  return { goalWpm: 60, pace, slowStreak: 0, path: 'en', tracks: {} }
}

export function targetWpm(lesson: Lesson, pace: number): number {
  return Math.max(5, Math.round(pace * lesson.speed))
}

export function passes(lesson: Lesson, pace: number, wpm: number, accuracy: number): boolean {
  return accuracy >= lesson.accuracy && wpm >= targetWpm(lesson, pace)
}

// Starting pace from earlier runs: a bit under the recent average, so the
// first lessons are reachable and the climb starts from real ability.
export function baselinePace(recentWpm: number[]): number {
  if (recentWpm.length === 0) return 25
  const avg = recentWpm.reduce((a, b) => a + b, 0) / recentWpm.length
  return Math.max(MIN_PACE, Math.round(avg * 0.85))
}

export function clampPace(pace: number, goal: number): number {
  return Math.min(goal, Math.max(MIN_PACE, Math.round(pace)))
}

function track(course: CourseProgress, path: Path): TrackProgress {
  return course.tracks[path.track] ?? {}
}

// A pass raises the pace by 1 wpm, or 2 when the target was beaten clearly.
// Accurate but slow runs ease it down after a few in a row. A run that missed
// on accuracy leaves the pace alone: the fix there is slowing down, not a lower target.
export function recordRun(
  course: CourseProgress,
  path: Path,
  lesson: Lesson,
  wpm: number,
  accuracy: number,
): CourseProgress {
  const t = track(course, path)
  const p = t[lesson.id] ?? { runs: 0, bestWpm: 0, bestAccuracy: 0, passedPace: 0 }
  const target = targetWpm(lesson, course.pace)
  const ok = passes(lesson, course.pace, wpm, accuracy)
  let pace = course.pace
  let slowStreak = course.slowStreak
  if (ok) {
    pace += wpm >= target * 1.1 ? 2 : 1
    slowStreak = 0
  } else if (accuracy >= lesson.accuracy) {
    slowStreak++
    if (slowStreak >= EASE_AFTER) {
      pace -= 2
      slowStreak = 0
    }
  }
  return {
    ...course,
    pace: clampPace(pace, course.goalWpm),
    slowStreak,
    tracks: {
      ...course.tracks,
      [path.track]: {
        ...t,
        [lesson.id]: {
          runs: p.runs + 1,
          bestWpm: Math.max(p.bestWpm, wpm),
          bestAccuracy: Math.max(p.bestAccuracy, accuracy),
          passedPace: ok ? Math.max(p.passedPace, course.pace) : p.passedPace,
          bestCleanWpm: Math.max(cleanWpm(p, lesson), accuracy >= lesson.accuracy ? wpm : 0),
        },
      },
    },
  }
}

export type LessonState = 'new' | 'started' | 'passed' | 'mastered'

export function lessonProgress(course: CourseProgress, path: Path, id: string): LessonProgress | undefined {
  return track(course, path)[id]
}

// Saves from before bestCleanWpm only know the best speed and best accuracy.
function cleanWpm(p: LessonProgress, lesson: Lesson): number {
  return p.bestCleanWpm ?? (p.bestAccuracy >= lesson.accuracy ? p.bestWpm : 0)
}

// Mastered means a passed lesson typed at the goal's target, however low
// the pace was at the time.
export function lessonState(course: CourseProgress, path: Path, id: string): LessonState {
  const p = track(course, path)[id]
  if (!p) return 'new'
  if (p.passedPace === 0) return 'started'
  const lesson = lessonById(path, id)
  if (p.passedPace >= course.goalWpm || (lesson && cleanWpm(p, lesson) >= targetWpm(lesson, course.goalWpm))) {
    return 'mastered'
  }
  return 'passed'
}

export function isPassed(course: CourseProgress, path: Path, id: string): boolean {
  const s = lessonState(course, path, id)
  return s === 'passed' || s === 'mastered'
}

// The first lesson never passed. Once the whole path is done, the lesson
// passed at the lowest pace, so speed rounds revisit the slowest material first.
export function upNext(course: CourseProgress, path: Path): Lesson | undefined {
  const fresh = path.lessons.find((l) => !isPassed(course, path, l.id))
  if (fresh) return fresh
  const t = track(course, path)
  const open = path.lessons.filter((l) => lessonState(course, path, l.id) !== 'mastered')
  return open.sort((a, b) => t[a.id].passedPace - t[b.id].passedPace)[0]
}

// Older saves had a single lesson map and no paths; lesson ids changed with
// the generated paths, so only pace and goal carry over.
export function migrateCourse(raw: unknown, recentWpm: number[]): CourseProgress {
  const c = (raw ?? {}) as Partial<CourseProgress>
  const base = emptyCourse(baselinePace(recentWpm))
  const goal = c.goalWpm ?? base.goalWpm
  return {
    goalWpm: goal,
    pace: clampPace(c.pace ?? base.pace, goal),
    slowStreak: c.slowStreak ?? 0,
    path: c.path && PATHS.some((p) => p.id === c.path) ? c.path : 'en',
    skipBasics: c.skipBasics ?? false,
    tracks: c.tracks ?? {},
  }
}
