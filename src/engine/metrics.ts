import type { KeyStat, Keystroke, StatMap } from '../types'
import { errorKind, requiredShift, transition } from './keyboard'

// Pauses longer than this are treated as breaks, not typing speed.
const MAX_LATENCY_MS = 2000
// Weight of older data each time a new session is merged in.
export const DECAY = 0.95

export function correctChars(target: string, typed: string, shiftMiss: number[] = []): number {
  let n = 0
  for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) n++
  return n - shiftMiss.length
}

export function wpm(chars: number, ms: number): number {
  if (ms <= 0) return 0
  return chars / 5 / (ms / 60000)
}

export function accuracy(strokes: Keystroke[]): number {
  if (strokes.length === 0) return 100
  const ok = strokes.filter((k) => k.correct).length
  return (ok / strokes.length) * 100
}

export function normKey(ch: string): string {
  return ch.toLowerCase()
}

function isLetter(ch: string): boolean {
  return /\p{L}/u.test(ch)
}

function emptyStat(): KeyStat {
  return { attempts: 0, errors: 0, totalLatency: 0, latencyCount: 0 }
}

function record(map: StatMap, key: string, k: Keystroke) {
  const st = (map[key] ??= emptyStat())
  st.attempts++
  if (!k.correct) st.errors++
  if (k.correct && k.latency !== null && k.latency < MAX_LATENCY_MS) {
    st.totalLatency += k.latency
    st.latencyCount++
  }
}

export function keyStatsFrom(strokes: Keystroke[]): StatMap {
  const map: StatMap = {}
  for (const k of strokes) record(map, normKey(k.expected), k)
  return map
}

export function bigramStatsFrom(strokes: Keystroke[]): StatMap {
  const map: StatMap = {}
  for (const k of strokes) {
    if (k.prev === null || !isLetter(k.prev) || !isLetter(k.expected)) continue
    record(map, normKey(k.prev + k.expected), k)
  }
  return map
}

export function trigramStatsFrom(strokes: Keystroke[]): StatMap {
  const map: StatMap = {}
  for (const k of strokes) {
    if (k.prev === null || k.prev2 === null) continue
    if (!isLetter(k.prev2) || !isLetter(k.prev) || !isLetter(k.expected)) continue
    record(map, normKey(k.prev2 + k.prev + k.expected), k)
  }
  return map
}

// Stats per kind of finger movement into the key (same finger, neighbour, ...).
export function transitionStatsFrom(strokes: Keystroke[]): StatMap {
  const map: StatMap = {}
  for (const k of strokes) {
    if (k.prev === null) continue
    const t = transition(k.prev, k.expected)
    if (t) record(map, t, k)
  }
  return map
}

// Stats for shifted chars, keyed by the Shift key that should be used ('L' / 'R').
export function shiftStatsFrom(strokes: Keystroke[]): StatMap {
  const map: StatMap = {}
  for (const k of strokes) {
    if (k.shift === undefined) continue
    const req = requiredShift(k.expected)
    if (req) record(map, req, k)
  }
  return map
}

export type Counts = Record<string, number>

export function errorKindsFrom(strokes: Keystroke[]): Counts {
  const out: Counts = {}
  let lastWasSwap = false
  for (const k of strokes) {
    if (k.correct) {
      lastWasSwap = false
      continue
    }
    const kind = errorKind(k.expected, k.typed, k.next, k.prev, lastWasSwap)
    out[kind] = (out[kind] ?? 0) + 1
    lastWasSwap = kind === 'swap'
  }
  return out
}

export function mergeCounts(old: Counts, add: Counts, decay = DECAY): Counts {
  const out: Counts = {}
  for (const [k, v] of Object.entries(old)) out[k] = v * decay
  for (const [k, v] of Object.entries(add)) out[k] = (out[k] ?? 0) + v
  return out
}

export function mergeStats(old: StatMap, add: StatMap, decay = DECAY): StatMap {
  const out: StatMap = {}
  for (const [k, s] of Object.entries(old)) {
    out[k] = {
      attempts: s.attempts * decay,
      errors: s.errors * decay,
      totalLatency: s.totalLatency * decay,
      latencyCount: s.latencyCount * decay,
    }
  }
  for (const [k, s] of Object.entries(add)) {
    const o = (out[k] ??= emptyStat())
    o.attempts += s.attempts
    o.errors += s.errors
    o.totalLatency += s.totalLatency
    o.latencyCount += s.latencyCount
  }
  return out
}

export function errorRate(s: KeyStat): number {
  return s.attempts > 0 ? s.errors / s.attempts : 0
}

export function avgLatency(s: KeyStat): number | null {
  return s.latencyCount > 0 ? s.totalLatency / s.latencyCount : null
}

export function globalAvgLatency(map: StatMap): number | null {
  let t = 0
  let c = 0
  for (const s of Object.values(map)) {
    t += s.totalLatency
    c += s.latencyCount
  }
  return c > 0 ? t / c : null
}

export interface WeakItem {
  key: string
  score: number
  errorRate: number
  avgLatency: number | null
}

// Score combines error rate with relative slowness: a key that is both
// error-prone and slow ranks highest. The small constant keeps slow but
// accurate keys from scoring zero.
export function weakest(
  map: StatMap,
  opts: { minAttempts: number; limit: number; filter?: (k: string) => boolean },
): WeakItem[] {
  const g = globalAvgLatency(map)
  const items: WeakItem[] = []
  for (const [key, s] of Object.entries(map)) {
    if (s.attempts < opts.minAttempts) continue
    if (opts.filter && !opts.filter(key)) continue
    const er = errorRate(s)
    const lat = avgLatency(s)
    const slowness = g && lat ? lat / g : 1
    items.push({ key, score: (er + 0.03) * slowness, errorRate: er, avgLatency: lat })
  }
  items.sort((a, b) => b.score - a.score)
  return items.slice(0, opts.limit)
}

// Targets for a drill, sequences first since errors usually come from the
// transition between keys rather than a single key. Empty until there is enough data.
export function drillTargets(keyStats: StatMap, bigramStats: StatMap, trigramStats: StatMap = {}): string[] {
  const bigrams = weakest(bigramStats, { minAttempts: 4, limit: 4 })
  const trigrams = weakest(trigramStats, { minAttempts: 3, limit: 2 })
  if (bigrams.length + trigrams.length < 3) return []
  const keys = weakest(keyStats, { minAttempts: 8, limit: 2, filter: isLetter })
  // Digits and symbols are drilled as tokens mixed into the words.
  const symbols = weakest(keyStats, { minAttempts: 6, limit: 2, filter: (k) => k !== ' ' && !isLetter(k) })
  return [...trigrams, ...bigrams, ...keys, ...symbols].map((w) => w.key)
}
