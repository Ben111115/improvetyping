import { describe, expect, it } from 'vitest'
import { lessonText } from '../../course/generate'
import {
  LESSONS,
  baselinePace,
  emptyCourse,
  isPassed,
  lessonById,
  lessonState,
  migrateCourse,
  recordRun,
  targetWpm,
  upNext,
} from '../../course/lessons'
import { fingerHint, keyPos, requiredShift, shiftOk } from '../keyboard'
import { correctChars, errorKindsFrom, shiftStatsFrom } from '../metrics'
import { backspace, createSession, typeChar } from '../session'

const rule = { stopOnError: false, allowBackspace: true, oppositeShift: true }

describe('opposite-hand shift', () => {
  it('requires the shift of the other hand', () => {
    expect(requiredShift('A')).toBe('R')
    expect(requiredShift('J')).toBe('L')
    expect(requiredShift(')')).toBe('L')
    expect(requiredShift('+')).toBe('L')
    expect(requiredShift('!')).toBe('R')
    expect(requiredShift('Ä')).toBe('R')
    expect(requiredShift('a')).toBeNull()
    expect(requiredShift('-')).toBeNull()
  })

  it('allows one held shift inside an all-caps run', () => {
    expect(shiftOk('A', 'L', null, 'b')).toBe(false)
    expect(shiftOk('A', 'L', 'N', 'S')).toBe(true)
    expect(shiftOk('A', 'none', null, null)).toBe(false)
    expect(shiftOk('a', 'none', null, null)).toBe(true)
  })

  it('marks a same-hand shift as an error but advances', () => {
    let s = createSession('Ab')
    s = typeChar(s, 'A', 100, rule, 'L')
    expect(s.typed).toBe('A')
    expect(s.shiftMiss).toEqual([0])
    expect(s.strokes[0].correct).toBe(false)
    expect(correctChars(s.target, s.typed, s.shiftMiss)).toBe(0)
    expect(errorKindsFrom(s.strokes)).toEqual({ shift: 1 })
    expect(backspace(s, rule).shiftMiss).toEqual([])
  })

  it('blocks on a wrong shift in stop-on-error mode', () => {
    const s = typeChar(createSession('A'), 'A', 100, { ...rule, stopOnError: true }, 'L')
    expect(s.blocked).toBe(true)
    expect(typeChar(s, 'A', 200, { ...rule, stopOnError: true }, 'R').endTime).toBe(200)
  })

  it('does not check shift when the rule is off or the side is unknown', () => {
    expect(typeChar(createSession('A'), 'A', 1, { ...rule, oppositeShift: false }, 'L').strokes[0].correct).toBe(true)
    expect(typeChar(createSession('A'), 'A', 1, rule).strokes[0].correct).toBe(true)
  })

  it('collects shift stats per required side', () => {
    let s = createSession('Aj')
    s = typeChar(s, 'A', 100, rule, 'R')
    s = typeChar(s, 'j', 200, rule, 'none')
    const st = shiftStatsFrom(s.strokes)
    expect(st.R.attempts).toBe(1)
    expect(st.L).toBeUndefined()
  })

  it('names the finger and shift', () => {
    expect(fingerHint(')')).toBe('Right pinky + Left Shift')
    expect(fingerHint('f')).toBe('Left index')
  })
})

describe('lessons', () => {
  it('generates typeable text for every lesson in every language', () => {
    for (const lesson of LESSONS) {
      for (const lang of ['en', 'de', 'mixed'] as const) {
        const text = lessonText(lesson, lang)
        expect(text.length, lesson.id).toBeGreaterThan(20)
        expect(text, lesson.id).not.toMatch(/undefined|ß|\s\s/)
        for (const ch of text) if (ch !== ' ') expect(keyPos(ch), `${lesson.id}: ${ch}`).toBeDefined()
      }
    }
  })

  it('drills the lesson focus', () => {
    expect(lessonText(lessonById('sym-pinky')!, 'en')).toMatch(/[)\-_=+]/)
    expect(lessonText(lessonById('num-left')!, 'en')).toMatch(/^[1-5 ]+$/)
    const caps = lessonText(lessonById('shift-right')!, 'en').split(' ')
    for (const w of caps) expect(keyPos(w[0])?.hand).toBe('L')
  })

  it('passes a lesson only with accuracy and speed at the current pace', () => {
    const home = lessonById('home')!
    let c = emptyCourse(40)
    c = recordRun(c, home, 60, 90)
    expect(isPassed(c, 'home')).toBe(false)
    expect(c.pace).toBe(40)
    c = recordRun(c, home, 60, 99)
    expect(isPassed(c, 'home')).toBe(true)
    expect(c.pace).toBe(42)
    expect(upNext(c)?.id).not.toBe('home')
  })

  it('climbs the pace with passes, caps it at the goal and eases off after slow runs', () => {
    const l = lessonById('bi-en-1')!
    let c = { ...emptyCourse(40), goalWpm: 45 }
    for (let i = 0; i < 10; i++) c = recordRun(c, l, targetWpm(l, c.pace), 98)
    expect(c.pace).toBe(45)
    expect(lessonState(c, l.id)).toBe('mastered')
    const slow = targetWpm(l, c.pace) - 3
    for (let i = 0; i < 3; i++) c = recordRun(c, l, slow, 98)
    expect(c.pace).toBe(43)
    // Misses on accuracy leave the pace alone.
    for (let i = 0; i < 5; i++) c = recordRun(c, l, 10, 80)
    expect(c.pace).toBe(43)
  })

  it('starts the pace below recent speed and migrates old saves', () => {
    expect(baselinePace([])).toBe(25)
    expect(baselinePace([60, 70])).toBe(55)
    const c = migrateCourse(
      { goalWpm: 100, lessons: { home: { runs: 2, bestWpm: 38, bestAccuracy: 99, passedGoal: 40 } } },
      [50],
    )
    expect(c.pace).toBe(43)
    expect(c.lessons.home.passedPace).toBe(38)
  })

  it('has unique lesson ids', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    expect(LESSONS.length).toBeGreaterThanOrEqual(55)
  })
})
