// Builds the learning paths for the active keyboard layout.
//
// Language paths (English, Deutsch), from zero:
//   1. Keys: two new keys at a time, each step going intro -> drill -> words ->
//      word pairs -> rhythm -> review -> speed check, with checkpoints.
//   2. Capitals and punctuation, one mark at a time.
//   3. Vocabulary: the most frequent words in small bands, with short lessons
//      on frequent word combinations and letter patterns in between. Numbers,
//      movements and symbols are slotted in between the vocabulary blocks.
//   4. Real text and a final mastery stretch.
// The numbers & symbols path goes deep on the number row, number formats,
// the symbols above the numbers, punctuation keys and real-world syntax.

import { activeLayout, fingerName, keyAt, keyPos, lessonChar, type KeyDef } from '../engine/keyboard'
import { gramGroups, langData } from './generate'
import type { Lesson, LessonKind, LessonSource, Path, PathId, PathLang, Section, SnippetSet, Unit } from './lessons'
import { PATHS } from './lessons'

type Draft = Omit<Lesson, 'n' | 'lang'>

interface Opts {
  accuracy?: number
  words?: number
  kind?: LessonKind
  newKeys?: string[]
  fingers?: boolean
  forceShift?: boolean
}

function L(id: string, title: string, focus: string, source: LessonSource, speed: number, o: Opts = {}): Draft {
  return {
    id,
    title,
    focus,
    source,
    speed,
    accuracy: o.accuracy ?? 95,
    words: o.words ?? 30,
    kind: o.kind ?? 'practice',
    newKeys: o.newKeys,
    fingers: o.fingers,
    forceShift: o.forceShift,
  }
}

interface DraftUnit {
  id: string
  title: string
  lessons: Draft[]
}

interface DraftSection {
  id: string
  title: string
  summary: string
  units: DraftUnit[]
}

const show = (c: string) => (/\p{L}/u.test(c) ? c.toUpperCase() : c)
const spaced = (cs: string[]) => cs.map(show).join(' ')
const UMLAUTS = /[äöüß]/i

// ---------- Keys ----------

// Physical positions in teaching order: home row outwards, then top and
// bottom rows, index fingers first. Columns are for ANSI boards; ISO bottom
// rows have one extra key on the left.
const KEY_STEPS: [number, number[]][] = [
  [2, [3, 6]],
  [2, [2, 7]],
  [2, [1, 8]],
  [2, [0, 9]],
  [2, [4, 5]],
  [1, [2, 7]],
  [1, [3, 6]],
  [1, [4, 5]],
  [1, [1, 8]],
  [1, [0, 9]],
  [3, [3, 6]],
  [3, [2, 7]],
  [3, [4, 5]],
  [3, [1, 8]],
  [3, [0, 9]],
]
// Keys only the German layout has, taught last in the German path.
const DE_EXTRA: [number, number[]][] = [
  [2, [10]],
  [1, [10]],
  [0, [11]],
]

function stepKeys(lang: PathLang): KeyDef[][] {
  const iso = activeLayout().iso
  const steps = activeLayout().id === 'de' && lang === 'de' ? [...KEY_STEPS, ...DE_EXTRA] : KEY_STEPS
  return steps
    .map(([row, cols]) =>
      cols
        .map((c) => keyAt(row, row === 3 && iso ? c + 1 : c))
        .filter((k): k is KeyDef => k !== undefined && lessonChar(k.base))
        .filter((k) => lang === 'de' || !UMLAUTS.test(k.base)),
    )
    .filter((s) => s.length > 0)
}

function keysSection(lang: PathLang): DraftSection {
  const t = TEXT[lang]
  const units: DraftUnit[] = []
  let known = ''
  stepKeys(lang).forEach((keys, i) => {
    const nk = keys.map((k) => k.base).join('')
    known += nk
    const id = `k${i + 1}`
    const label = spaced([...nk])
    const fingers = keys.map((k) => `${show(k.base)}: ${fingerName(k).toLowerCase()}`).join(', ')
    const f = { fingers: true }
    units.push({
      id,
      title: `${t.newKeys} ${label}`,
      lessons: [
        L(`${id}-intro`, `${t.newKeys} ${label}`, fingers, { kind: 'keys', newKeys: nk, known, mode: 'intro' }, 0.3, {
          ...f,
          kind: 'intro',
          newKeys: [...nk],
          accuracy: 90,
          words: 24,
        }),
        L(
          `${id}-drill`,
          `${label} ${t.drill}`,
          t.drillFocus,
          { kind: 'keys', newKeys: nk, known, mode: 'drill' },
          0.35,
          {
            ...f,
            accuracy: 92,
          },
        ),
        L(`${id}-words`, t.words, t.wordsFocus, { kind: 'known', chars: known, focus: nk, mode: 'words' }, 0.45, {
          ...f,
          accuracy: 93,
        }),
        L(`${id}-pairs`, t.pairs, t.pairsFocus, { kind: 'known', chars: known, focus: nk, mode: 'phrases' }, 0.45, {
          ...f,
          accuracy: 93,
        }),
        L(`${id}-rhythm`, t.rhythm, t.rhythmFocus, { kind: 'known', chars: known, focus: nk, mode: 'rhythm' }, 0.5, {
          ...f,
          accuracy: 93,
        }),
        L(`${id}-review`, t.review, t.reviewFocus, { kind: 'known', chars: known, focus: nk, mode: 'review' }, 0.5, {
          ...f,
          accuracy: 94,
        }),
        L(`${id}-test`, t.speedCheck, label, { kind: 'known', chars: known, focus: nk, mode: 'review' }, 0.55, {
          ...f,
          kind: 'test',
          accuracy: 94,
          words: 36,
        }),
      ],
    })
    if ((i + 1) % 3 === 0) {
      units[units.length - 1].lessons.push(
        L(
          `${id}-checkpoint`,
          t.checkpoint,
          spaced([...known]),
          { kind: 'known', chars: known, focus: '', mode: 'review' },
          0.55,
          {
            kind: 'test',
            accuracy: 95,
            words: 45,
          },
        ),
      )
    }
  })
  return { id: 'keys', title: t.keysTitle, summary: t.keysSummary, units }
}

// ---------- Capitals and punctuation ----------

function shiftKeyName(hand: 'L' | 'R', lang: PathLang): string {
  return lang === 'de'
    ? hand === 'L'
      ? 'Linke Umschalttaste'
      : 'Rechte Umschalttaste'
    : hand === 'L'
      ? 'Left Shift'
      : 'Right Shift'
}

function capsSection(lang: PathLang): DraftSection {
  const t = TEXT[lang]
  const S = { forceShift: true }
  const units: DraftUnit[] = []
  // Right-hand letters take Left Shift and the other way round.
  for (const [hand, shiftHand] of [
    ['R', 'L'],
    ['L', 'R'],
  ] as const) {
    const name = shiftKeyName(shiftHand, lang)
    const id = `shift-${shiftHand}`
    units.push({
      id,
      title: name,
      lessons: [
        L(`${id}-intro`, name, t.shiftFocus(hand), { kind: 'capitals', hand }, 0.5, {
          ...S,
          kind: 'intro',
          newKeys: [`Shift ${shiftHand}`],
          fingers: true,
          words: 20,
        }),
        L(`${id}-drill`, `${name} ${t.drill}`, t.shiftFocus(hand), { kind: 'capitals', hand }, 0.6, S),
        L(`${id}-test`, t.speedCheck, name, { kind: 'capitals', hand }, 0.7, { ...S, kind: 'test' }),
      ],
    })
  }
  units.push({
    id: 'shift-both',
    title: t.bothShifts,
    lessons: [
      L('shift-both-1', t.bothShifts, t.bothShiftsFocus, { kind: 'capitals', hand: 'both' }, 0.7, S),
      L('shift-both-2', t.sentences, t.sentencesFocus, { kind: 'sentences' }, 0.75, S),
      L('shift-both-test', t.speedCheck, t.bothShifts, { kind: 'sentences' }, 0.8, { ...S, kind: 'test', words: 40 }),
    ],
  })
  const marks =
    lang === 'de'
      ? [',', '.', '?', '!', '"', ':', ';', '-', '(', "'"]
      : [',', '.', '?', '!', "'", '"', ':', ';', '-', '(']
  for (const mark of marks.filter((m) => lessonChar(m))) {
    const id = `punct-${mark.charCodeAt(0)}`
    const name = `${t.markNames[mark] ?? mark} ${mark === '(' ? '( )' : mark}`
    units.push({
      id,
      title: name,
      lessons: [
        L(
          `${id}-intro`,
          name,
          keyPos(mark) ? fingerHintText(mark) : mark,
          { kind: 'punct', mark, mode: 'drill' },
          0.55,
          {
            ...S,
            kind: 'intro',
            newKeys: mark === '(' ? ['(', ')'] : [mark],
            fingers: true,
          },
        ),
        L(`${id}-drill`, `${name} ${t.drill}`, t.inWords, { kind: 'punct', mark, mode: 'drill' }, 0.65, S),
        L(`${id}-text`, t.sentences, t.inSentences, { kind: 'punct', mark, mode: 'sentences' }, 0.75, S),
        L(`${id}-test`, t.speedCheck, name, { kind: 'punct', mark, mode: 'sentences' }, 0.8, { ...S, kind: 'test' }),
      ],
    })
  }
  return { id: 'caps', title: t.capsTitle, summary: t.capsSummary, units }
}

function fingerHintText(ch: string): string {
  const k = keyPos(ch)
  return k ? fingerName(k).toLowerCase() : ch
}

// ---------- Numbers ----------

const DIGIT_PAIRS = ['47', '56', '38', '29', '10']

function digitKeys(pair: string): KeyDef[] {
  return [...pair].map((d) => keyPos(d)).filter((k): k is KeyDef => k !== undefined)
}

function numbersUnits(lang: PathLang, deep: boolean): DraftUnit[] {
  const t = TEXT[lang]
  const units: DraftUnit[] = []
  let known = ''
  for (const pair of DIGIT_PAIRS) {
    known += pair
    const label = spaced([...pair])
    const fingers = digitKeys(pair)
      .map((k) => `${k.base}: ${fingerName(k).toLowerCase()}`)
      .join(', ')
    const id = `num-${pair}`
    const lessons = [
      L(`${id}-intro`, `${t.newKeys} ${label}`, fingers, { kind: 'digits', chars: pair }, 0.35, {
        kind: 'intro',
        newKeys: [...pair],
        fingers: true,
        words: 24,
      }),
      L(`${id}-drill`, `${label} ${t.drill}`, t.digitsFocus, { kind: 'digits', chars: known }, 0.4),
      L(`${id}-text`, t.numbersInText, t.numbersInTextFocus, { kind: 'numbersInText', digits: known }, 0.55),
    ]
    if (deep) {
      lessons.push(L(`${id}-mix`, `${t.digitsMixed}`, spaced([...known]), { kind: 'digits', chars: known }, 0.45))
    }
    lessons.push(L(`${id}-test`, t.speedCheck, label, { kind: 'numbersInText', digits: known }, 0.55, { kind: 'test' }))
    units.push({ id, title: `${t.digits} ${label}`, lessons })
  }
  const formats: [string, Extract<LessonSource, { kind: 'numberFormats' }>['style'], string][] = deep
    ? [
        ['year', 'year', t.fmtYear],
        ['date', 'date', t.fmtDate],
        ['time', 'time', t.fmtTime],
        ['money', 'money', t.fmtMoney],
        ['percent', 'percent', t.fmtPercent],
        ['long', 'long', t.fmtLong],
        ['version', 'version', t.fmtVersion],
        ['mixed', 'mixed', t.fmtMixed],
      ]
    : [
        ['date', 'date', t.fmtDate],
        ['money', 'money', t.fmtMoney],
        ['mixed', 'mixed', t.fmtMixed],
      ]
  units.push({
    id: 'num-formats',
    title: t.numberFormats,
    lessons: formats.flatMap(([id, style, title]) => {
      const S = { forceShift: true }
      const base = [
        L(`fmt-${id}`, title, t.numberFormats, { kind: 'numberFormats', style }, 0.45, S),
        L(`fmt-${id}-2`, `${title} II`, t.numberFormats, { kind: 'numberFormats', style }, 0.5, S),
      ]
      if (deep)
        base.push(
          L(`fmt-${id}-test`, t.speedCheck, title, { kind: 'numberFormats', style }, 0.55, { ...S, kind: 'test' }),
        )
      return base
    }),
  })
  return units
}

// ---------- Symbols ----------

function chunk<T>(xs: T[], n: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n))
  return out
}

// Symbol groups read off the active layout, so they match the keycaps.
function symbolGroups(lang: PathLang): { id: string; title: string; chars: string[] }[] {
  const t = TEXT[lang]
  const rows = activeLayout().rows
  const isSym = (c: string) => c !== '' && !/[\p{L}\d]/u.test(c) && lessonChar(c) && !'²³µ§°'.includes(c)
  const groups: { id: string; title: string; chars: string[] }[] = []
  const add = (id: string, title: string, chars: string[]) => {
    const list = [...new Set(chars.filter(isSym))]
    chunk(list, 5).forEach((c, i) =>
      groups.push({ id: `${id}${i || ''}`, title: i ? `${title} ${i + 1}` : title, chars: c }),
    )
  }
  // The symbols above the numbers, by finger pair like the digits.
  for (const pair of DIGIT_PAIRS) {
    const keys = digitKeys(pair)
    add(
      `over-${pair}`,
      `${t.overNumbers} ${keys.map((k) => k.shift).join(' ')}`,
      keys.map((k) => k.shift),
    )
  }
  const rightPinky = rows.flat().filter((k) => k.hand === 'R' && k.finger === 'pinky' && k.row > 0)
  add(
    'rpinky',
    t.rightPinky,
    rightPinky.flatMap((k) => [k.base, k.shift]),
  )
  const leftPinky = rows
    .flat()
    .filter((k) => k.hand === 'L' && k.finger === 'pinky' && (k.row === 0 || k.col === 0) && k.row !== 2)
  add(
    'lpinky',
    t.leftPinky,
    leftPinky.flatMap((k) => [k.base, k.shift]),
  )
  const other = rows[3].filter((k) => k.hand === 'R' && k.finger !== 'pinky')
  add(
    'punct',
    t.punctuationKeys,
    other.flatMap((k) => [k.base, k.shift]),
  )
  const altgr = rows.flat().flatMap((k) => [k.altgr])
  if (activeLayout().id === 'de') add('altgr', t.altgrSymbols, altgr)
  return groups.filter((g) => g.chars.length > 0)
}

function symbolUnits(lang: PathLang, deep: boolean): DraftUnit[] {
  const t = TEXT[lang]
  const S = { forceShift: true, accuracy: 94 }
  const units: DraftUnit[] = symbolGroups(lang).map((g) => {
    const label = g.chars.join(' ')
    const fingers = g.chars
      .map((c) => {
        const k = keyPos(c)
        return k ? `${c}: ${fingerName(k).toLowerCase()}` : c
      })
      .join(', ')
    const chars = g.chars.join('')
    const lessons = [
      L(`sym-${g.id}-intro`, g.title, fingers, { kind: 'symbols', chars, mode: 'intro' }, 0.3, {
        ...S,
        kind: 'intro',
        newKeys: g.chars,
        fingers: true,
        words: 20,
      }),
      L(`sym-${g.id}-drill`, `${label} ${t.drill}`, t.inWords, { kind: 'symbols', chars, mode: 'drill' }, 0.4, S),
    ]
    if (deep) {
      lessons.push(L(`sym-${g.id}-text`, t.inText, label, { kind: 'symbols', chars, mode: 'words' }, 0.5, S))
    }
    lessons.push(
      L(`sym-${g.id}-test`, t.speedCheck, label, { kind: 'symbols', chars, mode: 'drill' }, 0.45, {
        ...S,
        kind: 'test',
      }),
    )
    return { id: `sym-${g.id}`, title: g.title, lessons }
  })
  const sets: [SnippetSet, string][] = deep
    ? [
        ['brackets', t.brackets],
        ['operators', t.operators],
        ['web', t.web],
        ['paths', t.paths],
        ['acronyms', t.acronyms],
        ['camel', 'camelCase'],
        ['code', 'Code I'],
        ['code2', 'Code II'],
        ['shell', 'Shell'],
      ]
    : [
        ['brackets', t.brackets],
        ['operators', t.operators],
        ['web', t.web],
      ]
  units.push({
    id: 'snippets',
    title: t.realWorld,
    lessons: sets.flatMap(([set, title]) => {
      const S2 = { forceShift: true, accuracy: 94, words: set.startsWith('code') || set === 'shell' ? 12 : 18 }
      const ls = [L(`snip-${set}`, title, title, { kind: 'snippets', set }, 0.4, S2)]
      if (deep) {
        ls.push(L(`snip-${set}-2`, `${title} II`, title, { kind: 'snippets', set }, 0.45, S2))
        ls.push(L(`snip-${set}-test`, t.speedCheck, title, { kind: 'snippets', set }, 0.5, { ...S2, kind: 'test' }))
      }
      return ls
    }),
  })
  return units
}

// ---------- Vocabulary ----------

const BAND = 15
const PHRASE_GROUP = 6

function bandUnit(lang: PathLang, from: number, to: number): DraftUnit {
  const t = TEXT[lang]
  const words = langData(lang).freq.slice(from, to)
  const id = `w${from + 1}`
  const S = { forceShift: true }
  const preview = words.slice(0, 6).join(' ')
  return {
    id,
    title: `${t.words} ${from + 1}–${to}`,
    lessons: [
      L(`${id}-new`, `${t.newWords} ${from + 1}–${to}`, preview, { kind: 'band', from, to, mode: 'new' }, 0.8, S),
      L(`${id}-repeat`, t.repetition, preview, { kind: 'band', from, to, mode: 'repeat' }, 0.9, S),
      L(`${id}-pairs`, t.pairs, t.pairsFocus, { kind: 'band', from, to, mode: 'pairs' }, 0.9, S),
      L(`${id}-sentences`, t.sentences, t.sentencesFocus, { kind: 'band', from, to, mode: 'sentences' }, 0.9, S),
      L(`${id}-test`, t.speedTest, `${t.words} 1–${to}`, { kind: 'band', from, to, mode: 'test' }, 1, {
        ...S,
        kind: 'test',
        words: 40,
      }),
    ],
  }
}

function phraseUnit(lang: PathLang, from: number, to: number): DraftUnit {
  const t = TEXT[lang]
  const group = langData(lang).phrases.slice(from, to)
  const id = `p${from + 1}`
  const S = { forceShift: true }
  return {
    id,
    title: `${t.combinations} ${from / PHRASE_GROUP + 1}`,
    lessons: [
      L(
        `${id}-learn`,
        `${t.combinations}: ${group.slice(0, 2).join(', ')}`,
        group.join(' · '),
        { kind: 'phrases', from, to, mode: 'learn' },
        0.85,
        S,
      ),
      L(`${id}-mix`, t.mixed, group.join(' · '), { kind: 'phrases', from, to, mode: 'mix' }, 0.9, S),
      L(`${id}-speed`, t.burst, group.join(' · '), { kind: 'phrases', from, to, mode: 'speed' }, 1.05, S),
    ],
  }
}

function gramUnit(lang: PathLang, i: number, g: { title: string; grams: string[] }): DraftUnit {
  const t = TEXT[lang]
  const id = `g${i + 1}`
  const label = g.grams.join(' ')
  return {
    id,
    title: `${g.title}: ${label}`,
    lessons: [
      L(`${id}-words`, `${g.title}: ${label}`, label, { kind: 'ngrams', grams: g.grams }, 0.9, { words: 36 }),
      L(`${id}-again`, t.repetition, label, { kind: 'ngrams', grams: g.grams }, 0.95, { words: 36 }),
      L(`${id}-speed`, t.speedTest, label, { kind: 'ngrams', grams: g.grams }, 1.05, { kind: 'test', words: 36 }),
    ],
  }
}

// Word bands with phrase and pattern units interleaved: after each band
// comes either a short word-combination unit or a letter-pattern unit.
function vocabularyUnits(lang: PathLang): DraftUnit[] {
  const d = langData(lang)
  const bands: DraftUnit[] = []
  for (let i = 0; i < d.freq.length; i += BAND) bands.push(bandUnit(lang, i, Math.min(i + BAND, d.freq.length)))
  const phrases: DraftUnit[] = []
  for (let i = 0; i < d.phrases.length; i += PHRASE_GROUP)
    phrases.push(phraseUnit(lang, i, Math.min(i + PHRASE_GROUP, d.phrases.length)))
  const grams = gramGroups(lang).map((g, i) => gramUnit(lang, i, g))
  const out: DraftUnit[] = []
  let p = 0
  let g = 0
  bands.forEach((b, i) => {
    out.push(b)
    if (i % 2 === 0 && p < phrases.length) out.push(phrases[p++])
    else if (g < grams.length) out.push(grams[g++])
    else if (p < phrases.length) out.push(phrases[p++])
  })
  return [...out, ...phrases.slice(p), ...grams.slice(g)]
}

function movementUnits(lang: PathLang): DraftUnit[] {
  const t = TEXT[lang]
  const sets: [string, string, LessonSource, number][] = [
    ['alternate', t.alternation, { kind: 'alternate' }, 1.05],
    ['rolls', t.rolls, { kind: 'ngrams', grams: ['er', 're', 'as', 'io', 'we', 'ou', 'op', 'sa'] }, 1],
    [
      'same-finger',
      t.sameFinger,
      { kind: 'ngrams', grams: ['ed', 'de', 'ce', 'rt', 'tr', 'un', 'ny', 'my', 'gr', 'br'] },
      0.85,
    ],
    ['doubles', t.doubles, { kind: 'ngrams', grams: ['ll', 'ee', 'ss', 'oo', 'tt', 'ff', 'mm', 'nn'] }, 0.95],
    ['left-hand', t.leftHand, { kind: 'oneHand', hand: 'L' }, 0.85],
    ['right-hand', t.rightHand, { kind: 'oneHand', hand: 'R' }, 0.85],
  ]
  return [
    {
      id: 'movements',
      title: t.movementsTitle,
      lessons: sets.flatMap(([id, title, source, speed]) => [
        L(`mv-${id}`, title, title, source, speed),
        L(`mv-${id}-2`, `${title} II`, title, source, speed + 0.05),
      ]),
    },
  ]
}

function realTextUnits(lang: PathLang): DraftUnit[] {
  const t = TEXT[lang]
  const S = { forceShift: true }
  const units: DraftUnit[] = []
  for (let c = 0; c < 16; c++) {
    const id = `rt${c + 1}`
    units.push({
      id,
      title: `${t.realText} ${c + 1}`,
      lessons: [
        L(`${id}-sentences`, t.sentences, t.sentencesFocus, { kind: 'sentences' }, 1, { ...S, words: 30 }),
        L(`${id}-sprint`, t.sprint, t.sprintFocus, { kind: 'commonWords', top: 100 + c * 25 }, 1.3, {
          accuracy: 94,
          words: 15,
        }),
        L(`${id}-burst`, t.burst, t.rhythmFocus, { kind: 'burst' }, 1.2, { accuracy: 94, words: 24 }),
        L(`${id}-paragraph`, t.paragraph, t.paragraphFocus, { kind: 'sentences', numbers: true }, 0.95, {
          ...S,
          words: 60,
        }),
        L(
          `${id}-endurance`,
          t.endurance,
          t.enduranceFocus,
          { kind: 'sentences', numbers: c % 2 === 1, symbols: c > 7 },
          0.95,
          {
            ...S,
            kind: 'test',
            words: 100,
          },
        ),
      ],
    })
  }
  return units
}

function masteryUnits(lang: PathLang): DraftUnit[] {
  const t = TEXT[lang]
  return chunk(
    Array.from({ length: 50 }, (_, i) =>
      L(`m${i + 1}`, `${t.mastery} ${i + 1}`, t.masteryFocus, { kind: 'sentences', numbers: true, symbols: true }, 1, {
        forceShift: true,
        kind: i % 5 === 4 ? 'test' : 'practice',
        words: 50 + (i % 5) * 10,
      }),
    ),
    10,
  ).map((lessons, i) => ({ id: `mastery-${i + 1}`, title: `${t.mastery} ${i * 10 + 1}–${i * 10 + 10}`, lessons }))
}

// ---------- Paths ----------

function languagePath(lang: PathLang): DraftSection[] {
  const t = TEXT[lang]
  const vocab = vocabularyUnits(lang)
  const third = Math.ceil(vocab.length / 3)
  return [
    keysSection(lang),
    capsSection(lang),
    { id: 'vocab-1', title: `${t.vocabTitle} I`, summary: t.vocabSummary, units: vocab.slice(0, third) },
    { id: 'numbers', title: t.numbersTitle, summary: t.numbersSummary, units: numbersUnits(lang, false) },
    { id: 'vocab-2', title: `${t.vocabTitle} II`, summary: t.vocabSummary, units: vocab.slice(third, third * 2) },
    { id: 'movements', title: t.movementsTitle, summary: t.movementsSummary, units: movementUnits(lang) },
    { id: 'symbols', title: t.symbolsTitle, summary: t.symbolsSummary, units: symbolUnits(lang, false) },
    { id: 'vocab-3', title: `${t.vocabTitle} III`, summary: t.vocabSummary, units: vocab.slice(third * 2) },
    { id: 'real-text', title: t.realTextTitle, summary: t.realTextSummary, units: realTextUnits(lang) },
    { id: 'mastery', title: t.masteryTitle, summary: t.masterySummary, units: masteryUnits(lang) },
  ]
}

function numsymPath(lang: PathLang): DraftSection[] {
  const t = TEXT[lang]
  const nums = numbersUnits(lang, true)
  const syms = symbolUnits(lang, true)
  const over = syms.filter((u) => u.id.startsWith('sym-over'))
  const rest = syms.filter((u) => !u.id.startsWith('sym-over') && u.id !== 'snippets')
  return [
    { id: 'ns-digits', title: t.numbersTitle, summary: t.numbersSummary, units: nums.slice(0, -1) },
    { id: 'ns-formats', title: t.numberFormats, summary: t.formatsSummary, units: nums.slice(-1) },
    { id: 'ns-over', title: t.overNumbersTitle, summary: t.overNumbersSummary, units: over },
    { id: 'ns-punct', title: t.punctKeysTitle, summary: t.punctKeysSummary, units: rest },
    { id: 'ns-real', title: t.realWorld, summary: t.realWorldSummary, units: syms.filter((u) => u.id === 'snippets') },
  ]
}

const cache = new Map<string, Path>()

// skipBasics leaves out the from-zero key lessons for people who already
// touch type; ids stay the same, so progress is shared with the full path.
export function buildPath(id: PathId, skipBasics = false, uiLang: PathLang = 'en'): Path {
  const layout = activeLayout().id
  const lang: PathLang = id === 'numsym' ? uiLang : id
  const skip = skipBasics && id !== 'numsym'
  const key = `${id}:${layout}:${lang}:${skip}`
  const hit = cache.get(key)
  if (hit) return hit
  const all = id === 'numsym' ? numsymPath(lang) : languagePath(lang)
  const drafts = skip ? all.filter((s) => s.id !== 'keys') : all
  let n = 0
  const sections: Section[] = drafts.map((s) => ({
    ...s,
    units: s.units
      .filter((u) => u.lessons.length > 0)
      .map((u): Unit => ({
        ...u,
        lessons: u.lessons.map((l) => ({ ...l, n: ++n, lang })),
      })),
  }))
  const path: Path = {
    id,
    track: `${id}:${layout}`,
    title: PATHS.find((p) => p.id === id)!.title,
    sections,
    lessons: sections.flatMap((s) => s.units.flatMap((u) => u.lessons)),
  }
  cache.set(key, path)
  return path
}

// ---------- Wording ----------

interface Text {
  newKeys: string
  drill: string
  drillFocus: string
  words: string
  wordsFocus: string
  pairs: string
  pairsFocus: string
  rhythm: string
  rhythmFocus: string
  review: string
  reviewFocus: string
  speedCheck: string
  speedTest: string
  checkpoint: string
  keysTitle: string
  keysSummary: string
  shiftFocus: (hand: 'L' | 'R') => string
  bothShifts: string
  bothShiftsFocus: string
  sentences: string
  sentencesFocus: string
  markNames: Record<string, string>
  inWords: string
  inSentences: string
  inText: string
  capsTitle: string
  capsSummary: string
  digits: string
  digitsFocus: string
  digitsMixed: string
  numbersInText: string
  numbersInTextFocus: string
  numberFormats: string
  fmtYear: string
  fmtDate: string
  fmtTime: string
  fmtMoney: string
  fmtPercent: string
  fmtLong: string
  fmtVersion: string
  fmtMixed: string
  formatsSummary: string
  numbersTitle: string
  numbersSummary: string
  overNumbers: string
  overNumbersTitle: string
  overNumbersSummary: string
  rightPinky: string
  leftPinky: string
  punctuationKeys: string
  altgrSymbols: string
  punctKeysTitle: string
  punctKeysSummary: string
  brackets: string
  operators: string
  web: string
  paths: string
  acronyms: string
  realWorld: string
  realWorldSummary: string
  symbolsTitle: string
  symbolsSummary: string
  newWords: string
  repetition: string
  combinations: string
  mixed: string
  burst: string
  vocabTitle: string
  vocabSummary: string
  alternation: string
  rolls: string
  sameFinger: string
  doubles: string
  leftHand: string
  rightHand: string
  movementsTitle: string
  movementsSummary: string
  realText: string
  sprint: string
  sprintFocus: string
  paragraph: string
  paragraphFocus: string
  endurance: string
  enduranceFocus: string
  realTextTitle: string
  realTextSummary: string
  mastery: string
  masteryFocus: string
  masteryTitle: string
  masterySummary: string
}

const EN: Text = {
  newKeys: 'New keys',
  drill: 'drill',
  drillFocus: 'New keys mixed with the ones you know',
  words: 'Words',
  wordsFocus: 'Real words with the new keys',
  pairs: 'Word pairs',
  pairsFocus: 'Words that often go together',
  rhythm: 'Rhythm',
  rhythmFocus: 'One short phrase, repeated evenly',
  review: 'Review',
  reviewFocus: 'Everything so far',
  speedCheck: 'Speed check',
  speedTest: 'Speed test',
  checkpoint: 'Checkpoint',
  keysTitle: 'Keys from zero',
  keysSummary:
    'Two new keys at a time, each with its finger. Rest your fingers on the home row: the bumps on F and J guide your index fingers.',
  shiftFocus: (hand) =>
    hand === 'R'
      ? 'Capitals typed with the right hand: H J K L U I O P N M'
      : 'Capitals typed with the left hand: A S D F G Q W E R T',
  bothShifts: 'Both Shift keys',
  bothShiftsFocus: 'Capitals on either side',
  sentences: 'Sentences',
  sentencesFocus: 'Capital letters and full stops',
  markNames: {
    ',': 'Comma',
    '.': 'Full stop',
    '?': 'Question mark',
    '!': 'Exclamation mark',
    "'": 'Apostrophe',
    '"': 'Quotes',
    ':': 'Colon',
    ';': 'Semicolon',
    '-': 'Hyphen',
    '(': 'Brackets',
  },
  inWords: 'Next to real words',
  inSentences: 'Inside sentences',
  inText: 'In text',
  capsTitle: 'Capitals and punctuation',
  capsSummary: 'Shift with the pinky of the other hand, then each punctuation mark on its own.',
  digits: 'Digits',
  digitsFocus: 'Short numbers from the digits so far',
  digitsMixed: 'Mixed digits',
  numbersInText: 'Numbers in text',
  numbersInTextFocus: 'Numbers between words',
  numberFormats: 'Number formats',
  fmtYear: 'Years',
  fmtDate: 'Dates',
  fmtTime: 'Times',
  fmtMoney: 'Prices and amounts',
  fmtPercent: 'Percentages',
  fmtLong: 'Long numbers',
  fmtVersion: 'Versions and addresses',
  fmtMixed: 'All formats',
  formatsSummary: 'Dates, times, prices, phone numbers and versions, the way they appear in real text.',
  numbersTitle: 'Number row',
  numbersSummary: 'Reach up from the home row and come straight back. Index fingers first, pinkies last.',
  overNumbers: 'Symbols over',
  overNumbersTitle: 'Symbols over the numbers',
  overNumbersSummary: 'The Shift layer of the number row, finger pair by finger pair.',
  rightPinky: 'Right pinky keys',
  leftPinky: 'Left pinky keys',
  punctuationKeys: 'Punctuation keys',
  altgrSymbols: 'AltGr symbols',
  punctKeysTitle: 'Punctuation keys',
  punctKeysSummary: 'Every remaining symbol key, grouped by the finger that types it.',
  brackets: 'Brackets and quotes',
  operators: 'Operators',
  web: 'Email and handles',
  paths: 'Paths and URLs',
  acronyms: 'All caps',
  realWorld: 'Real-world syntax',
  realWorldSummary: 'Email addresses, paths, code and shell commands.',
  symbolsTitle: 'Symbols',
  symbolsSummary: 'The symbols above the numbers and the pinky keys, then real-world use.',
  newWords: 'New words',
  repetition: 'Repetition',
  combinations: 'Combinations',
  mixed: 'Mixed',
  burst: 'Burst',
  vocabTitle: 'Common words',
  vocabSummary:
    'The most frequent words in small groups, with short lessons on word combinations and letter patterns in between.',
  alternation: 'Hand alternation',
  rolls: 'Rolls',
  sameFinger: 'Same-finger pairs',
  doubles: 'Double letters',
  leftHand: 'Left-hand words',
  rightHand: 'Right-hand words',
  movementsTitle: 'Movements',
  movementsSummary: 'Same-finger jumps, doubles, rolls and one-hand words, where errors cluster.',
  realText: 'Real text',
  sprint: 'Sprint',
  sprintFocus: 'Fifteen words, flat out',
  paragraph: 'Paragraph',
  paragraphFocus: 'Longer text with numbers',
  endurance: 'Endurance',
  enduranceFocus: 'A hundred words without letting the pace drop',
  realTextTitle: 'Real text',
  realTextSummary: 'Sentences, sprints and longer passages to turn accuracy into speed.',
  mastery: 'Mastery',
  masteryFocus: 'Everything: capitals, punctuation, numbers and symbols',
  masteryTitle: 'Mastery',
  masterySummary: 'Mixed text with everything you have learned.',
}

const DE: Text = {
  newKeys: 'Neue Tasten',
  drill: 'Übung',
  drillFocus: 'Neue Tasten gemischt mit den bekannten',
  words: 'Wörter',
  wordsFocus: 'Echte Wörter mit den neuen Tasten',
  pairs: 'Wortpaare',
  pairsFocus: 'Wörter, die oft zusammen stehen',
  rhythm: 'Rhythmus',
  rhythmFocus: 'Eine kurze Phrase, gleichmäßig wiederholt',
  review: 'Wiederholung',
  reviewFocus: 'Alles bisher',
  speedCheck: 'Tempotest',
  speedTest: 'Tempotest',
  checkpoint: 'Zwischentest',
  keysTitle: 'Tasten von Null',
  keysSummary:
    'Immer zwei neue Tasten mit ihrem Finger. Die Finger ruhen auf der Grundreihe: Die Erhebungen auf F und J führen die Zeigefinger.',
  shiftFocus: (hand) =>
    hand === 'R'
      ? 'Großbuchstaben der rechten Hand: H J K L U I O P N M'
      : 'Großbuchstaben der linken Hand: A S D F G Q W E R T',
  bothShifts: 'Beide Umschalttasten',
  bothShiftsFocus: 'Großbuchstaben auf beiden Seiten',
  sentences: 'Sätze',
  sentencesFocus: 'Großschreibung und Punkte',
  markNames: {
    ',': 'Komma',
    '.': 'Punkt',
    '?': 'Fragezeichen',
    '!': 'Ausrufezeichen',
    "'": 'Apostroph',
    '"': 'Anführungszeichen',
    ':': 'Doppelpunkt',
    ';': 'Semikolon',
    '-': 'Bindestrich',
    '(': 'Klammern',
  },
  inWords: 'An echten Wörtern',
  inSentences: 'In Sätzen',
  inText: 'Im Text',
  capsTitle: 'Großbuchstaben und Satzzeichen',
  capsSummary: 'Umschalttaste mit dem kleinen Finger der anderen Hand, dann jedes Satzzeichen einzeln.',
  digits: 'Ziffern',
  digitsFocus: 'Kurze Zahlen aus den bisherigen Ziffern',
  digitsMixed: 'Ziffern gemischt',
  numbersInText: 'Zahlen im Text',
  numbersInTextFocus: 'Zahlen zwischen Wörtern',
  numberFormats: 'Zahlenformate',
  fmtYear: 'Jahreszahlen',
  fmtDate: 'Datum',
  fmtTime: 'Uhrzeiten',
  fmtMoney: 'Preise und Beträge',
  fmtPercent: 'Prozent',
  fmtLong: 'Lange Zahlen',
  fmtVersion: 'Versionen und Adressen',
  fmtMixed: 'Alle Formate',
  formatsSummary: 'Datum, Uhrzeit, Preise, Telefonnummern und Versionen, wie sie im echten Text vorkommen.',
  numbersTitle: 'Zahlenreihe',
  numbersSummary: 'Von der Grundreihe nach oben greifen und direkt zurück. Zeigefinger zuerst, kleine Finger zuletzt.',
  overNumbers: 'Zeichen über',
  overNumbersTitle: 'Zeichen über den Zahlen',
  overNumbersSummary: 'Die Umschaltebene der Zahlenreihe, Fingerpaar für Fingerpaar.',
  rightPinky: 'Tasten rechter kleiner Finger',
  leftPinky: 'Tasten linker kleiner Finger',
  punctuationKeys: 'Satzzeichentasten',
  altgrSymbols: 'AltGr-Zeichen',
  punctKeysTitle: 'Satzzeichentasten',
  punctKeysSummary: 'Alle übrigen Zeichentasten, nach dem Finger gruppiert, der sie tippt.',
  brackets: 'Klammern und Anführungszeichen',
  operators: 'Operatoren',
  web: 'E-Mail und Handles',
  paths: 'Pfade und URLs',
  acronyms: 'Großschreibung',
  realWorld: 'Echte Syntax',
  realWorldSummary: 'E-Mail-Adressen, Pfade, Code und Shell-Befehle.',
  symbolsTitle: 'Sonderzeichen',
  symbolsSummary: 'Die Zeichen über den Zahlen und die Tasten der kleinen Finger, dann im echten Einsatz.',
  newWords: 'Neue Wörter',
  repetition: 'Wiederholung',
  combinations: 'Wortverbindungen',
  mixed: 'Gemischt',
  burst: 'Serie',
  vocabTitle: 'Häufige Wörter',
  vocabSummary:
    'Die häufigsten Wörter in kleinen Gruppen, dazwischen kurze Lektionen mit Wortverbindungen und Buchstabenmustern.',
  alternation: 'Handwechsel',
  rolls: 'Fingerrollen',
  sameFinger: 'Gleicher Finger',
  doubles: 'Doppelbuchstaben',
  leftHand: 'Wörter linke Hand',
  rightHand: 'Wörter rechte Hand',
  movementsTitle: 'Bewegungen',
  movementsSummary: 'Sprünge mit demselben Finger, Doppelbuchstaben, Rollen und Einhandwörter, wo sich Fehler häufen.',
  realText: 'Echter Text',
  sprint: 'Sprint',
  sprintFocus: 'Fünfzehn Wörter, Vollgas',
  paragraph: 'Absatz',
  paragraphFocus: 'Längerer Text mit Zahlen',
  endurance: 'Ausdauer',
  enduranceFocus: 'Hundert Wörter, ohne langsamer zu werden',
  realTextTitle: 'Echter Text',
  realTextSummary: 'Sätze, Sprints und längere Texte, um Genauigkeit in Tempo zu verwandeln.',
  mastery: 'Meisterschaft',
  masteryFocus: 'Alles: Großbuchstaben, Satzzeichen, Zahlen und Sonderzeichen',
  masteryTitle: 'Meisterschaft',
  masterySummary: 'Gemischter Text mit allem, was du gelernt hast.',
}

const TEXT: Record<PathLang, Text> = { en: EN, de: DE }
