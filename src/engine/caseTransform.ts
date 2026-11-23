import type { CaseMode, Rng } from '../types'

function capitalize(w: string): string {
  return w.charAt(0).toUpperCase() + w.slice(1)
}

function endsWithPunct(w: string): boolean {
  return /[.,;:!?)"']$/.test(w)
}

function sentences(words: string[], rng: Rng): string[] {
  const out: string[] = []
  let left = 0
  for (let i = 0; i < words.length; i++) {
    if (left === 0) left = 4 + Math.floor(rng() * 7)
    let w = words[i]
    const first = out.length === 0 || /[.!?]$/.test(out[out.length - 1])
    if (first) w = capitalize(w)
    left--
    const last = left === 0 || i === words.length - 1
    if (!endsWithPunct(w)) {
      if (last) {
        const r = rng()
        w += r < 0.75 ? '.' : r < 0.9 ? '?' : '!'
      } else if (rng() < 0.12) {
        w += ','
      }
    }
    out.push(w)
  }
  return out
}

export function applyCase(words: string[], mode: CaseMode, rng: Rng): string[] {
  switch (mode) {
    case 'lower':
      return words.map((w) => w.toLowerCase())
    case 'upper':
      return words.map((w) => w.toUpperCase())
    case 'capitalized':
      return words.map(capitalize)
    case 'mixed':
      return words.map((w) => {
        const r = rng()
        if (r < 0.5) return w.toLowerCase()
        if (r < 0.8) return capitalize(w)
        return w.toUpperCase()
      })
    case 'sentence':
      return sentences(words, rng)
  }
}
