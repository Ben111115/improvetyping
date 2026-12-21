import type { Keystroke } from '../types'
import { shiftOk, type ShiftState } from './keyboard'

export interface SessionState {
  target: string
  typed: string
  strokes: Keystroke[]
  startTime: number | null
  lastTime: number | null
  endTime: number | null
  // true while the cursor sits on a wrong key in stop-on-error mode
  blocked: boolean
  // Positions typed with the right char but the wrong Shift key.
  shiftMiss: number[]
}

export interface SessionOptions {
  stopOnError: boolean
  allowBackspace: boolean
  oppositeShift?: boolean
}

export function createSession(target: string): SessionState {
  return {
    target,
    typed: '',
    strokes: [],
    startTime: null,
    lastTime: null,
    endTime: null,
    blocked: false,
    shiftMiss: [],
  }
}

export function isFinished(s: SessionState): boolean {
  return s.endTime !== null
}

// shift is undefined when the input source cannot tell which Shift was held.
export function typeChar(
  s: SessionState,
  ch: string,
  now: number,
  opts: SessionOptions,
  shift?: ShiftState,
): SessionState {
  if (isFinished(s)) return s
  const pos = s.typed.length
  const expected = s.target[pos]
  if (expected === undefined) return s

  const prev = pos > 0 ? s.target[pos - 1] : null
  const next = s.target[pos + 1] ?? null
  const badShift =
    ch === expected && opts.oppositeShift === true && shift !== undefined && !shiftOk(expected, shift, prev, next)
  const correct = ch === expected && !badShift
  const stroke: Keystroke = {
    expected,
    typed: ch,
    correct,
    latency: s.lastTime === null ? null : now - s.lastTime,
    prev,
    prev2: pos > 1 ? s.target[pos - 2] : null,
    next,
  }
  if (shift !== undefined) stroke.shift = shift
  const startTime = s.startTime ?? now
  const strokes = [...s.strokes, stroke]

  if (!correct && opts.stopOnError) {
    return { ...s, strokes, startTime, lastTime: now, blocked: true }
  }

  const typed = s.typed + ch
  const done = typed.length === s.target.length
  return {
    ...s,
    typed,
    strokes,
    startTime,
    lastTime: now,
    blocked: false,
    shiftMiss: badShift ? [...s.shiftMiss, pos] : s.shiftMiss,
    endTime: done ? now : null,
  }
}

export function backspace(s: SessionState, opts: SessionOptions): SessionState {
  if (isFinished(s) || !opts.allowBackspace || opts.stopOnError) return s
  if (s.typed.length === 0) return s
  const typed = s.typed.slice(0, -1)
  return { ...s, typed, shiftMiss: s.shiftMiss.filter((i) => i < typed.length) }
}

export function finish(s: SessionState, now: number): SessionState {
  if (isFinished(s)) return s
  return { ...s, endTime: now }
}

export function extendTarget(s: SessionState, more: string): SessionState {
  return { ...s, target: s.target + ' ' + more }
}
