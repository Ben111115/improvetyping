import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { langData } from '../../course/generate'
import type { PathLang } from '../../course/lessons'
import type { GameResult } from '../../game/rewards'
import { Hearts, Overlay, Stat } from './common'
import { useKeys, wpmOf } from './input'

interface Props {
  lang: PathLang
  best: number
  onFinish: (r: GameResult) => void
}

type Kind = 'word' | 'slow' | 'boss'

interface Drop {
  id: number
  text: string
  kind: Kind
  // left edge as a fraction of the field width
  x: number
  y: number
  // px per second
  v: number
}

interface Pop {
  id: number
  x: number
  y: number
  text: string
}

type Phase = 'ready' | 'playing' | 'over'

const LIVES = 3
const WORDS_PER_LEVEL = 8
const SLOW_MS = 5000
const SLOW_FACTOR = 0.35
// A boss word arrives at the start of every third level.
const BOSS_EVERY = 3

const levelOf = (cleared: number) => 1 + Math.floor(cleared / WORDS_PER_LEVEL)
// Every 4 clean words in a row raise the multiplier, up to x5.
const multOf = (combo: number) => Math.min(5, 1 + Math.floor(combo / 4))

// Short words first; every level allows one more letter.
function pool(lang: PathLang, level: number): string[] {
  const words = langData(lang).freq.slice(0, 500)
  const max = Math.min(12, 3 + level)
  const fit = words.filter((w) => w.length >= 2 && w.length <= max)
  return fit.length > 20 ? fit : words
}

function bossWords(lang: PathLang): string[] {
  return langData(lang).freq.filter((w) => w.length >= 9)
}

export function WordRain({ lang, best, onFinish }: Props) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [drops, setDrops] = useState<Drop[]>([])
  const [target, setTarget] = useState<number | null>(null)
  const [typed, setTyped] = useState('')
  const [score, setScore] = useState(0)
  const [cleared, setCleared] = useState(0)
  const [lives, setLives] = useState(LIVES)
  const [combo, setCombo] = useState(0)
  const [miss, setMiss] = useState(0)
  const [pops, setPops] = useState<Pop[]>([])
  const [slowUntil, setSlowUntil] = useState(0)
  const [slowed, setSlowed] = useState(false)
  const [stats, setStats] = useState({ correct: 0, wrong: 0, start: 0, end: 0 })

  const field = useRef<HTMLDivElement>(null)
  const els = useRef(new Map<number, HTMLElement>())
  // Positions live in a ref and go straight to the DOM each frame; React only
  // renders when words appear, disappear or get typed into.
  const live = useRef<Drop[]>([])
  const nextId = useRef(1)
  const level = levelOf(cleared)
  const mult = multOf(combo)

  const reset = () => {
    live.current = []
    setDrops([])
    setTarget(null)
    setTyped('')
    setScore(0)
    setCleared(0)
    setCombo(0)
    setLives(LIVES)
    setPops([])
    setSlowUntil(0)
    setSlowed(false)
    setStats({ correct: 0, wrong: 0, start: performance.now(), end: 0 })
    setPhase('playing')
  }

  const add = (d: Omit<Drop, 'id' | 'y'>) => {
    live.current = [...live.current, { ...d, id: nextId.current++, y: -40 }]
    setDrops(live.current)
  }

  // Spawning: faster and denser with each level, with the odd slow-time word.
  useEffect(() => {
    if (phase !== 'playing') return
    const words = pool(lang, level)
    const spawn = () => {
      const taken = new Set(live.current.map((d) => d.text[0]))
      // A new word never shares its first letter with one on screen, so typing picks a word unambiguously.
      const free = words.filter((w) => !taken.has(w[0]))
      if (free.length === 0) return
      const slow = level >= 2 && Math.random() < 0.07 && !live.current.some((d) => d.kind === 'slow')
      add({
        text: free[Math.floor(Math.random() * free.length)],
        kind: slow ? 'slow' : 'word',
        x: 0.04 + Math.random() * 0.78,
        v: 32 + level * 7 + Math.random() * 10,
      })
    }
    spawn()
    const id = setInterval(spawn, Math.max(750, 2300 - level * 160))
    return () => clearInterval(id)
    // add only touches refs and setters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, level, lang])

  // Boss word at the start of every third level: long, slow, worth triple, costs two lives.
  useEffect(() => {
    if (phase !== 'playing' || level < BOSS_EVERY || level % BOSS_EVERY !== 0) return
    const taken = new Set(live.current.map((d) => d.text[0]))
    const options = bossWords(lang).filter((w) => !taken.has(w[0]))
    if (options.length === 0) return
    add({
      text: options[Math.floor(Math.random() * options.length)],
      kind: 'boss',
      x: 0.2 + Math.random() * 0.4,
      v: (32 + level * 7) * 0.5,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, level, lang])

  // Slow time ends on its own; a new slow word restarts the timer.
  useEffect(() => {
    if (!slowed) return
    const t = setTimeout(() => setSlowed(false), SLOW_MS)
    return () => clearTimeout(t)
  }, [slowed, slowUntil])

  // Latest values for the frame loop, which outlives renders.
  const latest = useRef({ target, lives, score, cleared, slowUntil, onFinish, stats, level })
  useLayoutEffect(() => {
    latest.current = { target, lives, score, cleared, slowUntil, onFinish, stats, level }
  })

  // Falling: one rAF loop, transforms only.
  useEffect(() => {
    if (phase !== 'playing') return
    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      const L = latest.current
      // Clamped so a background tab does not drop every word at once.
      const dt = Math.min(0.05, (now - last) / 1000) * (now < L.slowUntil ? SLOW_FACTOR : 1)
      last = now
      const height = field.current?.clientHeight ?? 400
      let lost = 0
      const kept: Drop[] = []
      for (const d of live.current) {
        d.y += d.v * dt
        const el = els.current.get(d.id)
        // Lands when its bottom edge reaches the ground.
        if (d.y + (el?.offsetHeight ?? 30) > height - 3) {
          lost += d.kind === 'boss' ? 2 : 1
          if (d.id === L.target) {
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
        setCombo(0)
        const left = Math.max(0, L.lives - lost)
        L.lives = left
        setLives(left)
        if (left === 0) {
          setPhase('over')
          setStats((st) => ({ ...st, end: now }))
          const ms = now - L.stats.start
          const total = L.stats.correct + L.stats.wrong
          L.onFinish({
            game: 'rain',
            score: L.score,
            chars: L.stats.correct,
            accuracy: total ? (L.stats.correct / total) * 100 : 100,
            seconds: ms / 1000,
            extra: { level: L.level, words: L.cleared },
          })
          return
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  const pop = (d: Drop, text: string) => {
    const p = { id: d.id, x: d.x, y: d.y, text }
    setPops((ps) => [...ps, p])
    setTimeout(() => setPops((ps) => ps.filter((q) => q !== p)), 800)
  }

  useKeys((k) => {
    if (phase !== 'playing') {
      if (k === 'Enter') reset()
      return
    }
    if (k === 'Escape') {
      setTarget(null)
      setTyped('')
      return
    }
    if (k === 'Backspace') {
      const t = typed.slice(0, -1)
      setTyped(t)
      if (t === '') setTarget(null)
      return
    }
    if (k.length !== 1 || k === ' ' || k === 'Enter') return
    const current = live.current.find((d) => d.id === target)
    // Without a target, lock onto the lowest word starting with this letter.
    const word = current ?? live.current.filter((d) => d.text[0] === k).sort((a, b) => b.y - a.y)[0]
    if (!word || word.text[typed.length] !== k) {
      setStats((s) => ({ ...s, wrong: s.wrong + 1 }))
      setMiss((m) => m + 1)
      setCombo(0)
      return
    }
    setStats((s) => ({ ...s, correct: s.correct + 1 }))
    const t = typed + k
    if (t !== word.text) {
      setTarget(word.id)
      setTyped(t)
      return
    }
    live.current = live.current.filter((d) => d.id !== word.id)
    setDrops(live.current)
    setTarget(null)
    setTyped('')
    setCleared((c) => c + 1)
    const points = word.text.length * level * mult * (word.kind === 'boss' ? 3 : 1)
    setScore((s) => s + points)
    setCombo((c) => c + 1)
    if (word.kind === 'slow') {
      setSlowUntil(performance.now() + SLOW_MS)
      setSlowed(true)
      pop(word, 'slow time')
    } else {
      pop(word, `+${points}`)
    }
  })

  const ms = stats.end - stats.start
  const total = stats.correct + stats.wrong

  return (
    <div className="game">
      <div className="game-head">
        <div>
          <h2>Word rain</h2>
          <p className="muted">
            Clear falling words before they land. Clean words in a row build a multiplier; a blue word slows time, a big
            one is a boss.
          </p>
        </div>
      </div>

      <div className="game-hud">
        <Stat value={score} label="score" />
        <Stat value={level} label="level" />
        <span className={'combo' + (mult > 1 ? ' on' : '')} key={mult}>
          x{mult}
          <small>{combo} in a row</small>
        </span>
        <Hearts lives={lives} max={LIVES} />
        <span className="muted">best {Math.max(best, phase === 'over' ? score : 0)}</span>
      </div>

      <div className={'game-field' + (slowed ? ' slowed' : '')} ref={field}>
        {miss > 0 && <div className="game-flash" key={miss} aria-hidden />}
        {phase === 'playing' && cleared > 0 && cleared % WORDS_PER_LEVEL === 0 && (
          <div className="level-banner" key={level}>
            Level {level}
          </div>
        )}
        {drops.map((d) => {
          const active = d.id === target
          return (
            <span
              key={d.id}
              className={`drop ${d.kind}` + (active ? ' active' : '')}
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
        {pops.map((p) => (
          <span key={p.id} className="pop" style={{ left: `${p.x * 100}%`, top: `${Math.max(0, p.y)}px` }}>
            {p.text}
          </span>
        ))}

        {phase === 'ready' && (
          <Overlay
            title="Ready"
            detail="Three lives: a word that lands costs one, a boss costs two. Backspace fixes, Esc lets go of a word."
            action="Start"
            onAction={reset}
          />
        )}
        {phase === 'over' && (
          <Overlay
            title={score > best && best > 0 ? 'New best' : 'Game over'}
            big={score}
            detail={`level ${level} · ${cleared} words · ${Math.round(wpmOf(stats.correct, ms))} wpm · ${total ? Math.round((stats.correct / total) * 100) : 100}% accuracy`}
            action="Play again"
            onAction={reset}
          />
        )}
      </div>
    </div>
  )
}
