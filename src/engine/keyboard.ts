// Keyboard layouts: physical key geometry, the characters on each layer and
// the standard touch-typing finger assignment. The OS turns key presses into
// characters; the app's layout only has to know where each character lives,
// for finger hints, the Shift rule, the guide, the heatmap and lesson order.

export type Hand = 'L' | 'R'
export type Finger = 'pinky' | 'ring' | 'middle' | 'index'
export type LayoutId = 'mine' | 'us' | 'de'
export type Layer = 'base' | 'shift' | 'altgr' | 'altgrShift'

export interface KeyDef {
  // characters per layer; '' when the layer has none
  base: string
  shift: string
  altgr: string
  altgrShift: string
  x: number
  y: number
  // row and column on the physical keyboard
  row: number
  col: number
  hand: Hand
  finger: Finger
}

export interface Layout {
  id: LayoutId
  name: string
  short: string
  description: string
  // ISO boards have the extra key left of the bottom-row letters
  iso: boolean
  rows: KeyDef[][]
}

interface RowSpec {
  offset: number
  base: string
  shift: string
  // ' ' marks keys without an AltGr character
  altgr?: string
  fingers: string
  // column where the right hand starts
  rightStart: number
}

const FINGER_NAMES: Record<string, Finger> = { p: 'pinky', r: 'ring', m: 'middle', i: 'index' }

function build(specs: RowSpec[]): KeyDef[][] {
  return specs.map((r, y) =>
    [...r.base].map((base, c) => {
      const ag = r.altgr?.[c] ?? ' '
      const altgr = ag === ' ' ? '' : ag
      const upper = altgr.toUpperCase()
      return {
        base,
        shift: r.shift[c] ?? '',
        altgr,
        altgrShift: upper !== altgr ? upper : '',
        x: r.offset + c,
        y,
        row: y,
        col: c,
        hand: c < r.rightStart ? 'L' : 'R',
        finger: FINGER_NAMES[r.fingers[c]],
      }
    }),
  )
}

const US_ROWS: RowSpec[] = [
  { offset: 0, base: '`1234567890-=', shift: '~!@#$%^&*()_+', fingers: 'pprmiiiimrppp', rightStart: 6 },
  { offset: 1.5, base: 'qwertyuiop[]\\', shift: 'QWERTYUIOP{}|', fingers: 'prmiiiimrpppp', rightStart: 5 },
  { offset: 1.75, base: "asdfghjkl;'", shift: 'ASDFGHJKL:"', fingers: 'prmiiiimrpp', rightStart: 5 },
  { offset: 2.25, base: 'zxcvbnm,./', shift: 'ZXCVBNM<>?', fingers: 'prmiiiimrp', rightStart: 5 },
]

// US QWERTY with umlauts on AltGr + a / o / u.
const MINE_ROWS: RowSpec[] = US_ROWS.map((r, i) =>
  i === 1 ? { ...r, altgr: '      ü ö    ' } : i === 2 ? { ...r, altgr: 'ä          ' } : r,
)

const DE_ROWS: RowSpec[] = [
  {
    offset: 0,
    base: '^1234567890ß´',
    shift: '°!"§$%&/()=?`',
    altgr: '  ²³   {[]}\\ ',
    fingers: 'pprmiiiimrppp',
    rightStart: 6,
  },
  {
    offset: 1.5,
    base: 'qwertzuiopü+',
    shift: 'QWERTZUIOPÜ*',
    altgr: '@ €        ~',
    fingers: 'prmiiiimrppp',
    rightStart: 5,
  },
  { offset: 1.75, base: 'asdfghjklöä#', shift: "ASDFGHJKLÖÄ'", fingers: 'prmiiiimrppp', rightStart: 5 },
  {
    offset: 1.25,
    base: '<yxcvbnm,.-',
    shift: '>YXCVBNM;:_',
    altgr: '|      µ   ',
    fingers: 'pprmiiiimrp',
    rightStart: 6,
  },
]

export const LAYOUTS: Record<LayoutId, Layout> = {
  mine: {
    id: 'mine',
    name: 'My layout',
    short: 'Mine',
    description: 'US QWERTY, umlauts on AltGr + A / O / U',
    iso: false,
    rows: build(MINE_ROWS),
  },
  us: {
    id: 'us',
    name: 'US QWERTY',
    short: 'US',
    description: 'Standard US keyboard',
    iso: false,
    rows: build(US_ROWS),
  },
  de: {
    id: 'de',
    name: 'Deutsch QWERTZ',
    short: 'DE',
    description: 'Standard German keyboard with ä ö ü ß keys',
    iso: true,
    rows: build(DE_ROWS),
  },
}

// Dead keys produce no character on their own; lessons never ask for them.
const DEAD = new Set(['^', '´', '`'])

interface Lookup {
  key: KeyDef
  layer: Layer
}

function index(layout: Layout): Map<string, Lookup> {
  const m = new Map<string, Lookup>()
  for (const key of layout.rows.flat()) {
    for (const layer of ['altgrShift', 'altgr', 'shift', 'base'] as Layer[]) {
      const ch = key[layer]
      if (ch && !(layout.id === 'de' && DEAD.has(ch))) m.set(ch, { key, layer })
    }
  }
  return m
}

const INDEX: Record<LayoutId, Map<string, Lookup>> = {
  mine: index(LAYOUTS.mine),
  us: index(LAYOUTS.us),
  de: index(LAYOUTS.de),
}

let active: LayoutId = 'mine'

// The layout every lookup uses. Set from the settings before rendering.
export function setLayout(id: LayoutId): void {
  active = LAYOUTS[id] ? id : 'mine'
}

export function activeLayout(): Layout {
  return LAYOUTS[active]
}

function lookup(ch: string): Lookup | undefined {
  return INDEX[active].get(ch)
}

export function keyPos(ch: string): KeyDef | undefined {
  return lookup(ch)?.key
}

export function layerOf(ch: string): Layer | undefined {
  return lookup(ch)?.layer
}

export function canType(ch: string): boolean {
  return ch === ' ' || lookup(ch) !== undefined
}

export function canTypeAll(text: string): boolean {
  for (const ch of text) if (!canType(ch)) return false
  return true
}

// Characters lessons may use. AltGr letters (umlauts on US-based layouts) are
// reachable but too awkward to drill, so lessons only use them where they
// have their own keys (German QWERTZ). AltGr symbols on QWERTZ stay in.
export function lessonChar(ch: string): boolean {
  if (!canType(ch)) return false
  if (active !== 'de' && needsAltGr(ch)) return false
  return true
}

export function lessonText(text: string): boolean {
  for (const ch of text) if (!lessonChar(ch)) return false
  return true
}

// The key at a physical position: row 0-3, column counted from the left.
export function keyAt(row: number, col: number): KeyDef | undefined {
  return activeLayout().rows[row]?.[col]
}

function distance(a: KeyDef, b: KeyDef): number {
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

export function needsShift(ch: string): boolean {
  const l = layerOf(ch)
  return l === 'shift' || l === 'altgrShift'
}

export function needsAltGr(ch: string): boolean {
  const l = layerOf(ch)
  return l === 'altgr' || l === 'altgrShift'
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

export function fingerName(p: KeyDef): string {
  return `${HAND_NAMES[p.hand]} ${p.finger}`
}

// e.g. "Right pinky + Left Shift", "Left pinky + AltGr"
export function fingerHint(ch: string): string | null {
  if (ch === ' ') return 'Thumb'
  const p = keyPos(ch)
  if (!p) return null
  const req = requiredShift(ch)
  let hint = fingerName(p)
  if (needsAltGr(ch)) hint += ' + AltGr'
  if (req) hint += ` + ${HAND_NAMES[req]} Shift`
  return hint
}
