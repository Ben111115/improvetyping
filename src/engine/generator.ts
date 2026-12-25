import { de } from '../data/words-de'
import { en } from '../data/words-en'
import type { Complexity, Language, Rng, Settings } from '../types'
import { applyCase } from './caseTransform'
import { lessonText } from './keyboard'

type Tier = 'easy' | 'medium' | 'hard'
const TIERS: Tier[] = ['easy', 'medium', 'hard']

function tiersFor(c: Complexity): Tier[] {
  switch (c) {
    case 'easy':
      return ['easy']
    case 'medium':
      return ['medium']
    case 'hard':
      return ['hard', 'medium']
    case 'expert':
      return ['hard', 'medium']
  }
}

export function wordPool(lang: Language, tiers: Tier[]): string[] {
  const langs = lang === 'mixed' ? [en, de] : lang === 'en' ? [en] : [de]
  // Only words the current layout can type comfortably (no umlauts on US-based layouts).
  return langs.flatMap((l) => tiers.flatMap((t) => l[t])).filter((w) => lessonText(w) && lessonText(w.toUpperCase()))
}

const PUNCT_AFTER = [',', '.', ';', ':', '!', '?']
const WRAPS: [string, string][] = [
  ['(', ')'],
  ['"', '"'],
  ["'", "'"],
  ['[', ']'],
]

function pick<T>(arr: T[], rng: Rng): T {
  return arr[Math.floor(rng() * arr.length)]
}

function randomNumber(rng: Rng): string {
  const r = rng()
  if (r < 0.4) return String(Math.floor(rng() * 100))
  if (r < 0.7) return String(1900 + Math.floor(rng() * 130))
  if (r < 0.85) return `${Math.floor(rng() * 100)}%`
  return `${Math.floor(rng() * 1000)}.${Math.floor(rng() * 100)}`
}

function decorateExpert(words: string[], rng: Rng): string[] {
  return words.map((w) => {
    const r = rng()
    if (r < 0.12) return randomNumber(rng)
    if (r < 0.27) return w + pick(PUNCT_AFTER, rng)
    if (r < 0.35) {
      const [a, b] = pick(WRAPS, rng)
      return a + w + b
    }
    if (r < 0.4) return w + '-' + pick(['based', 'free', 'like', 'up', 'in'], rng)
    if (r < 0.44) return pick(['#', '@', '$', '&', '*', '+', '='], rng) + w
    return w
  })
}

function countTargets(word: string, targets: string[]): number {
  const w = word.toLowerCase()
  let n = 0
  for (const t of targets) {
    let i = w.indexOf(t)
    while (i !== -1) {
      n++
      i = w.indexOf(t, i + 1)
    }
  }
  return n
}

function weightedPick(pool: string[], weights: number[], total: number, rng: Rng): string {
  let r = rng() * total
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i]
    if (r <= 0) return pool[i]
  }
  return pool[pool.length - 1]
}

function sampleWords(pool: string[], count: number, rng: Rng, targets?: string[]): string[] {
  const out: string[] = []
  if (targets && targets.length > 0) {
    // Words containing weak keys/bigrams are much more likely to be chosen.
    const weights = pool.map((w) => 1 + 6 * countTargets(w, targets))
    const total = weights.reduce((a, b) => a + b, 0)
    for (let i = 0; i < count; i++) {
      let w = weightedPick(pool, weights, total, rng)
      if (out.length > 0 && out[out.length - 1] === w) w = weightedPick(pool, weights, total, rng)
      out.push(w)
    }
    return out
  }
  for (let i = 0; i < count; i++) {
    let w = pick(pool, rng)
    if (out.length > 0 && out[out.length - 1] === w) w = pick(pool, rng)
    out.push(w)
  }
  return out
}

// Wraps a word with a weak digit or symbol, e.g. "data)" or "x+5".
export function symbolToken(sym: string, word: string, rng: Rng): string {
  if (/\d/.test(sym)) return randomNumber(rng).replace(/\d/, sym)
  const r = rng()
  if (r < 0.4) return word + sym
  if (r < 0.7) return sym + word
  return word + sym + String(Math.floor(rng() * 10))
}

const isLetter = (t: string) => /^\p{L}+$/u.test(t)

export function generateText(settings: Settings, count: number, rng: Rng = Math.random, targets?: string[]): string {
  const useTargets = settings.mode === 'weak' && targets && targets.length > 0
  // Weak-key drills draw from every tier so there are enough words containing the targets.
  const tiers = useTargets ? TIERS : tiersFor(settings.complexity)
  const pool = wordPool(settings.language, tiers)
  let words = sampleWords(pool, count, rng, useTargets ? targets : undefined)
  if (settings.complexity === 'expert') words = decorateExpert(words, rng)
  words = applyCase(words, settings.caseMode, rng)
  const symbols = useTargets ? targets.filter((t) => !isLetter(t)) : []
  if (symbols.length > 0) {
    words = words.map((w, i) => (i % 3 === 1 ? symbolToken(pick(symbols, rng), w, rng) : w))
  }
  return words.join(' ')
}
