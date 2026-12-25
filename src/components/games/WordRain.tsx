import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { langData } from '../../course/generate'
import type { PathLang } from '../../course/lessons'
import type { GameResult } from '../../game/rewards'
import { Count, Hearts, Overlay, Stat } from './common'
import { FX_COLORS, Fx } from './fx'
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

type Phase = 'ready' | 'countdown' | 'playing' | 'over'

const LIVES = 3
const WORDS_PER_LEVEL = 8
const SLOW_MS = 5000
const SLOW_FACTOR = 0.35
// A boss word arrives at the start of every third level.
const BOSS_EVERY = 3

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// A short horizontal shake for misses and landings; skipped for reduced motion.
function shake(el: HTMLElement | null, px: number) {
  if (!el || reducedMotion()) return
  el.animate(
    [
      { transform: 'translateX(0)' },
      { transform: `translateX(${-px}px)` },
      { transform: `translateX(${px * 0.7}px)` },
      { transform: `translateX(${-px * 0.4}px)` },
      { transform: 'translateX(0)' },
    ],
    { duration: 260, easing: 'ease-out' },
  )
}

const COLOR: Record<Kind, string> = { word: FX_COLORS.blue, slow: FX_COLORS.green, boss: FX_COLORS.red }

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
  const [count, setCount] = useState(3)
  const [aim, setAim] = useState(0)
  const [bossAt, setBossAt] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const fx = useRef<Fx | null>(null)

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
    setAim(0)
    setCount(3)
    setPhase('countdown')
  }

  useEffect(() => {
    if (!canvas.current) return
    const f = new Fx(canvas.current)
    fx.current = f
    return () => f.destroy()
  }, [])

  // 3, 2, 1, then the clock starts.
  useEffect(() => {
    if (phase !== 'countdown') return
    if (count === 0) {
      setStats({ correct: 0, wrong: 0, start: performance.now(), end: 0 })
      setPhase('playing')
      return
    }
    const t = setTimeout(() => setCount((c) => c - 1), 650)
    return () => clearTimeout(t)
  }, [phase, count])

  // Background rain: a drizzle while waiting, heavier with every level, slowed with time.
  useEffect(() => {
    fx.current?.setRain(phase === 'playing' ? 0.5 + level * 0.18 : 0.35, slowed ? SLOW_FACTOR : 1)
  }, [phase, level, slowed])

  // Centre of a word in field coordinates, for aiming and effects.
  const centre = (d: Drop) => {
    const el = els.current.get(d.id)
    return el ? { x: el.offsetLeft + el.offsetWidth / 2, y: d.y + el.offsetHeight / 2 } : null
  }
  const turretEl = useRef<HTMLDivElement>(null)
  // Pivot of the turret (see .turret in CSS: bottom 6px, origin 26px from its top of 34px).
  const pivot = () => {
    const f = field.current
    return { x: (f?.clientWidth ?? 0) / 2, y: (f?.clientHeight ?? 0) - 14 }
  }

  // Turn, recoil and fire. The barrel is 26px long; the shot leaves its tip.
  const fire = (word: Drop, last: boolean, points: number) => {
    const c = centre(word)
    if (!c) return
    const p = pivot()
    const a = Math.atan2(c.x - p.x, p.y - c.y)
    setAim((a * 180) / Math.PI)
    const ux = Math.sin(a)
    const uy = -Math.cos(a)
    if (!reducedMotion())
      turretEl.current?.animate([{ translate: `${-ux * 5}px ${-uy * 5}px` }, { translate: '0 0' }], {
        duration: 160,
        easing: 'cubic-bezier(.2,.8,.3,1)',
      })
    const color = COLOR[word.kind]
    // While the word is alive the shot tracks it as it falls.
    const aim = last ? () => c : () => centre(live.current.find((d) => d.id === word.id) ?? word) ?? c
    fx.current?.shoot(p.x + ux * 26, p.y + uy * 26, aim, color, {
      ghost: last ? word.text : undefined,
      onHit: (at) => {
        if (last) {
          fx.current?.burst(at.x, at.y, color, word.text, word.kind === 'boss' ? 2 : 1 + mult * 0.15)
          pop(word, word.kind === 'slow' ? 'slow time' : `+${points}`)
        } else if (!reducedMotion()) {
          els.current.get(word.id)?.animate(
            [
              { scale: '1.16', filter: 'brightness(1.4)' },
              { scale: '1', filter: 'none' },
            ],
            {
              duration: 200,
              easing: 'cubic-bezier(.3,1.5,.5,1)',
            },
          )
        }
      },
    })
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
    setBossAt((b) => b + 1)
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
          if (el) fx.current?.splash(el.offsetLeft + el.offsetWidth / 2, height - 4, FX_COLORS.red)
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
        shake(field.current, 10)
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
      if (k === 'Enter' && phase !== 'countdown') reset()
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
      shake(field.current, 4)
      return
    }
    setStats((s) => ({ ...s, correct: s.correct + 1 }))
    const t = typed + k
    const points = word.text.length * level * mult * (word.kind === 'boss' ? 3 : 1)
    // Every correct key fires a shot; the last one blows the word apart on impact.
    fire(word, t === word.text, points)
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
    setScore((s) => s + points)
    setCombo((c) => c + 1)
    if (word.kind === 'slow') {
      setSlowUntil(performance.now() + SLOW_MS)
      setSlowed(true)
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
        <Stat value={<Count value={score} />} label="score" />
        <Stat value={level} label="level" />
        <span className={'combo' + (mult > 1 ? ' on' : '')} key={mult}>
          x{mult}
          <small>{combo} in a row</small>
        </span>
        <Hearts lives={lives} max={LIVES} />
        <span className="muted">best {Math.max(best, phase === 'over' ? score : 0)}</span>
      </div>

      <div
        className={
          'game-field rain-field' +
          (slowed ? ' slowed' : '') +
          (mult >= 3 ? ' hot' : '') +
          (mult >= 5 ? ' blazing' : '') +
          (drops.some((d) => d.kind === 'boss') ? ' boss-alert' : '')
        }
        style={{ '--dusk': Math.min(1, (level - 1) / 9) } as React.CSSProperties}
        ref={field}
      >
        <canvas className="fx" ref={canvas} aria-hidden />
        <div className="turret" ref={turretEl} style={{ rotate: `${aim}deg` }} aria-hidden />
        {phase === 'playing' && bossAt > 0 && (
          <div className="boss-banner" key={bossAt}>
            Boss word
          </div>
        )}
        {phase === 'countdown' && (
          <div className="countdown" key={count}>
            {count || 'Go'}
          </div>
        )}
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
            detail="Three lives: a word that lands costs one, a boss costs two. Backspace fixes a letter; clear it to switch words. Esc leaves."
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
