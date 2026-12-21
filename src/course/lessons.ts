// The learning path. Content goes from reliable letters to the most frequent
// letter sequences (where most typing time goes), awkward movements, Shift
// technique, the number row, symbols and real text. Speed is a separate axis:
// every target is the current pace times the lesson's factor, and the pace
// climbs a little with each pass until it reaches the goal.

export type LessonSource =
  // pseudo-words and real words using only these chars
  | { kind: 'letters'; chars: string }
  // words that contain one of these sequences, each sequence shown on its own first
  | { kind: 'ngrams'; grams: string[] }
  // words typed with a single hand
  | { kind: 'oneHand'; hand: 'L' | 'R' }
  // capitalised words whose first letter is typed by this hand
  | { kind: 'capitals'; hand: 'L' | 'R' | 'both' }
  // groups of digits from this set
  | { kind: 'digits'; chars: string }
  // dates, times, prices and other real number formats
  | { kind: 'numberFormats'; style: 'mixed' | 'long' | 'money' }
  // words and numbers mixed in running text
  | { kind: 'numbersInText' }
  // short tokens mixing these symbols with words and digits
  | { kind: 'symbols'; chars: string }
  | {
      kind: 'snippets'
      set:
        'brackets' | 'operators' | 'code' | 'code2' | 'shell' | 'paths' | 'web' | 'acronyms' | 'camel' | 'punctuation'
    }
  // words where every keystroke switches hands
  | { kind: 'alternate' }
  // the same short phrase repeated, to build it into one motion
  | { kind: 'burst' }
  | { kind: 'commonWords'; lang?: 'en' | 'de' }
  | { kind: 'sentences'; numbers?: boolean }

export interface Lesson {
  id: string
  title: string
  // the keys or sequences, shown as the lesson's subtitle
  focus: string
  source: LessonSource
  // target WPM = current pace * speed
  speed: number
  // minimum accuracy in percent
  accuracy: number
  words: number
  // lessons that exist to train Shift always enforce the opposite-hand rule
  forceShift?: boolean
  lang?: 'en' | 'de'
}

export interface Unit {
  id: string
  title: string
  summary: string
  lessons: Lesson[]
}

type Opts = Partial<Pick<Lesson, 'accuracy' | 'words' | 'forceShift' | 'lang'>>

function L(id: string, title: string, focus: string, source: LessonSource, speed: number, o: Opts = {}): Lesson {
  return { id, title, focus, source, speed, accuracy: o.accuracy ?? 96, words: o.words ?? 30, ...o }
}

const HOME = 'asdfghjkl'
const TOP = 'qwertyuiop'
const ng = (grams: string): LessonSource => ({ kind: 'ngrams', grams: grams.split(' ') })
const snip = (set: Extract<LessonSource, { kind: 'snippets' }>['set']): LessonSource => ({ kind: 'snippets', set })
const SHIFT = { forceShift: true }
const SYM = { forceShift: true, accuracy: 95, words: 22 }

export const UNITS: Unit[] = [
  {
    id: 'letters',
    title: 'Letters',
    summary: 'Every letter from its home finger, one hand at a time, without looking.',
    lessons: [
      L('home-left', 'Home row, left hand', 'a s d f g · short warm-up', { kind: 'letters', chars: 'asdfg' }, 0.7, {
        accuracy: 97,
        words: 15,
      }),
      L('home-right', 'Home row, right hand', 'h j k l · short warm-up', { kind: 'letters', chars: 'hjkl' }, 0.7, {
        accuracy: 97,
        words: 15,
      }),
      L('home', 'Home row', 'a s d f g h j k l', { kind: 'letters', chars: HOME }, 0.8, { accuracy: 97 }),
      L('top-left', 'Top row, left hand', 'q w e r t', { kind: 'letters', chars: HOME + 'qwert' }, 0.75, {
        accuracy: 97,
      }),
      L('top-right', 'Top row, right hand', 'y u i o p', { kind: 'letters', chars: HOME + 'yuiop' }, 0.75, {
        accuracy: 97,
      }),
      L('top', 'Top row', 'q w e r t y u i o p', { kind: 'letters', chars: HOME + TOP }, 0.8, { accuracy: 97 }),
      L('bottom-left', 'Bottom row, left hand', 'z x c v b', { kind: 'letters', chars: HOME + TOP + 'zxcvb' }, 0.8, {
        accuracy: 97,
      }),
      L('bottom', 'All letters', 'z x c v b n m', { kind: 'letters', chars: 'abcdefghijklmnopqrstuvwxyz' }, 0.85, {
        accuracy: 97,
      }),
      L('umlauts', 'Umlauts', 'ä ö ü', ng('ä ö ü'), 0.75, { lang: 'de' }),
    ],
  },
  {
    id: 'pairs',
    title: 'Frequent pairs',
    summary: 'The letter pairs that make up most of real text. Type each as one motion.',
    lessons: [
      L('bi-en-1', 'English pairs I', 'th he in er an re', ng('th he in er an re'), 1, { words: 36, lang: 'en' }),
      L('bi-en-2', 'English pairs II', 'on at en nd ti es or te', ng('on at en nd ti es or te'), 1, {
        words: 40,
        lang: 'en',
      }),
      L('bi-en-3', 'English pairs III', 'it is ha et se ou of ar', ng('it is ha et se ou of ar'), 1, {
        words: 40,
        lang: 'en',
      }),
      L('bi-de-1', 'German pairs I', 'en er ch de ei ie', ng('en er ch de ei ie'), 1, { words: 36, lang: 'de' }),
      L('bi-de-2', 'German pairs II', 'in te nd ge st un', ng('in te nd ge st un'), 1, { words: 36, lang: 'de' }),
      L('bi-de-3', 'German pairs III', 'be ne an au sc ic', ng('be ne an au sc ic'), 1, { words: 36, lang: 'de' }),
    ],
  },
  {
    id: 'triplets',
    title: 'Frequent triplets',
    summary: 'Three-letter chunks. Fast typists type these as a single burst.',
    lessons: [
      L('tri-en', 'English triplets I', 'the and ing ion ent her for', ng('the and ing ion ent her for'), 1, {
        words: 40,
        lang: 'en',
      }),
      L('tri-en-2', 'English triplets II', 'tio nth hat thi ere ver all', ng('tio nth hat thi ere ver all'), 1, {
        words: 40,
        lang: 'en',
      }),
      L('tri-de', 'German triplets I', 'ich ein der sch die und cht', ng('ich ein der sch die und cht'), 1, {
        words: 40,
        lang: 'de',
      }),
      L('tri-de-2', 'German triplets II', 'ung gen end ten ver ach', ng('ung gen end ten ver ach'), 1, {
        words: 40,
        lang: 'de',
      }),
    ],
  },
  {
    id: 'affixes',
    title: 'Word parts',
    summary: 'Common beginnings and endings. Learn them once and every long word gets faster.',
    lessons: [
      L('end-en', 'English endings', 'ing tion ed ly er ment ness', ng('ing tion ed ly er ment ness'), 1, {
        words: 40,
        lang: 'en',
      }),
      L('start-en', 'English prefixes', 'un re pre dis con com', ng('un re pre dis con com'), 1, {
        words: 36,
        lang: 'en',
      }),
      L('end-de', 'German endings', 'ung heit keit lich isch chen', ng('ung heit keit lich isch chen'), 1, {
        words: 36,
        lang: 'de',
      }),
      L('start-de', 'German prefixes', 'ver be ge ent zer vor', ng('ver be ge ent zer vor'), 1, {
        words: 36,
        lang: 'de',
      }),
    ],
  },
  {
    id: 'movements',
    title: 'Movements',
    summary: 'Same-finger jumps, doubles, rolls and one-hand words, where errors cluster.',
    lessons: [
      L('alternate', 'Hand alternation', 'the also when form such', { kind: 'alternate' }, 1.05),
      L('rolls', 'Rolls', 'er re as io we ou op', ng('er re as io we ou op sa'), 1, { words: 36 }),
      L('same-finger', 'Same-finger pairs', 'ed de ce rt un ny my', ng('ed de ce rt tr un ny my gr br'), 0.85, {
        words: 36,
      }),
      L('doubles', 'Double letters', 'll ee ss oo tt ff mm', ng('ll ee ss oo tt ff mm nn'), 0.95, { words: 36 }),
      L('left-hand', 'Left-hand words', 'were after data best', { kind: 'oneHand', hand: 'L' }, 0.85),
      L('right-hand', 'Right-hand words', 'you only him look', { kind: 'oneHand', hand: 'R' }, 0.85),
    ],
  },
  {
    id: 'shift',
    title: 'Shift technique',
    summary: 'Hold Shift with the pinky of the other hand. Left-hand letters take Right Shift.',
    lessons: [
      L('shift-right', 'Right Shift', 'Q W E R T A S D F G Z X C V B', { kind: 'capitals', hand: 'L' }, 0.8, SHIFT),
      L('shift-left', 'Left Shift', 'Y U I O P H J K L N M', { kind: 'capitals', hand: 'R' }, 0.8, SHIFT),
      L(
        'shift-mixed',
        'Both sides',
        'Names, nouns and sentence starts',
        { kind: 'capitals', hand: 'both' },
        0.85,
        SHIFT,
      ),
      L('shift-caps', 'All caps', 'NASA HTML USB PDF', snip('acronyms'), 0.7, SHIFT),
      L('shift-camel', 'camelCase', 'getUserName iPhone JavaScript', snip('camel'), 0.6, { ...SHIFT, words: 24 }),
    ],
  },
  {
    id: 'numbers',
    title: 'Number row',
    summary: 'Reach up from the home row and come straight back. Left hand 1-5, right hand 6-0.',
    lessons: [
      L('num-left', 'Left hand digits', '1 2 3 4 5', { kind: 'digits', chars: '12345' }, 0.55),
      L('num-right', 'Right hand digits', '6 7 8 9 0', { kind: 'digits', chars: '67890' }, 0.55),
      L('num-all', 'All digits', '0-9', { kind: 'digits', chars: '1234567890' }, 0.6),
      L('num-text', 'Numbers in text', 'room 12 at 9 with 250', { kind: 'numbersInText' }, 0.75, { words: 36 }),
      L('num-formats', 'Dates and times', '2025-03-14 13:45 42%', { kind: 'numberFormats', style: 'mixed' }, 0.55, {
        ...SHIFT,
        words: 24,
      }),
      L('num-long', 'Long numbers', '+49 151 2345 6789', { kind: 'numberFormats', style: 'long' }, 0.55, {
        ...SHIFT,
        words: 24,
      }),
      L('num-money', 'Prices and amounts', '$19.99 1,250.00 -3.5%', { kind: 'numberFormats', style: 'money' }, 0.5, {
        ...SHIFT,
        words: 24,
      }),
    ],
  },
  {
    id: 'symbols',
    title: 'Symbols',
    summary: 'Shifted number row and the pinky columns, finger by finger, then real-world use.',
    lessons: [
      L('sym-left', 'Left-hand symbols', '! @ # $ %', { kind: 'symbols', chars: '!@#$%' }, 0.45, SYM),
      L('sym-right', 'Right-hand symbols', '^ & * ( )', { kind: 'symbols', chars: '^&*()' }, 0.45, SYM),
      L(
        'sym-pinky',
        'Right pinky column',
        "0 ) - _ = + [ ] ; ' /",
        { kind: 'symbols', chars: ")-_=+0[];'/" },
        0.45,
        SYM,
      ),
      L('sym-left-pinky', 'Left pinky column', '` ~ 1 ! q a z', { kind: 'symbols', chars: '`~!1' }, 0.45, SYM),
      L('sym-reach', 'Far right reach', '[ ] { } \\ | " :', { kind: 'symbols', chars: '[]{}\\|":' }, 0.4, SYM),
      L('sym-brackets', 'Brackets and quotes', '( ) [ ] { } < > " \'', snip('brackets'), 0.45, { ...SYM, words: 20 }),
      L('sym-operators', 'Operators', '+ - * / = < > %', snip('operators'), 0.45, { ...SYM, words: 20 }),
      L('sym-punct', 'Punctuation', ", . ; : ? ! '", snip('punctuation'), 0.75, SHIFT),
      L('sym-paths', 'Paths and URLs', '/usr/local ~/.config https://', snip('paths'), 0.4, { ...SYM, words: 16 }),
      L('sym-web', 'Email and handles', 'ada@mail.com @user #tag', snip('web'), 0.45, { ...SYM, words: 18 }),
      L('sym-code', 'Code I', 'if (x > 0) { y = x * 2; }', snip('code'), 0.45, { ...SYM, words: 14 }),
      L('sym-code2', 'Code II', 'const f = (a) => a?.b ?? [];', snip('code2'), 0.4, { ...SYM, words: 14 }),
      L('sym-shell', 'Shell', 'git commit -m "fix" && ls -la', snip('shell'), 0.4, { ...SYM, words: 14 }),
    ],
  },
  {
    id: 'speed',
    title: 'Speed',
    summary: 'With accuracy in place, push past comfortable on real words and text.',
    lessons: [
      L('common', 'Most common words', 'the of and to in is it you that', { kind: 'commonWords', lang: 'en' }, 1.15, {
        words: 40,
      }),
      L('common-de', 'Häufigste Wörter', 'der die und in den von zu das', { kind: 'commonWords', lang: 'de' }, 1.1, {
        words: 40,
      }),
      L('sprint', 'Sprint', 'Fifteen short words, flat out', { kind: 'commonWords' }, 1.3, { words: 15, accuracy: 95 }),
      L('burst', 'Bursts', 'One short phrase, repeated faster', { kind: 'burst' }, 1.25, { words: 24, accuracy: 95 }),
      L('sentences', 'Real sentences', 'Capitals and punctuation', { kind: 'sentences' }, 1, { ...SHIFT, words: 40 }),
      L(
        'sentences-num',
        'Sentences with numbers',
        'Capitals, punctuation and numbers',
        { kind: 'sentences', numbers: true },
        0.95,
        { ...SHIFT, words: 40 },
      ),
      L('endurance', 'Endurance', '120 words without letting the pace drop', { kind: 'sentences' }, 0.95, {
        ...SHIFT,
        words: 120,
      }),
    ],
  },
]

export const LESSONS: Lesson[] = UNITS.flatMap((u) => u.lessons)

export function lessonById(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id)
}

export function nextLesson(id: string): Lesson | undefined {
  const i = LESSONS.findIndex((l) => l.id === id)
  return i >= 0 ? LESSONS[i + 1] : undefined
}

// ---------- Pace and progress ----------

export interface LessonProgress {
  runs: number
  bestWpm: number
  bestAccuracy: number
  // highest pace this lesson was passed at; 0 if never
  passedPace: number
}

export interface CourseProgress {
  // where the pace stops climbing
  goalWpm: number
  // current working speed; every lesson target is scaled from it
  pace: number
  // runs in a row that were accurate but under the target
  slowStreak: number
  lessons: Record<string, LessonProgress>
}

export const GOALS = [40, 50, 60, 70, 80, 100, 120]
export const MIN_PACE = 15
// Slow runs in a row before the pace eases off, so it never stays out of reach.
const EASE_AFTER = 3

export function emptyCourse(pace = 25): CourseProgress {
  return { goalWpm: 60, pace, slowStreak: 0, lessons: {} }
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

// A pass raises the pace by 1 wpm, or 2 when the target was beaten clearly.
// Accurate but slow runs ease it down after a few in a row. A run that missed
// on accuracy leaves the pace alone: the fix there is slowing down, not a lower target.
export function recordRun(course: CourseProgress, lesson: Lesson, wpm: number, accuracy: number): CourseProgress {
  const p = course.lessons[lesson.id] ?? { runs: 0, bestWpm: 0, bestAccuracy: 0, passedPace: 0 }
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
    lessons: {
      ...course.lessons,
      [lesson.id]: {
        runs: p.runs + 1,
        bestWpm: Math.max(p.bestWpm, wpm),
        bestAccuracy: Math.max(p.bestAccuracy, accuracy),
        passedPace: ok ? Math.max(p.passedPace, course.pace) : p.passedPace,
      },
    },
  }
}

export type LessonState = 'new' | 'passed' | 'mastered'

export function lessonState(course: CourseProgress, id: string): LessonState {
  const pp = course.lessons[id]?.passedPace ?? 0
  if (pp >= course.goalWpm) return 'mastered'
  return pp > 0 ? 'passed' : 'new'
}

export function isPassed(course: CourseProgress, id: string): boolean {
  return lessonState(course, id) !== 'new'
}

// The first lesson never passed. Once the whole path is done, the lesson
// passed at the lowest pace, so speed rounds revisit the slowest material first.
export function upNext(course: CourseProgress): Lesson | undefined {
  const fresh = LESSONS.find((l) => !isPassed(course, l.id))
  if (fresh) return fresh
  const open = LESSONS.filter((l) => lessonState(course, l.id) !== 'mastered')
  return open.sort((a, b) => course.lessons[a.id].passedPace - course.lessons[b.id].passedPace)[0]
}

// Old saves stored passes as passedGoal and had no pace yet.
export function migrateCourse(raw: unknown, recentWpm: number[]): CourseProgress {
  const c = (raw ?? {}) as Partial<CourseProgress> & {
    lessons?: Record<string, Partial<LessonProgress> & { passedGoal?: number }>
  }
  const base = emptyCourse(baselinePace(recentWpm))
  const goal = c.goalWpm ?? base.goalWpm
  const lessons: Record<string, LessonProgress> = {}
  for (const [id, l] of Object.entries(c.lessons ?? {})) {
    lessons[id] = {
      runs: l.runs ?? 0,
      bestWpm: l.bestWpm ?? 0,
      bestAccuracy: l.bestAccuracy ?? 0,
      passedPace: l.passedPace ?? (l.passedGoal ? Math.min(l.passedGoal, l.bestWpm ?? l.passedGoal) : 0),
    }
  }
  return {
    goalWpm: goal,
    pace: clampPace(c.pace ?? base.pace, goal),
    slowStreak: c.slowStreak ?? 0,
    lessons,
  }
}
