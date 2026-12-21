import { applyCase } from '../engine/caseTransform'
import { wordPool } from '../engine/generator'
import { keyPos } from '../engine/keyboard'
import type { Language, Rng } from '../types'
import type { Lesson } from './lessons'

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

function letters(chars: string, pool: string[], count: number, rng: Rng): string[] {
  const allowed = new Set(chars)
  const real = pool.filter((w) => [...w].every((c) => allowed.has(c)))
  // Real words when there are enough of them, padded with pseudo-words.
  return Array.from({ length: count }, () =>
    real.length >= 12 && rng() < 0.7 ? pick(real, rng) : pseudoWord(chars, rng),
  )
}

// Each sequence first on its own ("th th"), then in words that contain it.
// common: everyday words, preferred so drills use words worth getting fast at.
function ngrams(grams: string[], common: string[], pool: string[], count: number, rng: Rng): string[] {
  const out: string[] = []
  const per = Math.max(3, Math.floor(count / grams.length))
  for (const g of shuffle(grams, rng)) {
    const easy = common.filter((w) => w.includes(g))
    const words = easy.length >= 3 ? easy : pool.filter((w) => w.includes(g))
    out.push(g, g)
    // With only a word or two to choose from, cycle through them instead of repeating one.
    const picks = words.length >= 3 ? sample(words, per - 2, rng) : words.slice(0, per - 2)
    out.push(...(picks.length > 0 ? picks : [g]))
  }
  return out.slice(0, Math.max(count, grams.length * 2))
}

function oneHand(hand: 'L' | 'R', pool: string[], count: number, rng: Rng): string[] {
  const words = pool.filter((w) => w.length >= 2 && [...w].every((c) => keyPos(c)?.hand === hand))
  return sample(words, count, rng)
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)

function capitals(hand: 'L' | 'R' | 'both', pool: string[], count: number, rng: Rng): string[] {
  const words = hand === 'both' ? pool : pool.filter((w) => keyPos(w[0])?.hand === hand)
  const out = sample(words, count, rng).map(cap)
  if (hand === 'both') return out.map((w, i) => (i % 2 === 0 ? w : w.toLowerCase()))
  return out
}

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

function symbols(chars: string, pool: string[], count: number, rng: Rng): string[] {
  const syms = [...chars]
  return Array.from({ length: count }, (_, i) => {
    const s = pick(syms, rng)
    // Mostly the symbol right next to a short word or number, sometimes doubled up.
    const w = i % 3 === 0 ? String(int(rng, 100)) : pick(pool, rng)
    switch (int(rng, 4)) {
      case 0:
        return w + s
      case 1:
        return s + w
      case 2:
        return w + s + pick(syms, rng)
      default:
        return s + s
    }
  })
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
  punctuation: [],
}

function snippets(set: keyof typeof SNIPPETS, pool: string[], count: number, rng: Rng): string[] {
  if (set === 'punctuation')
    return applyCase(sample(pool, count, rng), 'sentence', rng).map((w, i) =>
      i % 7 === 3 && !/[.,!?]$/.test(w) ? w + pick([';', ':', ',', '?', '!'], rng) : w,
    )
  return sample(SNIPPETS[set], count, rng)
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

function sentences(pool: string[], count: number, rng: Rng, numbers: boolean): string[] {
  const words = sample(pool, count, rng).map((w) => (numbers && rng() < 0.15 ? numberFormat(rng) : w))
  return applyCase(words, 'sentence', rng)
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

// Most frequent words by corpus rank.
const COMMON_EN = [
  'the',
  'of',
  'and',
  'to',
  'in',
  'is',
  'it',
  'you',
  'that',
  'he',
  'was',
  'for',
  'on',
  'are',
  'with',
  'as',
  'his',
  'they',
  'be',
  'at',
  'one',
  'have',
  'this',
  'from',
  'or',
  'had',
  'by',
  'not',
  'but',
  'what',
  'some',
  'we',
  'can',
  'out',
  'other',
  'were',
  'all',
  'there',
  'when',
  'up',
  'use',
  'your',
  'how',
  'said',
  'an',
  'each',
  'she',
  'which',
  'do',
  'their',
  'time',
  'if',
  'will',
  'way',
  'about',
  'many',
  'then',
  'them',
  'would',
  'like',
]
const COMMON_DE = [
  'der',
  'die',
  'und',
  'in',
  'den',
  'von',
  'zu',
  'das',
  'mit',
  'sich',
  'des',
  'auf',
  'für',
  'ist',
  'im',
  'dem',
  'nicht',
  'ein',
  'eine',
  'als',
  'auch',
  'es',
  'an',
  'werden',
  'aus',
  'er',
  'hat',
  'dass',
  'sie',
  'nach',
  'wird',
  'bei',
  'einer',
  'um',
  'am',
  'sind',
  'noch',
  'wie',
  'einem',
  'über',
  'einen',
  'so',
  'zum',
  'war',
  'haben',
  'nur',
  'oder',
  'aber',
  'vor',
  'zur',
  'bis',
  'mehr',
  'durch',
  'man',
  'dann',
  'soll',
  'wir',
  'ich',
  'jetzt',
]

export function lessonText(lesson: Lesson, language: Language, rng: Rng = Math.random): string {
  const lang = lesson.lang ?? language
  const pool = wordPool(lang, ALL_TIERS)
  const easy = wordPool(lang, ['easy', 'medium'])
  const n = lesson.words
  const src = lesson.source
  let words: string[]
  switch (src.kind) {
    case 'letters':
      words = letters(src.chars, pool, n, rng)
      break
    case 'ngrams':
      words = ngrams(src.grams, easy, pool, n, rng)
      break
    case 'oneHand':
      words = oneHand(src.hand, pool, n, rng)
      // One-hand words are rare; borrow from both languages if needed.
      if (new Set(words).size < 8) words = oneHand(src.hand, wordPool('mixed', ALL_TIERS), n, rng)
      break
    case 'capitals':
      words = capitals(src.hand, easy, n, rng)
      break
    case 'digits':
      words = digits(src.chars, n, rng)
      break
    case 'numberFormats': {
      const make = src.style === 'long' ? longNumber : src.style === 'money' ? money : numberFormat
      words = Array.from({ length: n }, (_, i) => (i % 2 === 0 ? make(rng) : pick(easy, rng)))
      break
    }
    case 'numbersInText':
      words = numbersInText(easy, n, rng)
      break
    case 'alternate':
      words = alternating(pool, n, rng)
      if (new Set(words).size < 8) words = alternating(wordPool('mixed', ALL_TIERS), n, rng)
      break
    case 'symbols':
      words = symbols(src.chars, wordPool(lang, ['easy']), n, rng)
      break
    case 'snippets':
      words = snippets(src.set, easy, n, rng)
      break
    case 'burst':
      words = burst(wordPool(lang, ['easy']), n, rng)
      break
    case 'commonWords': {
      const l = src.lang ?? lang
      words = sample(l === 'de' ? COMMON_DE : l === 'en' ? COMMON_EN : [...COMMON_EN, ...COMMON_DE], n, rng)
      break
    }
    case 'sentences':
      words = sentences(easy, n, rng, src.numbers === true)
      break
  }
  return words.join(' ')
}
