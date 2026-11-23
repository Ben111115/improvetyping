import type { Keystroke } from '../types'

export interface SessionState {
  target: string
  typed: string
  strokes: Keystroke[]
  startTime: number | null
  lastTime: number | null
  endTime: number | null
  // true while the cursor sits on a wrong key in stop-on-error mode
  blocked: boolean
}

export interface SessionOptions {
  stopOnError: boolean
  allowBackspace: boolean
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
  }
}

export function isFinished(s: SessionState): boolean {
  return s.endTime !== null
}

export function typeChar(s: SessionState, ch: string, now: number, opts: SessionOptions): SessionState {
  if (isFinished(s)) return s
  const pos = s.typed.length
  const expected = s.target[pos]
  if (expected === undefined) return s

  const correct = ch === expected
  const stroke: Keystroke = {
    expected,
    typed: ch,
    correct,
    latency: s.lastTime === null ? null : now - s.lastTime,
    prev: pos > 0 ? s.target[pos - 1] : null,
    prev2: pos > 1 ? s.target[pos - 2] : null,
    next: s.target[pos + 1] ?? null,
  }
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
    endTime: done ? now : null,
  }
}

export function backspace(s: SessionState, opts: SessionOptions): SessionState {
  if (isFinished(s) || !opts.allowBackspace || opts.stopOnError) return s
  if (s.typed.length === 0) return s
  return { ...s, typed: s.typed.slice(0, -1) }
}

export function finish(s: SessionState, now: number): SessionState {
  if (isFinished(s)) return s
  return { ...s, endTime: now }
}

export function extendTarget(s: SessionState, more: string): SessionState {
  return { ...s, target: s.target + ' ' + more }
}
