import { describe, expect, it } from 'vitest'
import { areNeighbors, errorKind, transition } from '../keyboard'
import { drillTargets, errorKindsFrom, transitionStatsFrom, trigramStatsFrom } from '../metrics'
import { createSession, typeChar } from '../session'

function typeAll(text: string, input: string) {
  let s = createSession(text)
  let t = 0
  for (const ch of input) s = typeChar(s, ch, (t += 100), { stopOnError: false, allowBackspace: true })
  return s
}

describe('keyboard geometry', () => {
  it('classifies transitions', () => {
    expect(transition('t', 'h')).toBe('alternate')
    expect(transition('a', 's')).toBe('neighbor')
    expect(transition('e', 'r')).toBe('neighbor')
    expect(transition('e', 'd')).toBe('same-finger')
    expect(transition('r', 't')).toBe('same-finger')
    expect(transition('u', 'n')).toBe('same-finger')
    expect(transition('w', 'b')).toBe('same-hand')
    expect(transition('l', 'l')).toBe('repeat')
    expect(transition('T', 'h')).toBe('alternate')
    expect(transition('ä', 's')).toBe('neighbor')
    expect(transition(' ', 'a')).toBeNull()
  })

  it('detects neighbouring keys', () => {
    expect(areNeighbors('f', 'g')).toBe(true)
    expect(areNeighbors('f', 'r')).toBe(true)
    expect(areNeighbors('f', 'k')).toBe(false)
  })

  it('classifies error kinds', () => {
    expect(errorKind('e', 'h', 'h')).toBe('swap')
    expect(errorKind('A', 'a', 'b')).toBe('case')
    expect(errorKind('f', 'g', 'x')).toBe('neighbor')
    expect(errorKind('f', 'p', 'x')).toBe('other')
  })
})

describe('sequence stats', () => {
  it('records the swapped letter in "teh"', () => {
    const s = typeAll('the', 'teh')
    expect(errorKindsFrom(s.strokes)).toEqual({ swap: 2 })
  })

  it('collects trigram and transition stats', () => {
    const s = typeAll('asdf', 'asdg')
    expect(trigramStatsFrom(s.strokes).sdf.errors).toBe(1)
    expect(transitionStatsFrom(s.strokes).neighbor.attempts).toBe(3)
  })

  it('drills sequences before single keys', () => {
    const stat = (errors: number) => ({ attempts: 10, errors, totalLatency: 1000, latencyCount: 10 })
    const targets = drillTargets(
      { a: stat(1), s: stat(2), d: stat(0) },
      { as: stat(4), sd: stat(3), df: stat(0) },
      { asd: stat(5) },
    )
    expect(targets[0]).toBe('asd')
    expect(targets).toContain('as')
    expect(targets.indexOf('s')).toBeGreaterThan(targets.indexOf('as'))
  })
})
