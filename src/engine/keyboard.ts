// US QWERTY geometry and standard touch-typing finger assignment.
// Umlauts use the position of their AltGr base key (a, o, u).

export type Hand = 'L' | 'R'
export type Finger = 'pinky' | 'ring' | 'middle' | 'index'

interface KeyPos {
  x: number
  y: number
  hand: Hand
  finger: Finger
}

const ROWS: { keys: string; shifted: string; offset: number }[] = [
  { keys: '`1234567890-=', shifted: '~!@#$%^&*()_+', offset: 0 },
  { keys: 'qwertyuiop[]\\', shifted: 'QWERTYUIOP{}|', offset: 1.5 },
  { keys: "asdfghjkl;'", shifted: 'ASDFGHJKL:"', offset: 1.75 },
  { keys: 'zxcvbnm,./', shifted: 'ZXCVBNM<>?', offset: 2.25 },
]

// Finger per column for each row, left to right.
const FINGERS: string[] = [
  'pprmiiiimrppp', // `1234567890-=
  'prmiiiimrpppp', // qwertyuiop[]\
  'prmiiiimrpp', // asdfghjkl;'
  'prmiiiimrp', // zxcvbnm,./
]
// Column where the right hand starts in each row.
const RIGHT_START = [6, 5, 5, 5]

const FINGER_NAMES: Record<string, Finger> = { p: 'pinky', r: 'ring', m: 'middle', i: 'index' }

const POS = new Map<string, KeyPos>()
ROWS.forEach((row, y) => {
  for (let c = 0; c < row.keys.length; c++) {
    const pos: KeyPos = {
      x: row.offset + c,
      y,
      hand: c < RIGHT_START[y] ? 'L' : 'R',
      finger: FINGER_NAMES[FINGERS[y][c]],
    }
    POS.set(row.keys[c], pos)
    POS.set(row.shifted[c], pos)
  }
})
for (const [u, base] of [
  ['ä', 'a'],
  ['ö', 'o'],
  ['ü', 'u'],
]) {
  POS.set(u, POS.get(base)!)
  POS.set(u.toUpperCase(), POS.get(base)!)
}

export function keyPos(ch: string): KeyPos | undefined {
  return POS.get(ch)
}

function distance(a: KeyPos, b: KeyPos): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

// Directly adjacent keys, including the diagonal neighbours on staggered rows.
const NEIGHBOR_DIST = 1.6

export function areNeighbors(a: string, b: string): boolean {
  const pa = keyPos(a)
  const pb = keyPos(b)
  if (!pa || !pb || pa === pb) return false
  return distance(pa, pb) <= NEIGHBOR_DIST
}

export type Transition = 'repeat' | 'same-finger' | 'neighbor' | 'same-hand' | 'alternate'

export const TRANSITION_LABELS: Record<Transition, string> = {
  repeat: 'Same key twice',
  'same-finger': 'Same finger, different key',
  neighbor: 'Neighbouring keys, same hand',
  'same-hand': 'Same hand, keys apart',
  alternate: 'Hand alternation',
}

export function transition(from: string, to: string): Transition | null {
  const a = keyPos(from)
  const b = keyPos(to)
  if (!a || !b) return null
  if (a === b) return 'repeat'
  if (a.hand !== b.hand) return 'alternate'
  if (a.finger === b.finger) return 'same-finger'
  if (distance(a, b) <= NEIGHBOR_DIST) return 'neighbor'
  return 'same-hand'
}

export type ErrorKind = 'swap' | 'neighbor' | 'case' | 'shift' | 'other'

export const ERROR_LABELS: Record<ErrorKind, string> = {
  swap: 'Swapped order (typed the next letter too early)',
  neighbor: 'Hit a neighbouring key',
  case: 'Wrong case (Shift)',
  shift: 'Same-hand Shift (use the opposite pinky)',
  other: 'Other',
}

// afterSwap: the previous keystroke was the first half of a swap, so typing the
// skipped letter now ("teh": the "h") is the second half of it.
export function errorKind(
  expected: string,
  typed: string,
  next: string | null,
  prev: string | null = null,
  afterSwap = false,
): ErrorKind {
  // Right character, wrong technique: only the opposite-Shift rule marks these.
  if (typed === expected) return 'shift'
  if (next !== null && typed === next) return 'swap'
  if (afterSwap && typed === prev) return 'swap'
  if (typed.toLowerCase() === expected.toLowerCase()) return 'case'
  if (areNeighbors(expected, typed)) return 'neighbor'
  return 'other'
}

// ---------- Shift technique ----------

// Which Shift keys were held when a character arrived.
export type ShiftState = 'L' | 'R' | 'both' | 'none'

const SHIFTED = new Set(ROWS.flatMap((r) => [...r.shifted]))

export function needsShift(ch: string): boolean {
  if (SHIFTED.has(ch)) return true
  return /\p{Lu}/u.test(ch) && keyPos(ch) !== undefined
}

// Touch-typing rule: Shift is pressed with the pinky of the other hand,
// so the typing hand stays on its home position.
export function requiredShift(ch: string): Hand | null {
  if (!needsShift(ch)) return null
  const p = keyPos(ch)
  if (!p) return null
  return p.hand === 'L' ? 'R' : 'L'
}

// prev/next are the neighbouring expected chars. Inside an all-caps run
// (e.g. "NASA") holding one Shift for the whole run is fine.
export function shiftOk(expected: string, shift: ShiftState, prev: string | null, next: string | null): boolean {
  const req = requiredShift(expected)
  if (req === null) return true
  if (shift === 'none') return false
  if (shift === 'both' || shift === req) return true
  const isCap = (c: string | null) => c !== null && /\p{Lu}/u.test(c)
  return /\p{Lu}/u.test(expected) && (isCap(prev) || isCap(next))
}

const HAND_NAMES: Record<Hand, string> = { L: 'Left', R: 'Right' }

// e.g. "Right pinky + Left Shift"
export function fingerHint(ch: string): string | null {
  if (ch === ' ') return 'Thumb'
  const p = keyPos(ch)
  if (!p) return null
  const req = requiredShift(ch)
  const base = `${HAND_NAMES[p.hand]} ${p.finger}`
  return req ? `${base} + ${HAND_NAMES[req]} Shift` : base
}
