import { describe, expect, it } from 'vitest'
import { applyCase } from '../caseTransform'
import { generateText } from '../generator'
import {
  accuracy,
  bigramStatsFrom,
  correctChars,
  drillTargets,
  keyStatsFrom,
  mergeStats,
  weakest,
  wpm,
} from '../metrics'
import { backspace, createSession, typeChar } from '../session'
import { setLayout } from '../keyboard'
import { defaultSettings } from '../../storage/store'
import type { Rng } from '../../types'

function seeded(seed: number): Rng {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const free = { stopOnError: false, allowBackspace: true }
const strict = { stopOnError: true, allowBackspace: true }

function typeAll(text: string, input: string, opts = free, step = 100) {
  let s = createSession(text)
  let t = 0
  for (const ch of input) s = typeChar(s, ch, (t += step), opts)
  return s
}

describe('metrics', () => {
  it('computes wpm from 5-char words', () => {
    expect(wpm(50, 60000)).toBe(10)
    expect(wpm(25, 30000)).toBe(10)
    expect(wpm(10, 0)).toBe(0)
  })

  it('counts correct chars and accuracy', () => {
    const s = typeAll('abcd', 'abxd')
    expect(correctChars(s.target, s.typed)).toBe(3)
    expect(accuracy(s.strokes)).toBe(75)
  })

  it('aggregates per-key and bigram stats case-insensitively', () => {
    const s = typeAll('Aa ab', 'aa ab')
    const keys = keyStatsFrom(s.strokes)
    expect(keys.a.attempts).toBe(3)
    expect(keys.a.errors).toBe(1)
    const bi = bigramStatsFrom(s.strokes)
    expect(bi.aa.attempts).toBe(1)
    expect(bi.ab.attempts).toBe(1)
    expect(bi['a ']).toBeUndefined()
  })

  it('decays old stats when merging', () => {
    const merged = mergeStats(
      { a: { attempts: 10, errors: 2, totalLatency: 0, latencyCount: 0 } },
      {
        a: { attempts: 1, errors: 0, totalLatency: 0, latencyCount: 0 },
      },
      0.5,
    )
    expect(merged.a.attempts).toBe(6)
    expect(merged.a.errors).toBe(1)
  })

  it('ranks error-prone keys as weakest', () => {
    const stats = {
      a: { attempts: 20, errors: 0, totalLatency: 2000, latencyCount: 20 },
      q: { attempts: 20, errors: 6, totalLatency: 2000, latencyCount: 14 },
      z: { attempts: 2, errors: 2, totalLatency: 0, latencyCount: 0 },
    }
    const w = weakest(stats, { minAttempts: 5, limit: 2 })
    expect(w[0].key).toBe('q')
    expect(w.map((x) => x.key)).not.toContain('z')
  })

  it('returns no drill targets without enough data', () => {
    expect(drillTargets({}, {})).toEqual([])
  })
})

describe('session', () => {
  it('finishes when the whole target is typed', () => {
    const s = typeAll('hi', 'hi')
    expect(s.endTime).not.toBeNull()
  })

  it('handles umlauts as single characters', () => {
    const s = typeAll('für', 'für')
    expect(accuracy(s.strokes)).toBe(100)
    expect(s.endTime).not.toBeNull()
  })

  it('does not advance on error in stop-on-error mode', () => {
    let s = typeAll('ab', 'x', strict)
    expect(s.typed).toBe('')
    expect(s.blocked).toBe(true)
    s = typeChar(s, 'a', 500, strict)
    expect(s.typed).toBe('a')
    expect(s.blocked).toBe(false)
    expect(accuracy(s.strokes)).toBe(50)
  })

  it('backspace removes a char but keeps the error in accuracy', () => {
    let s = typeAll('ab', 'x')
    s = backspace(s, free)
    expect(s.typed).toBe('')
    s = typeChar(s, 'a', 500, free)
    expect(accuracy(s.strokes)).toBe(50)
  })

  it('ignores backspace when disabled', () => {
    const s = typeAll('ab', 'a')
    expect(backspace(s, { stopOnError: false, allowBackspace: false }).typed).toBe('a')
  })
})

describe('caseTransform', () => {
  const words = ['hello', 'world', 'über']
  const rng = seeded(1)

  it('applies fixed case modes', () => {
    expect(applyCase(words, 'lower', rng)).toEqual(['hello', 'world', 'über'])
    expect(applyCase(words, 'upper', rng)).toEqual(['HELLO', 'WORLD', 'ÜBER'])
    expect(applyCase(words, 'capitalized', rng)).toEqual(['Hello', 'World', 'Über'])
  })

  it('builds sentences with a capital start and end punctuation', () => {
    const out = applyCase(Array(30).fill('word'), 'sentence', seeded(2))
    expect(out[0]).toBe('Word')
    expect(out[out.length - 1]).toMatch(/[.!?]$/)
  })
})

describe('generator', () => {
  it('generates the requested number of words', () => {
    const text = generateText(defaultSettings, 25, seeded(3))
    expect(text.split(' ')).toHaveLength(25)
  })

  it('favours weak keys in weak-key mode', () => {
    const count = (t: string) => (t.match(/[zq]/g) ?? []).length
    const settings = { ...defaultSettings, mode: 'weak' as const }
    const normal = generateText({ ...settings, complexity: 'hard' }, 300, seeded(4))
    const drilled = generateText(settings, 300, seeded(4), ['z', 'q'])
    expect(count(drilled)).toBeGreaterThan(count(normal) * 1.5)
  })

  it('uses umlauts for German only where the layout has them', () => {
    const de = () => generateText({ ...defaultSettings, language: 'de', complexity: 'medium' }, 200, seeded(5))
    expect(de()).not.toMatch(/[äöüß]/)
    setLayout('de')
    expect(de()).toMatch(/[äöü]/)
    setLayout('mine')
  })
})
