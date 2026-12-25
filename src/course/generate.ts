import { AFFIXES_DE, BIGRAMS_DE, FREQ_DE, PHRASES_DE, TRIGRAMS_DE } from '../data/lang-de'
import { AFFIXES_EN, BIGRAMS_EN, FREQ_EN, PHRASES_EN, TRIGRAMS_EN } from '../data/lang-en'
import { applyCase } from '../engine/caseTransform'
import { wordPool } from '../engine/generator'
import { activeLayout, keyPos, lessonText as typeable } from '../engine/keyboard'
import type { Rng } from '../types'
import type { Lesson, LessonSource, PathLang, SnippetSet } from './lessons'

const ALL_TIERS: ('easy' | 'medium' | 'hard')[] = ['easy', 'medium', 'hard']

function pick<T>(arr: T[], rng: Rng): T {
  return arr[Math.floor(rng() * arr.length)]
}

function int(rng: Rng, max: number): number {
  return Math.floor(rng() * max)
}

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(rng, i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Draws count items, avoiding the same item twice in a row.
function sample(pool: string[], count: number, rng: Rng): string[] {
  const out: string[] = []
  if (pool.length === 0) return out
  for (let i = 0; i < count; i++) {
    let w = pick(pool, rng)
    if (pool.length > 1 && w === out[out.length - 1]) w = pick(pool, rng)
    out.push(w)
  }
  return out
}

function pseudoWord(chars: string, rng: Rng): string {
  const len = 2 + int(rng, 4)
  let w = ''
  for (let i = 0; i < len; i++) w += chars[int(rng, chars.length)]
  return w
}

// Words that contain the sequences, interleaved: the sequence is learned inside
// real words instead of as a bare fragment. common: everyday words, preferred.
function ngrams(grams: string[], common: string[], pool: string[], count: number, rng: Rng): string[] {
  const lists = grams.map((g) => {
    const easy = common.filter((w) => w.includes(g))
    return easy.length >= 3 ? easy : pool.filter((w) => w.includes(g))
  })
  const out: string[] = []
  // Sequences with no word at all appear once on their own.
  grams.forEach((g, i) => lists[i].length === 0 && out.push(g))
  const usable = lists.filter((l) => l.length > 0)
  for (let i = 0; usable.length > 0 && out.length < count; i++) {
    const list = usable[i % usable.length]
    let w = pick(list, rng)
    if (list.length > 1 && out.includes(w) && rng() < 0.7) w = pick(list, rng)
    out.push(w)
  }
  // Round-robin gives every sequence equal share; shuffling makes it read like text.
  const shuffled = shuffle(out, rng)
  for (let i = 1; i < shuffled.length; i++) {
    if (shuffled[i] === shuffled[i - 1])
      [shuffled[i], shuffled[shuffled.length - 1]] = [shuffled[shuffled.length - 1], shuffled[i]]
  }
  return shuffled
}

function oneHand(hand: 'L' | 'R', pool: string[], count: number, rng: Rng): string[] {
  const words = pool.filter((w) => w.length >= 2 && [...w].every((c) => keyPos(c)?.hand === hand))
  return sample(words, count, rng)
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)

function capitals(hand: 'L' | 'R', pool: string[], count: number, rng: Rng): string[] {
  const words = pool.filter((w) => keyPos(w[0].toLowerCase())?.hand === hand)
  return sample(words, count, rng).map(cap)
}

// Groups of 2-5 digits from the set, read like short numbers.
function digits(chars: string, count: number, rng: Rng): string[] {
  return Array.from({ length: count }, () => pseudoWord(chars, rng))
}

const pad = (n: number) => String(n).padStart(2, '0')

const digitsOf = (rng: Rng, n: number) => Array.from({ length: n }, () => int(rng, 10)).join('')

function longNumber(rng: Rng): string {
  switch (int(rng, 5)) {
    case 0:
      return `+49 ${1 + int(rng, 9)}${digitsOf(rng, 2)} ${digitsOf(rng, 4)} ${digitsOf(rng, 4)}`
    case 1:
      return `${digitsOf(rng, 4)} ${digitsOf(rng, 4)} ${digitsOf(rng, 4)} ${digitsOf(rng, 4)}`
    case 2:
      return `${1 + int(rng, 9)}${digitsOf(rng, 2)},${digitsOf(rng, 3)},${digitsOf(rng, 3)}`
    case 3:
      return `(${digitsOf(rng, 3)}) ${digitsOf(rng, 3)}-${digitsOf(rng, 4)}`
    default:
      return `${int(rng, 256)}.${int(rng, 256)}.${int(rng, 256)}.${int(rng, 256)}`
  }
}

function money(rng: Rng): string {
  switch (int(rng, 5)) {
    case 0:
      return `$${int(rng, 100)}.${pad(int(rng, 100))}`
    case 1:
      return `${1 + int(rng, 9)},${digitsOf(rng, 3)}.${pad(int(rng, 100))}`
    case 2:
      return `${rng() < 0.5 ? '-' : '+'}${int(rng, 20)}.${int(rng, 10)}%`
    case 3:
      return `${int(rng, 50)} x $${int(rng, 10)}.${pad(int(rng, 100))}`
    default:
      return `$${1 + int(rng, 999)}k`
  }
}

function numberFormat(rng: Rng): string {
  switch (int(rng, 8)) {
    case 0:
      return `${1990 + int(rng, 40)}-${pad(1 + int(rng, 12))}-${pad(1 + int(rng, 28))}`
    case 1:
      return `${pad(1 + int(rng, 28))}.${pad(1 + int(rng, 12))}.${1990 + int(rng, 40)}`
    case 2:
      return `${pad(int(rng, 24))}:${pad(int(rng, 60))}`
    case 3:
      return `${int(rng, 500)}.${pad(int(rng, 100))}`
    case 4:
      return `${int(rng, 101)}%`
    case 5:
      return `#${1 + int(rng, 999)}`
    case 6:
      return `${int(rng, 10)}.${int(rng, 10)}.${int(rng, 20)}`
    default:
      return String(int(rng, 100000))
  }
}

// Where a symbol sits depends on what it does: closing marks follow a word,
// opening ones lead it, operators join two values, quotes wrap.
const CLOSING = new Set([...'.,!?:;)]}%'])
const OPENING = new Set([...'([{#@$~'])
const WRAPPING = new Set(['"', "'", '`'])
const PAIRS: Record<string, string> = { '(': ')', '[': ']', '{': '}', ')': '(', ']': '[', '}': '{' }

function symbolToken(s: string, w: string, rng: Rng): string {
  const n = String(int(rng, 100))
  if (WRAPPING.has(s)) return s + w + s
  if (s in PAIRS) return '([{'.includes(s) ? s + w + PAIRS[s] : PAIRS[s] + w + s
  if (CLOSING.has(s)) return w + s
  if (OPENING.has(s)) return s + (rng() < 0.5 ? w : n)
  // Operators and joiners: between two values, spaced or not.
  const a = rng() < 0.5 ? n : w
  const b = String(int(rng, 100))
  return rng() < 0.5 ? `${a} ${s} ${b}` : `${a}${s}${b}`
}

function symbols(chars: string, pool: string[], count: number, rng: Rng): string[] {
  const syms = [...chars]
  return Array.from({ length: count }, (_, i) =>
    i % 2 === 0 ? symbolToken(pick(syms, rng), pick(pool, rng), rng) : pick(pool, rng),
  )
}

const SNIPPETS = {
  acronyms: [
    'NASA',
    'HTML',
    'CSS',
    'USB',
    'PDF',
    'API',
    'URL',
    'JSON',
    'SQL',
    'CPU',
    'GPU',
    'RAM',
    'FAQ',
    'CEO',
    'EU',
    'USA',
    'BMW',
    'ADAC',
    'GmbH',
    'HTTP',
    'DNS',
    'VPN',
    'ASAP',
    'FYI',
    'OK',
    'TODO',
    'README',
    'UTC',
    'ISO',
    'DIN',
  ],
  camel: [
    'getUserName',
    'setValue',
    'isReady',
    'onClick',
    'iPhone',
    'JavaScript',
    'TypeScript',
    'GitHub',
    'YouTube',
    'maxLength',
    'firstName',
    'lastIndexOf',
    'toUpperCase',
    'parseInt',
    'useState',
    'HttpClient',
    'UserService',
    'readFile',
    'eBay',
    'PowerPoint',
    'McDonald',
    'LinkedIn',
    'innerHTML',
    'XMLHttpRequest',
  ],
  paths: [
    '/usr/local/bin',
    '~/.config/app',
    './src/index.ts',
    '../lib/utils.go',
    'C:\\Users\\Public',
    '/etc/hosts',
    'https://example.com/docs',
    'http://localhost:8080/api',
    'www.wikipedia.org',
    'src/components/App.tsx',
    'https://github.com/org/repo/pull/42',
    '~/Downloads/report_v2.pdf',
    '/var/log/nginx/error.log',
    '*.test.ts',
  ],
  web: [
    'ada@mail.com',
    'info@example.org',
    'max.muster@firma.de',
    '@user',
    '@team_lead',
    '#release',
    '#2025',
    'first.last+news@gmail.com',
    'me@home.net',
    '#todo',
    '@claude',
    'no-reply@shop.io',
    'support@help.desk',
  ],
  code2: [
    'const f = (a) => a?.b ?? [];',
    'export default function App() {',
    'items.map((x) => x * 2)',
    'func (s *Server) Start() error {',
    'List<String> names = new ArrayList<>();',
    'if (!user) return null;',
    'const { id, name } = props;',
    '@Override public String toString() {',
    'x := map[string]int{}',
    'arr.filter((n) => n % 2 === 0);',
    'try { run(); } catch (e) { log(e); }',
    'type Point = { x: number; y: number }',
    'await fetch(`/api/${id}`);',
    'SELECT * FROM users WHERE id = 7;',
  ],
  shell: [
    'git commit -m "fix: typo"',
    'ls -la ~/',
    'cd ../src && npm test',
    'git push origin main',
    'grep -rn "TODO" .',
    'docker ps -a',
    'kubectl get pods -n dev',
    'mkdir -p out/img',
    'cat log.txt | tail -20',
    'echo $HOME',
    'chmod +x run.sh',
    'go test ./...',
    'npm run build',
    'curl -s https://api.io/v1 | jq .',
    'export PATH=$PATH:~/bin',
  ],
  brackets: [
    '(a)',
    '[1]',
    '{x}',
    '<b>',
    '"yes"',
    "'no'",
    '(see [3])',
    'f(x)',
    'list[i]',
    '{"a": 1}',
    '<div>',
    '("ok")',
    "['a', 'b']",
    '(2 + 3)',
    'map[key]',
    '{ }',
    '[ ]',
    '( )',
    '"it\'s"',
    '<T>',
  ],
  operators: [
    'a + b',
    'x - 1',
    'n * 2',
    'y / 4',
    'i = 0',
    'a < b',
    'b > a',
    '10 % 3',
    'x += 1',
    'n -= 2',
    'a == b',
    'a != b',
    'x <= 9',
    'y >= 0',
    '2 * (3 + 4)',
    'a = b * c',
    'z = x / y',
    '100 - 25 = 75',
    'i++',
    'n--',
  ],
  code: [
    'if (x > 0) { y = x * 2; }',
    'for (let i = 0; i < n; i++) {',
    'return a + b;',
    'const total = price * qty;',
    'arr[i] = f(n);',
    '"name": "Ada",',
    'let ok = a && b || !c;',
    'x = (a + b) / 2;',
    'print("Hello, world!")',
    'user.id === 42',
    'map.get(key) ?? 0;',
    'if (err != nil) { return err }',
    'sum += values[i];',
    'fn(a, b) -> c',
    '<a href="#top">',
    'name: ${user}',
    'items.length - 1',
    'x = y % 10;',
  ],
}

// Short phrase typed several times in a row: the repetition turns it into one motion.
function burst(pool: string[], count: number, rng: Rng): string[] {
  const out: string[] = []
  while (out.length < count) {
    const phrase = sample(pool, 3, rng)
    for (let r = 0; r < 3; r++) out.push(...phrase)
  }
  return out.slice(0, count)
}

// Words where consecutive letters always change hands: the fastest pattern there is.
function alternating(pool: string[], count: number, rng: Rng): string[] {
  const words = pool.filter((w) => {
    if (w.length < 2) return false
    for (let i = 1; i < w.length; i++) {
      const a = keyPos(w[i - 1])
      const b = keyPos(w[i])
      if (!a || !b || a.hand === b.hand) return false
    }
    return true
  })
  return sample(words, count, rng)
}

function numbersInText(pool: string[], count: number, rng: Rng): string[] {
  return Array.from({ length: count }, (_, i) =>
    i % 3 === 2 ? String(rng() < 0.5 ? int(rng, 100) : int(rng, 10000)) : pick(pool, rng),
  )
}

// ---------- Language data ----------

const unique = (xs: string[]) => [...new Set(xs)]

interface LangData {
  freq: string[]
  phrases: string[]
  grams: string[]
  // frequency list plus the general word lists, for drills that need many words
  pool: string[]
}

const cache = new Map<string, LangData>()

// Everything filtered to what the active layout can type in a lesson.
export function langData(lang: PathLang): LangData {
  const key = `${lang}:${activeLayout().id}`
  const hit = cache.get(key)
  if (hit) return hit
  const ok = (w: string) => typeable(w) && typeable(w.toUpperCase())
  const freq = unique(lang === 'de' ? FREQ_DE : FREQ_EN).filter(ok)
  const data: LangData = {
    freq,
    phrases: unique(lang === 'de' ? PHRASES_DE : PHRASES_EN).filter(ok),
    grams:
      lang === 'de' ? [...BIGRAMS_DE, ...TRIGRAMS_DE, ...AFFIXES_DE] : [...BIGRAMS_EN, ...TRIGRAMS_EN, ...AFFIXES_EN],
    // German general lists are all lowercase, so the German pool stays with the frequency list.
    pool: lang === 'de' ? freq : unique([...freq, ...wordPool('en', ALL_TIERS)]).filter(ok),
  }
  cache.set(key, data)
  return data
}

export function gramGroups(lang: PathLang): { title: string; grams: string[] }[] {
  const groups: { title: string; grams: string[] }[] = []
  const add = (title: string, list: string[]) => {
    const l = unique(list).filter((g) => typeable(g))
    for (let i = 0; i < l.length; i += 4) groups.push({ title, grams: l.slice(i, i + 4) })
  }
  if (lang === 'de') {
    add('Letter pairs', BIGRAMS_DE)
    add('Letter triplets', TRIGRAMS_DE)
    add('Word parts', AFFIXES_DE)
  } else {
    add('Letter pairs', BIGRAMS_EN)
    add('Letter triplets', TRIGRAMS_EN)
    add('Word parts', AFFIXES_EN)
  }
  return groups
}

// ---------- Generators for the learning paths ----------

const isLetter = (c: string) => /\p{L}/u.test(c)

// Fragments for brand-new keys. Intro: mostly the new keys alone and in pairs
// ("fff jjj fjf"); drill: the new keys mixed into groups with the known ones.
function keyFragments(newKeys: string, known: string, mode: 'intro' | 'drill', count: number, rng: Rng): string[] {
  const nk = [...newKeys]
  const all = [...new Set([...known, ...newKeys])].filter((c) => c !== ' ')
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    const len = 2 + int(rng, 3)
    let w = ''
    if (mode === 'intro' && i < count * 0.6) {
      // First repeat one key, then alternate between the new ones.
      const k = nk[i % nk.length]
      w = i < nk.length * 2 ? k.repeat(3) : Array.from({ length: len }, () => pick(nk, rng)).join('')
    } else {
      for (let j = 0; j < len; j++) w += j === 0 || rng() < 0.4 ? pick(nk, rng) : pick(all, rng)
    }
    out.push(w)
  }
  return out
}

// Words typed only with the known letters. Early on, with few letters, there
// are almost no words, so key fragments fill in.
function knownWords(
  chars: string,
  focus: string,
  mode: 'words' | 'phrases' | 'rhythm' | 'review',
  lang: PathLang,
  count: number,
  rng: Rng,
): string[] {
  const letters = new Set([...chars].filter(isLetter))
  const fits = (w: string) => [...w].every((c) => c === ' ' || letters.has(c))
  const d = langData(lang)
  const words = unique(d.pool.map((w) => w.toLowerCase())).filter((w) => w.length >= 2 && fits(w))
  if (words.length < 6) {
    const real = sample(words, Math.floor(count / 3), rng)
    return shuffle([...real, ...keyFragments(focus || chars, chars, 'drill', count - real.length, rng)], rng)
  }
  let out: string[]
  if (mode === 'phrases') {
    const phrases = d.phrases.map((p) => p.toLowerCase()).filter(fits)
    out =
      phrases.length >= 4
        ? sample(phrases, Math.ceil(count / 2), rng)
        : sample(words, Math.ceil(count / 2), rng).map((w) => `${w} ${pick(words, rng)}`)
  } else if (mode === 'rhythm') {
    out = burst(words.slice(0, Math.max(12, words.length)), count, rng)
  } else {
    const focused = words.filter((w) => [...focus].some((c) => w.includes(c)))
    // New letters get most of the attention, earlier ones keep their share in review.
    const share = mode === 'words' ? 0.7 : 0.35
    out = Array.from({ length: count }, () =>
      focused.length > 0 && rng() < share ? pick(focused, rng) : pick(words, rng),
    )
  }
  // Learned punctuation shows up the way it does in text.
  if (chars.includes(',') || chars.includes('.')) {
    out = out.map((w, i) => {
      if (chars.includes('.') && i % 7 === 6) return w + '.'
      if (chars.includes(',') && rng() < 0.1) return w + ','
      return w
    })
  }
  return out
}

function wholeWordIn(phrase: string, words: Set<string>): boolean {
  return phrase.split(' ').some((w) => words.has(w))
}

function bandText(from: number, to: number, mode: string, lang: PathLang, count: number, rng: Rng): string[] {
  const d = langData(lang)
  const band = d.freq.slice(from, to)
  const before = d.freq.slice(0, to)
  if (band.length === 0) return sample(d.freq, count, rng)
  switch (mode) {
    case 'new':
      // Every new word at least twice, in mixed order.
      return shuffle([...band, ...band, ...sample(band, Math.max(0, count - band.length * 2), rng)], rng).slice(
        0,
        count,
      )
    case 'repeat': {
      const out: string[] = []
      while (out.length < count) {
        const trio = sample(band, 3, rng)
        out.push(...trio, ...trio)
      }
      return out.slice(0, count)
    }
    case 'pairs': {
      const set = new Set(band.map((w) => w.toLowerCase()))
      const phrases = d.phrases.filter((p) => wholeWordIn(p.toLowerCase(), set))
      const pairs = band.map((w) => `${pick(before, rng)} ${w}`)
      return sample(phrases.length >= 4 ? [...phrases, ...pairs] : pairs, Math.ceil(count / 2), rng)
    }
    case 'sentences': {
      const words = [...band, ...band, ...before]
      const phrases = d.phrases.filter((p) => p.split(' ').every((w) => before.includes(w)))
      return prose(proseTokens(words, phrases, count, rng), rng)
    }
    default:
      return Array.from({ length: count }, () => (rng() < 0.5 ? pick(band, rng) : pick(before, rng)))
  }
}

function phraseText(from: number, to: number, mode: string, lang: PathLang, count: number, rng: Rng): string[] {
  const all = langData(lang).phrases
  const group = all.slice(from, to)
  if (group.length === 0) return sample(all, count, rng)
  const target = Math.ceil(count / 2)
  if (mode === 'learn')
    return shuffle([...group, ...group, ...sample(group, Math.max(0, target - group.length * 2), rng)], rng)
  if (mode === 'mix') {
    const earlier = all.slice(0, to)
    return Array.from({ length: target }, () => (rng() < 0.6 ? pick(group, rng) : pick(earlier, rng)))
  }
  // Speed: each phrase three times in a row, as one motion.
  const out: string[] = []
  while (out.length < target) {
    const p = pick(group, rng)
    out.push(p, p, p)
  }
  return out.slice(0, target)
}

const CONTRACTIONS = [
  "don't",
  "can't",
  "it's",
  "I'm",
  "you're",
  "we're",
  "they're",
  "isn't",
  "won't",
  "didn't",
  "that's",
  "there's",
  "let's",
  "I've",
  "you'll",
]
const COMPOUNDS: Record<PathLang, string[]> = {
  en: [
    'well-known',
    'long-term',
    'e-mail',
    'self-made',
    'up-to-date',
    'part-time',
    'full-time',
    'old-fashioned',
    'one-way',
    'x-ray',
    'high-speed',
    'low-cost',
  ],
  de: [
    'E-Mail',
    'U-Bahn',
    'T-Shirt',
    'S-Bahn',
    'Ein-Euro-Job',
    'Hals-Nasen-Ohren',
    'Berg-und-Tal',
    'Online-Shop',
    'Kfz-Steuer',
    'Max-Planck',
    'Nord-Süd',
    'Ost-West',
  ],
}

function markToken(mark: string, w: string, lang: PathLang, rng: Rng, w2 = 'and'): string {
  switch (mark) {
    case '"':
      return `"${w}"`
    case "'":
      return lang === 'en' ? pick(CONTRACTIONS, rng) : `'${w}'`
    case '(':
    case ')':
      return `(${w})`
    case '-':
      return rng() < 0.6 ? pick(COMPOUNDS[lang], rng) : `${w}-${w2}`
    default:
      return w + mark
  }
}

function punctText(mark: string, mode: string, lang: PathLang, count: number, rng: Rng): string[] {
  const words = langData(lang).freq.slice(0, 300)
  if (mode === 'drill') {
    return Array.from({ length: count }, (_, i) => {
      const w = pick(words, rng)
      return i % 2 === 0 ? markToken(mark, w, lang, rng) : w
    }).filter(typeable)
  }
  const out = applyCase(sample(words, count, rng), 'sentence', rng)
  return out
    .map((w, i) => (i % 4 === 2 && !/[.,!?]$/.test(w) ? markToken(mark, w, lang, rng, pick(words, rng)) : w))
    .filter(typeable)
}

function formatted(style: string, lang: PathLang, rng: Rng): string {
  const y = 1950 + int(rng, 80)
  const m = pad(1 + int(rng, 12))
  const dd = pad(1 + int(rng, 28))
  switch (style) {
    case 'year':
      return String(y)
    case 'date':
      return lang === 'de' ? `${dd}.${m}.${y}` : rng() < 0.5 ? `${y}-${m}-${dd}` : `${m}/${dd}/${y}`
    case 'time':
      return `${pad(int(rng, 24))}:${pad(int(rng, 60))}`
    case 'money':
      return money(rng)
    case 'percent':
      return `${int(rng, 100)}${rng() < 0.3 ? '.' + int(rng, 10) : ''}%`
    case 'long':
      return longNumber(rng)
    case 'version':
      return rng() < 0.5 ? `${int(rng, 10)}.${int(rng, 20)}.${int(rng, 30)}` : `v${1 + int(rng, 9)}.${int(rng, 10)}`
    default:
      return numberFormat(rng)
  }
}

// Intro: the symbol on its own and next to digits, so the reach is learned
// before it has to fit into words.
function symbolIntro(chars: string, count: number, rng: Rng): string[] {
  const syms = [...chars]
  return Array.from({ length: count }, (_, i) => {
    const s = syms[i % syms.length]
    switch (int(rng, 3)) {
      case 0:
        return s + s
      case 1:
        return `${int(rng, 10)}${s}`
      default:
        return `${s}${int(rng, 100)}`
    }
  })
}

function snippetText(set: SnippetSet, count: number, rng: Rng): string[] {
  const list = SNIPPETS[set].filter(typeable)
  return sample(list.length > 0 ? list : ['x = 1'], count, rng)
}

// Real text: sentences from the common words, optionally with numbers and symbols.
// Sentence-like text: frequent word combinations mixed with single words reads
// far more like real language than single words alone.
function proseTokens(words: string[], phrases: string[], count: number, rng: Rng): string[] {
  const out: string[] = []
  let n = 0
  while (n < count) {
    const t = phrases.length > 0 && rng() < 0.35 ? pick(phrases, rng) : pick(words, rng)
    out.push(t)
    n += t.split(' ').length
  }
  return out
}

// Fewer commas than the generic sentence case: one every dozen words or so.
function prose(tokens: string[], rng: Rng): string[] {
  return applyCase(tokens, 'sentence', rng).map((w) => (w.endsWith(',') && rng() < 0.5 ? w.slice(0, -1) : w))
}

// Real text: sentences from the common words, optionally with numbers and symbols.
function sentenceText(lang: PathLang, count: number, rng: Rng, numbers: boolean, syms: boolean): string[] {
  const d = langData(lang)
  const out = prose(proseTokens(d.freq.slice(0, 500), d.phrases, count, rng), rng).map((w) => {
    if (numbers && rng() < 0.1) return formatted(pick(['year', 'date', 'time', 'money', 'percent'], rng), lang, rng)
    if (syms && rng() < 0.08) return markToken(pick(['"', '(', '-', ':'], rng), w, lang, rng, pick(d.freq, rng))
    return w
  })
  return out.filter(typeable)
}

export function lessonWords(source: LessonSource, lang: PathLang, n: number, rng: Rng): string[] {
  const d = langData(lang)
  switch (source.kind) {
    case 'keys':
      return keyFragments(source.newKeys, source.known, source.mode, n, rng)
    case 'known':
      return knownWords(source.chars, source.focus, source.mode, lang, n, rng)
    case 'band':
      return bandText(source.from, source.to, source.mode, lang, n, rng)
    case 'phrases':
      return phraseText(source.from, source.to, source.mode, lang, n, rng)
    case 'ngrams':
      return ngrams(source.grams, d.freq, d.pool, n, rng)
    case 'oneHand': {
      const w = oneHand(source.hand, d.pool, n, rng)
      return w.length > 0 ? w : oneHand(source.hand, wordPool('en', ALL_TIERS).filter(typeable), n, rng)
    }
    case 'alternate': {
      const w = alternating(d.pool, n, rng)
      return w.length >= 8 ? w : alternating(wordPool('en', ALL_TIERS).filter(typeable), n, rng)
    }
    case 'capitals':
      return source.hand === 'both'
        ? applyCase(sample(d.freq.slice(0, 400), n, rng), 'capitalized', rng).map((w, i) =>
            i % 3 === 2 && lang === 'en' ? w.toLowerCase() : w,
          )
        : capitals(source.hand, d.freq, n, rng)
    case 'punct':
      return punctText(source.mark, source.mode, lang, n, rng)
    case 'digits':
      return digits(source.chars, n, rng)
    case 'numberFormats':
      return Array.from({ length: n }, (_, i) =>
        i % 2 === 0 ? formatted(source.style, lang, rng) : pick(d.freq.slice(0, 200), rng),
      )
    case 'numbersInText': {
      const nums = numbersInText(d.freq.slice(0, 300), n, rng)
      const ds = source.digits
      return ds ? nums.map((w) => (/^\d+$/.test(w) ? digits(ds, 1, rng)[0] : w)) : nums
    }
    case 'symbols': {
      const chars = [...source.chars].filter((c) => typeable(c)).join('')
      if (!chars) return sample(d.freq, n, rng)
      if (source.mode === 'intro') return symbolIntro(chars, n, rng)
      if (source.mode === 'drill') return symbols(chars, d.freq.slice(0, 200), n, rng)
      return sentenceText(lang, n, rng, false, false).map((w, i) => (i % 3 === 1 ? symbols(chars, [w], 1, rng)[0] : w))
    }
    case 'snippets':
      return snippetText(source.set, n, rng)
    case 'burst':
      return burst(d.freq.slice(0, 200), n, rng)
    case 'commonWords':
      return sample(d.freq.slice(0, source.top), n, rng)
    case 'sentences':
      return sentenceText(lang, n, rng, source.numbers === true, source.symbols === true)
  }
}

export function lessonText(lesson: Lesson, rng: Rng = Math.random): string {
  const words = lessonWords(lesson.source, lesson.lang, lesson.words, rng).filter((w) => w && typeable(w))
  return words.join(' ')
}

// Deterministic text per lesson and variant: a lesson reads the same each time
// you retry it, like a fixed exercise; "new text" moves to the next variant.
export function seeded(seed: number): Rng {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashId(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return h >>> 0
}
