import { describe, expect, it } from 'vitest'
import { lessonText } from '../../course/generate'
import { LESSONS, emptyCourse, isPassed, lessonById, recordRun, upNext } from '../../course/lessons'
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

  it('passes a lesson only with accuracy and speed, per goal', () => {
    const home = lessonById('home')!
    let c = emptyCourse()
    c = recordRun(c, home, 60, 90)
    expect(isPassed(c, 'home')).toBe(false)
    c = recordRun(c, home, 60, 99)
    expect(isPassed(c, 'home')).toBe(true)
    expect(upNext(c)?.id).toBe('top')
    expect(isPassed({ ...c, goalWpm: 80 }, 'home')).toBe(false)
  })
})
