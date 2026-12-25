import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { langData } from '../course/generate'
import type { PathLang } from '../course/lessons'
import { Segmented } from './Segmented'

interface Props {
  best: number
  onScore: (score: number) => void
  defaultLang: PathLang
}

interface Drop {
  id: number
  text: string
  // left edge as a fraction of the field width
  x: number
  y: number
  // px per second
  v: number
}

type Phase = 'ready' | 'playing' | 'over'

const LIVES = 3
const WORDS_PER_LEVEL = 8
const FIELD_PAD = 40

function levelOf(cleared: number) {
  return 1 + Math.floor(cleared / WORDS_PER_LEVEL)
}

// Short words first; every level allows one more letter.
function pool(lang: PathLang, level: number): string[] {
  const words = langData(lang).freq.slice(0, 500)
  const max = Math.min(12, 3 + level)
  const fit = words.filter((w) => w.length >= 2 && w.length <= max)
  return fit.length > 20 ? fit : words
}

export function WordRain({ best, onScore, defaultLang }: Props) {
  const [lang, setLang] = useState<PathLang>(defaultLang)
  const [phase, setPhase] = useState<Phase>('ready')
  const [drops, setDrops] = useState<Drop[]>([])
  const [target, setTarget] = useState<number | null>(null)
  const [typed, setTyped] = useState('')
  const [score, setScore] = useState(0)
  const [cleared, setCleared] = useState(0)
  const [lives, setLives] = useState(LIVES)
  const [miss, setMiss] = useState(0)
  const [stats, setStats] = useState({ correct: 0, wrong: 0, start: 0, end: 0 })

  const field = useRef<HTMLDivElement>(null)
  const els = useRef(new Map<number, HTMLElement>())
  // Positions live in a ref and go straight to the DOM each frame; React only
  // renders when words appear, disappear or get typed into.
  const live = useRef<Drop[]>([])
  const nextId = useRef(1)
  const level = levelOf(cleared)

  const reset = useCallback(() => {
    live.current = []
    setDrops([])
    setTarget(null)
    setTyped('')
    setScore(0)
    setCleared(0)
    setLives(LIVES)
    setStats({ correct: 0, wrong: 0, start: performance.now(), end: 0 })
    setPhase('playing')
  }, [])

  // Spawning: faster and denser with each level.
  useEffect(() => {
    if (phase !== 'playing') return
    const words = pool(lang, level)
    const spawn = () => {
      const taken = new Set(live.current.map((d) => d.text[0]))
      // A new word never shares its first letter with one on screen, so typing picks a word unambiguously.
      const free = words.filter((w) => !taken.has(w[0]))
      if (free.length === 0) return
      const text = free[Math.floor(Math.random() * free.length)]
      const d: Drop = {
        id: nextId.current++,
        text,
        x: 0.04 + Math.random() * 0.78,
        y: -FIELD_PAD,
        v: 32 + level * 7 + Math.random() * 10,
      }
      live.current = [...live.current, d]
      setDrops(live.current)
    }
    spawn()
    const id = setInterval(spawn, Math.max(750, 2300 - level * 160))
    return () => clearInterval(id)
  }, [phase, level, lang])

  // Latest values for the frame loop, which outlives renders.
  const targetRef = useRef(target)
  const livesRef = useRef(lives)
  const scoreRef = useRef(score)
  const onScoreRef = useRef(onScore)
  useLayoutEffect(() => {
    targetRef.current = target
    livesRef.current = lives
    scoreRef.current = score
    onScoreRef.current = onScore
  })

  // Falling: one rAF loop, transforms only.
  useEffect(() => {
    if (phase !== 'playing') return
    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      // Clamped so a background tab does not drop every word at once.
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const height = field.current?.clientHeight ?? 400
      let lost = 0
      const kept: Drop[] = []
      for (const d of live.current) {
        d.y += d.v * dt
        const el = els.current.get(d.id)
        // Lands when its bottom edge reaches the ground.
        if (d.y + (el?.offsetHeight ?? 30) > height - 3) {
          lost++
          if (d.id === targetRef.current) {
            setTarget(null)
            setTyped('')
          }
          continue
        }
        kept.push(d)
        if (el) el.style.transform = `translate3d(0, ${d.y}px, 0)`
      }
      if (lost > 0) {
        live.current = kept
        setDrops(kept)
        setMiss((m) => m + 1)
        const left = Math.max(0, livesRef.current - lost)
        livesRef.current = left
        setLives(left)
        if (left === 0) {
          setPhase('over')
          setStats((st) => ({ ...st, end: now }))
          onScoreRef.current(scoreRef.current)
          return
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if (phase !== 'playing') {
        if (e.key === 'Enter') {
          e.preventDefault()
          reset()
        }
        return
      }
      if (e.key === 'Escape') {
        setTarget(null)
        setTyped('')
        return
      }
      if (e.key === 'Backspace') {
        e.preventDefault()
        const t = typed.slice(0, -1)
        setTyped(t)
        if (t === '') setTarget(null)
        return
      }
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey) return
      e.preventDefault()
      const ch = e.key
      if (ch === ' ') return
      const current = live.current.find((d) => d.id === target)
      // Without a target, lock onto the lowest word starting with this letter.
      const word = current ?? live.current.filter((d) => d.text[0] === ch).sort((a, b) => b.y - a.y)[0]
      if (!word || word.text[typed.length] !== ch) {
        setStats((s) => ({ ...s, wrong: s.wrong + 1 }))
        setMiss((m) => m + 1)
        return
      }
      setStats((s) => ({ ...s, correct: s.correct + 1 }))
      const t = typed + ch
      if (t === word.text) {
        live.current = live.current.filter((d) => d.id !== word.id)
        setDrops(live.current)
        setTarget(null)
        setTyped('')
        setCleared((c) => c + 1)
        setScore((s) => s + word.text.length * level)
      } else {
        setTarget(word.id)
        setTyped(t)
      }
    },
    [phase, typed, target, level, reset],
  )

  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onKey])

  const minutes = Math.max(1 / 60, (stats.end - stats.start) / 60000)
  const total = stats.correct + stats.wrong

  return (
    <div className="game">
      <div className="game-head">
        <div>
          <h2>Word rain</h2>
          <p className="muted">Type a falling word to clear it before it lands. Each level falls faster.</p>
        </div>
        <Segmented
          small
          label="Game language"
          value={lang}
          onChange={(l) => {
            setLang(l)
            setPhase('ready')
            live.current = []
            setDrops([])
          }}
          options={[
            { value: 'en', label: 'English' },
            { value: 'de', label: 'Deutsch' },
          ]}
        />
      </div>

      <div className="game-hud">
        <span>
          <b>{score}</b> score
        </span>
        <span>
          <b>{level}</b> level
        </span>
        <span>
          <b>{cleared}</b> words
        </span>
        <span className="lives" aria-label={`${lives} of ${LIVES} lives left`}>
          {Array.from({ length: LIVES }, (_, i) => (
            <svg key={i} viewBox="0 0 16 14" className={i < lives ? 'on' : ''} aria-hidden>
              <path d="M8 13.2C3.2 9.6.8 7.1.8 4.5A3.7 3.7 0 0 1 8 2.9a3.7 3.7 0 0 1 7.2 1.6c0 2.6-2.4 5.1-7.2 8.7z" />
            </svg>
          ))}
          <span className="lives-label">lives</span>
        </span>
        <span className="muted">best {Math.max(best, phase === 'over' ? score : 0)}</span>
      </div>

      <div className="game-field" ref={field}>
        {miss > 0 && <div className="game-flash" key={miss} aria-hidden />}
        {drops.map((d) => {
          const active = d.id === target
          return (
            <span
              key={d.id}
              className={'drop' + (active ? ' active' : '')}
              style={{ left: `${d.x * 100}%`, transform: `translate3d(0, ${d.y}px, 0)` }}
              ref={(el) => {
                if (el) els.current.set(d.id, el)
                else els.current.delete(d.id)
              }}
            >
              {active ? (
                <>
                  <span className="drop-done">{typed}</span>
                  {d.text.slice(typed.length)}
                </>
              ) : (
                d.text
              )}
            </span>
          )
        })}

        {phase !== 'playing' && (
          <div className="game-overlay">
            {phase === 'over' ? (
              <>
                <span className="group-label">{score > best ? 'New best' : 'Game over'}</span>
                <span className="game-score">{score}</span>
                <span className="muted">
                  level {level} · {cleared} words · {Math.round(stats.correct / 5 / minutes)} wpm ·{' '}
                  {total ? Math.round((stats.correct / total) * 100) : 100}% accuracy
                </span>
              </>
            ) : (
              <>
                <span className="group-label">Ready</span>
                <span className="muted">
                  Three lives: a word that lands costs one. Backspace fixes, Esc lets go of a word.
                </span>
              </>
            )}
            <button className="btn primary" onClick={reset}>
              {phase === 'over' ? 'Play again' : 'Start'} <kbd className="on-accent">Enter</kbd>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
