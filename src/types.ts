import type { LayoutId } from './engine/keyboard'

export type Mode = 'words' | 'timed' | 'weak' | 'lesson'
export type Language = 'en' | 'de' | 'mixed'
export type Complexity = 'easy' | 'medium' | 'hard' | 'expert'
export type CaseMode = 'lower' | 'capitalized' | 'upper' | 'mixed' | 'sentence'

export interface Settings {
  mode: Mode
  wordCount: number
  duration: number
  language: Language
  complexity: Complexity
  caseMode: CaseMode
  stopOnError: boolean
  allowBackspace: boolean
  // Count a capital/symbol typed with the same-hand Shift as an error.
  oppositeShift: boolean
  showKeyboard: boolean
  layout: LayoutId
}

export interface Keystroke {
  expected: string
  typed: string
  correct: boolean
  // ms since the previous keystroke; null for the first keystroke of a run
  latency: number | null
  // expected chars around this position, used for sequence stats
  prev: string | null
  prev2: string | null
  next: string | null
  // Shift keys held for this keystroke; absent when unknown.
  shift?: 'L' | 'R' | 'both' | 'none'
}

export interface KeyStat {
  attempts: number
  errors: number
  totalLatency: number
  latencyCount: number
}

export type StatMap = Record<string, KeyStat>

export interface SessionRecord {
  date: number
  mode: Mode
  language: Language
  complexity: Complexity
  caseMode: CaseMode
  wpm: number
  rawWpm: number
  accuracy: number
  chars: number
  errors: number
  durationSec: number
  lessonId?: string
}

export type Rng = () => number
