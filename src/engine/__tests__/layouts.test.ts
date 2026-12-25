import { afterEach, describe, expect, it } from 'vitest'
import { canType, fingerHint, keyPos, needsAltGr, requiredShift, setLayout } from '../keyboard'

afterEach(() => setLayout('mine'))

describe('layouts', () => {
  it('my layout: US with umlauts on AltGr', () => {
    setLayout('mine')
    expect(keyPos('ä')).toBe(keyPos('a'))
    expect(keyPos('ö')).toBe(keyPos('o'))
    expect(needsAltGr('ü')).toBe(true)
    expect(requiredShift('Ü')).toBe('L')
    expect(canType('ß')).toBe(false)
    expect(fingerHint(')')).toBe('Right pinky + Left Shift')
  })

  it('US has no umlauts', () => {
    setLayout('us')
    expect(canType('ä')).toBe(false)
    expect(canType('@')).toBe(true)
  })

  it('German QWERTZ positions', () => {
    setLayout('de')
    expect(keyPos('z')?.row).toBe(1)
    expect(keyPos('y')?.row).toBe(3)
    expect(keyPos('ö')?.finger).toBe('pinky')
    expect(keyPos('ö')?.hand).toBe('R')
    expect(keyPos('ä')?.col).toBe(10)
    expect(keyPos('ß')?.row).toBe(0)
    expect(requiredShift('/')).toBe('L')
    expect(requiredShift('"')).toBe('R')
    expect(fingerHint('@')).toBe('Left pinky + AltGr')
    expect(fingerHint('{')).toBe('Right index + AltGr')
    expect(fingerHint('\\')).toBe('Right pinky + AltGr')
    expect(keyPos('€')?.base).toBe('e')
    expect(keyPos('|')?.base).toBe('<')
    expect(keyPos('-')?.finger).toBe('pinky')
    expect(canType('^')).toBe(false)
    expect(canType('´')).toBe(false)
    expect(keyPos(';')?.base).toBe(',')
  })
})
