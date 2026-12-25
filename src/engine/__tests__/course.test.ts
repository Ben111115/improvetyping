import { describe, expect, it } from 'vitest'
import { buildPath } from '../../course/curriculum'
import { hashId, lessonText, seeded } from '../../course/generate'
import {
  baselinePace,
  emptyCourse,
  isPassed,
  lessonState,
  migrateCourse,
  recordRun,
  targetWpm,
  upNext,
} from '../../course/lessons'
import { fingerHint, lessonText as lessonTextOk, requiredShift, setLayout, shiftOk } from '../keyboard'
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

describe('learning paths', () => {
  const layouts = ['mine', 'us', 'de'] as const

  it('builds over 800 lessons for each language path on every layout', () => {
    for (const layout of layouts) {
      setLayout(layout)
      for (const id of ['en', 'de'] as const) {
        const path = buildPath(id)
        expect(path.lessons.length, `${id} on ${layout}`).toBeGreaterThan(800)
        expect(new Set(path.lessons.map((l) => l.id)).size, `${id} on ${layout} unique ids`).toBe(path.lessons.length)
      }
      expect(buildPath('numsym').lessons.length).toBeGreaterThan(100)
    }
    setLayout('mine')
  })

  it('generates typeable text for every lesson, without umlauts off QWERTZ', () => {
    for (const layout of layouts) {
      setLayout(layout)
      for (const id of ['en', 'de', 'numsym'] as const) {
        for (const lesson of buildPath(id).lessons) {
          const text = lessonText(lesson, seeded(hashId(lesson.id)))
          expect(text.length, `${layout} ${lesson.id}`).toBeGreaterThan(10)
          expect(text, `${layout} ${lesson.id}`).not.toMatch(/undefined|\s\s/)
          expect(lessonTextOk(text), `${layout} ${lesson.id}: ${text.slice(0, 80)}`).toBe(true)
          if (layout !== 'de') expect(text, `${layout} ${lesson.id}`).not.toMatch(/[äöüÄÖÜß]/)
        }
      }
    }
    setLayout('mine')
  })

  it('starts from zero: the first lessons only use the keys introduced so far', () => {
    const path = buildPath('en')
    const first = path.lessons[0]
    expect(first.kind).toBe('intro')
    expect(first.newKeys).toEqual(['f', 'j'])
    expect(lessonText(first, seeded(1))).toMatch(/^[fj ]+$/)
    const third = path.lessons.find((l) => l.id === 'k3-words')!
    expect(lessonText(third, seeded(1))).toMatch(/^[fjdksl ]+$/)
  })

  it('teaches QWERTZ keys in their German positions', () => {
    setLayout('de')
    const path = buildPath('de')
    const keys = path.lessons.filter((l) => l.kind === 'intro' && l.newKeys).flatMap((l) => l.newKeys!)
    expect(keys).toContain('ö')
    expect(keys).toContain('ß')
    expect(path.lessons.find((l) => l.id === 'k8-intro')!.newKeys).toEqual(['t', 'z'])
    setLayout('mine')
  })

  it('passes a lesson only with accuracy and speed at the current pace', () => {
    const path = buildPath('en')
    const l = path.lessons[0]
    let c = emptyCourse(40)
    c = recordRun(c, path, l, 60, 80)
    expect(isPassed(c, path, l.id)).toBe(false)
    expect(c.pace).toBe(40)
    c = recordRun(c, path, l, 60, 99)
    expect(isPassed(c, path, l.id)).toBe(true)
    expect(c.pace).toBe(42)
    expect(upNext(c, path)?.id).toBe(path.lessons[1].id)
  })

  it('climbs the pace with passes, caps it at the goal and eases off after slow runs', () => {
    const path = buildPath('en')
    const l = path.lessons[10]
    let c = { ...emptyCourse(40), goalWpm: 45 }
    for (let i = 0; i < 10; i++) c = recordRun(c, path, l, targetWpm(l, c.pace), 98)
    expect(c.pace).toBe(45)
    expect(lessonState(c, path, l.id)).toBe('mastered')
    const slow = targetWpm(l, c.pace) - 3
    for (let i = 0; i < 3; i++) c = recordRun(c, path, l, slow, 98)
    expect(c.pace).toBe(43)
    for (let i = 0; i < 5; i++) c = recordRun(c, path, l, 10, 80)
    expect(c.pace).toBe(43)
  })

  it('lets touch typists skip the key lessons and keeps their progress shared', () => {
    const full = buildPath('en')
    const skip = buildPath('en', true)
    expect(skip.lessons[0].id).toBe('shift-L-intro')
    expect(skip.lessons[0].n).toBe(1)
    expect(skip.track).toBe(full.track)
    expect(skip.lessons.length).toBeGreaterThan(750)
  })

  it('marks a lesson mastered once it was typed at the goal speed, even at a low pace', () => {
    const path = buildPath('en')
    const l = path.lessons[20]
    let c = { ...emptyCourse(20), goalWpm: 60 }
    c = recordRun(c, path, l, targetWpm(l, 60) - 1, 99)
    expect(lessonState(c, path, l.id)).toBe('passed')
    c = recordRun(c, path, l, targetWpm(l, 60) + 5, 80)
    expect(lessonState(c, path, l.id)).toBe('passed')
    c = recordRun(c, path, l, targetWpm(l, 60), 99)
    expect(lessonState(c, path, l.id)).toBe('mastered')
  })

  it('starts the pace below recent speed and keeps pace on migration', () => {
    expect(baselinePace([])).toBe(25)
    expect(baselinePace([60, 70])).toBe(55)
    const c = migrateCourse({ goalWpm: 100, pace: 50, lessons: { home: {} } }, [50])
    expect(c.pace).toBe(50)
    expect(c.goalWpm).toBe(100)
    expect(c.tracks).toEqual({})
  })
})
