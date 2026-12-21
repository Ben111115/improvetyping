// The learning path. Order follows a simple progression: reliable letters
// first, then the most frequent letter sequences (where most typing time
// goes), awkward movements, Shift technique, the number row, symbols and
// finally speed work on real text. Every lesson is passed on accuracy first.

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
  | { kind: 'numberFormats' }
  // short tokens mixing these symbols with words and digits
  | { kind: 'symbols'; chars: string }
  | { kind: 'snippets'; set: 'brackets' | 'operators' | 'code' | 'punctuation' }
  // the same short phrase repeated, to build it into one motion
  | { kind: 'burst' }
  | { kind: 'commonWords' }
  | { kind: 'sentences' }

export interface Lesson {
  id: string
  title: string
  // the keys or sequences, shown as the lesson's subtitle
  focus: string
  source: LessonSource
  // goal WPM = user's goal * speed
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

const ACC = 96

export const UNITS: Unit[] = [
  {
    id: 'letters',
    title: 'Letters',
    summary: 'Every letter from its home finger, without looking.',
    lessons: [
      {
        id: 'home',
        title: 'Home row',
        focus: 'a s d f g h j k l',
        source: { kind: 'letters', chars: 'asdfghjkl' },
        speed: 0.8,
        accuracy: 97,
        words: 30,
      },
      {
        id: 'top',
        title: 'Top row',
        focus: 'q w e r t y u i o p',
        source: { kind: 'letters', chars: 'asdfghjklqwertyuiop' },
        speed: 0.8,
        accuracy: 97,
        words: 30,
      },
      {
        id: 'bottom',
        title: 'Bottom row',
        focus: 'z x c v b n m',
        source: { kind: 'letters', chars: 'abcdefghijklmnopqrstuvwxyz' },
        speed: 0.85,
        accuracy: 97,
        words: 30,
      },
      {
        id: 'umlauts',
        title: 'Umlauts',
        focus: 'ä ö ü',
        source: { kind: 'ngrams', grams: ['ä', 'ö', 'ü'] },
        speed: 0.75,
        accuracy: ACC,
        words: 30,
        lang: 'de',
      },
    ],
  },
  {
    id: 'pairs',
    title: 'Frequent pairs',
    summary: 'The letter pairs that make up most of real text. Type each as one motion.',
    lessons: [
      {
        id: 'bi-en-1',
        title: 'English pairs I',
        focus: 'th he in er an re',
        source: { kind: 'ngrams', grams: ['th', 'he', 'in', 'er', 'an', 're'] },
        speed: 1,
        accuracy: ACC,
        words: 36,
        lang: 'en',
      },
      {
        id: 'bi-en-2',
        title: 'English pairs II',
        focus: 'on at en nd ti es or te',
        source: { kind: 'ngrams', grams: ['on', 'at', 'en', 'nd', 'ti', 'es', 'or', 'te'] },
        speed: 1,
        accuracy: ACC,
        words: 40,
        lang: 'en',
      },
      {
        id: 'bi-de-1',
        title: 'German pairs I',
        focus: 'en er ch de ei ie',
        source: { kind: 'ngrams', grams: ['en', 'er', 'ch', 'de', 'ei', 'ie'] },
        speed: 1,
        accuracy: ACC,
        words: 36,
        lang: 'de',
      },
      {
        id: 'bi-de-2',
        title: 'German pairs II',
        focus: 'in te nd ge st un',
        source: { kind: 'ngrams', grams: ['in', 'te', 'nd', 'ge', 'st', 'un'] },
        speed: 1,
        accuracy: ACC,
        words: 36,
        lang: 'de',
      },
    ],
  },
  {
    id: 'triplets',
    title: 'Frequent triplets',
    summary: 'Three-letter chunks. Fast typists type these as a single burst.',
    lessons: [
      {
        id: 'tri-en',
        title: 'English triplets',
        focus: 'the and ing ion ent her for',
        source: { kind: 'ngrams', grams: ['the', 'and', 'ing', 'ion', 'ent', 'her', 'for'] },
        speed: 1,
        accuracy: ACC,
        words: 40,
        lang: 'en',
      },
      {
        id: 'tri-de',
        title: 'German triplets',
        focus: 'ich ein der sch die und cht',
        source: { kind: 'ngrams', grams: ['ich', 'ein', 'der', 'sch', 'die', 'und', 'cht'] },
        speed: 1,
        accuracy: ACC,
        words: 40,
        lang: 'de',
      },
    ],
  },
  {
    id: 'movements',
    title: 'Awkward movements',
    summary: 'Same-finger jumps, doubled letters and one-hand words, where errors cluster.',
    lessons: [
      {
        id: 'same-finger',
        title: 'Same-finger pairs',
        focus: 'ed de ce rt un ny my',
        source: { kind: 'ngrams', grams: ['ed', 'de', 'ce', 'rt', 'tr', 'un', 'ny', 'my', 'gr', 'br'] },
        speed: 0.85,
        accuracy: ACC,
        words: 36,
      },
      {
        id: 'doubles',
        title: 'Double letters',
        focus: 'll ee ss oo tt ff mm',
        source: { kind: 'ngrams', grams: ['ll', 'ee', 'ss', 'oo', 'tt', 'ff', 'mm', 'nn'] },
        speed: 0.95,
        accuracy: ACC,
        words: 36,
      },
      {
        id: 'left-hand',
        title: 'Left-hand words',
        focus: 'were after data best',
        source: { kind: 'oneHand', hand: 'L' },
        speed: 0.85,
        accuracy: ACC,
        words: 30,
      },
      {
        id: 'right-hand',
        title: 'Right-hand words',
        focus: 'you only him look',
        source: { kind: 'oneHand', hand: 'R' },
        speed: 0.85,
        accuracy: ACC,
        words: 30,
      },
    ],
  },
  {
    id: 'shift',
    title: 'Shift technique',
    summary: 'Hold Shift with the pinky of the other hand. Left-hand letters take Right Shift.',
    lessons: [
      {
        id: 'shift-right',
        title: 'Right Shift',
        focus: 'Q W E R T A S D F G Z X C V B',
        source: { kind: 'capitals', hand: 'L' },
        speed: 0.8,
        accuracy: ACC,
        words: 30,
        forceShift: true,
      },
      {
        id: 'shift-left',
        title: 'Left Shift',
        focus: 'Y U I O P H J K L N M',
        source: { kind: 'capitals', hand: 'R' },
        speed: 0.8,
        accuracy: ACC,
        words: 30,
        forceShift: true,
      },
      {
        id: 'shift-mixed',
        title: 'Both sides',
        focus: 'Names, nouns and sentence starts',
        source: { kind: 'capitals', hand: 'both' },
        speed: 0.85,
        accuracy: ACC,
        words: 30,
        forceShift: true,
      },
    ],
  },
  {
    id: 'numbers',
    title: 'Number row',
    summary: 'Reach up from the home row and come straight back. Left hand 1–5, right hand 6–0.',
    lessons: [
      {
        id: 'num-left',
        title: 'Left hand digits',
        focus: '1 2 3 4 5',
        source: { kind: 'digits', chars: '12345' },
        speed: 0.55,
        accuracy: ACC,
        words: 30,
      },
      {
        id: 'num-right',
        title: 'Right hand digits',
        focus: '6 7 8 9 0',
        source: { kind: 'digits', chars: '67890' },
        speed: 0.55,
        accuracy: ACC,
        words: 30,
      },
      {
        id: 'num-all',
        title: 'All digits',
        focus: '0–9',
        source: { kind: 'digits', chars: '1234567890' },
        speed: 0.6,
        accuracy: ACC,
        words: 30,
      },
      {
        id: 'num-formats',
        title: 'Real numbers',
        focus: '19.99 13:45 2025-03-14 42%',
        source: { kind: 'numberFormats' },
        speed: 0.55,
        accuracy: ACC,
        words: 24,
        forceShift: true,
      },
    ],
  },
  {
    id: 'symbols',
    title: 'Symbols',
    summary: 'Shifted number row and the right pinky column, finger by finger.',
    lessons: [
      {
        id: 'sym-left',
        title: 'Left-hand symbols',
        focus: '! @ # $ %',
        source: { kind: 'symbols', chars: '!@#$%' },
        speed: 0.45,
        accuracy: 95,
        words: 24,
        forceShift: true,
      },
      {
        id: 'sym-right',
        title: 'Right-hand symbols',
        focus: '^ & * ( )',
        source: { kind: 'symbols', chars: '^&*()' },
        speed: 0.45,
        accuracy: 95,
        words: 24,
        forceShift: true,
      },
      {
        id: 'sym-pinky',
        title: 'Right pinky column',
        focus: "0 ) - _ = + [ ] ; ' /",
        source: { kind: 'symbols', chars: ")-_=+0[];'/" },
        speed: 0.45,
        accuracy: 95,
        words: 24,
        forceShift: true,
      },
      {
        id: 'sym-brackets',
        title: 'Brackets and quotes',
        focus: '( ) [ ] { } < > " \'',
        source: { kind: 'snippets', set: 'brackets' },
        speed: 0.45,
        accuracy: 95,
        words: 20,
        forceShift: true,
      },
      {
        id: 'sym-operators',
        title: 'Operators',
        focus: '+ - * / = < > %',
        source: { kind: 'snippets', set: 'operators' },
        speed: 0.45,
        accuracy: 95,
        words: 20,
        forceShift: true,
      },
      {
        id: 'sym-punct',
        title: 'Punctuation',
        focus: ", . ; : ? ! '",
        source: { kind: 'snippets', set: 'punctuation' },
        speed: 0.75,
        accuracy: ACC,
        words: 30,
        forceShift: true,
      },
      {
        id: 'sym-code',
        title: 'Code',
        focus: 'if (x > 0) { y = x * 2; }',
        source: { kind: 'snippets', set: 'code' },
        speed: 0.45,
        accuracy: 95,
        words: 14,
        forceShift: true,
      },
    ],
  },
  {
    id: 'speed',
    title: 'Speed',
    summary: 'With accuracy in place, push the pace above your comfortable speed.',
    lessons: [
      {
        id: 'common',
        title: 'Most common words',
        focus: 'the of and to in is it you that',
        source: { kind: 'commonWords' },
        speed: 1.15,
        accuracy: ACC,
        words: 40,
      },
      {
        id: 'burst',
        title: 'Bursts',
        focus: 'One short phrase, repeated faster',
        source: { kind: 'burst' },
        speed: 1.25,
        accuracy: 95,
        words: 24,
      },
      {
        id: 'sentences',
        title: 'Real sentences',
        focus: 'Capitals, punctuation and numbers',
        source: { kind: 'sentences' },
        speed: 1,
        accuracy: ACC,
        words: 40,
        forceShift: true,
      },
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

export function goalWpm(lesson: Lesson, goal: number): number {
  return Math.max(5, Math.round(goal * lesson.speed))
}

export interface LessonProgress {
  runs: number
  bestWpm: number
  bestAccuracy: number
  // highest goal speed this lesson was passed at; 0 if never
  passedGoal: number
}

export interface CourseProgress {
  goalWpm: number
  lessons: Record<string, LessonProgress>
}

export const GOALS = [30, 40, 50, 60, 80, 100]

export function emptyCourse(): CourseProgress {
  return { goalWpm: 40, lessons: {} }
}

export function passes(lesson: Lesson, goal: number, wpm: number, accuracy: number): boolean {
  return accuracy >= lesson.accuracy && wpm >= goalWpm(lesson, goal)
}

export function recordRun(course: CourseProgress, lesson: Lesson, wpm: number, accuracy: number): CourseProgress {
  const p = course.lessons[lesson.id] ?? { runs: 0, bestWpm: 0, bestAccuracy: 0, passedGoal: 0 }
  const ok = passes(lesson, course.goalWpm, wpm, accuracy)
  return {
    ...course,
    lessons: {
      ...course.lessons,
      [lesson.id]: {
        runs: p.runs + 1,
        bestWpm: Math.max(p.bestWpm, wpm),
        bestAccuracy: Math.max(p.bestAccuracy, accuracy),
        passedGoal: ok ? Math.max(p.passedGoal, course.goalWpm) : p.passedGoal,
      },
    },
  }
}

// Passed at the current goal or a higher one.
export function isPassed(course: CourseProgress, id: string): boolean {
  return (course.lessons[id]?.passedGoal ?? 0) >= course.goalWpm
}

// First lesson not yet passed, in path order.
export function upNext(course: CourseProgress): Lesson | undefined {
  return LESSONS.find((l) => !isPassed(course, l.id))
}
