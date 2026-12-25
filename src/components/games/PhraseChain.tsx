import { useEffect, useRef, useState } from 'react'
import { langData } from '../../course/generate'
import type { PathLang } from '../../course/lessons'
import type { GameResult } from '../../game/rewards'
import { Overlay, Stat } from './common'
import { FX_COLORS, Fx } from './fx'
import { useKeys } from './input'

interface Props {
  lang: PathLang
  best: number
  onFinish: (r: GameResult) => void
}

const ROUND_SEC = 60

function shuffled(lang: PathLang): string[] {
  const ps = [...langData(lang).phrases]
  for (let i = ps.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[ps[i], ps[j]] = [ps[j], ps[i]]
  }
  return ps
}

type Phase = 'ready' | 'playing' | 'over'

// Common word combinations, one after another. Each clean phrase adds a link
// and scores the chain length; one typo breaks the chain.
export function PhraseChain({ lang, best, onFinish }: Props) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [queue, setQueue] = useState(() => shuffled(lang))
  const [i, setI] = useState(0)
  const [pos, setPos] = useState(0)
  const [chain, setChain] = useState(0)
  const [longest, setLongest] = useState(0)
  const [score, setScore] = useState(0)
  const [broke, setBroke] = useState(0)
  const [left, setLeft] = useState(ROUND_SEC)
  const chars = useRef(0)
  const errors = useRef(0)
  const start = useRef(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const fieldRef = useRef<HTMLDivElement>(null)
  const fx = useRef<Fx | null>(null)

  useEffect(() => {
    if (!canvas.current) return
    const f = new Fx(canvas.current)
    fx.current = f
    return () => f.destroy()
  }, [])

  const mid = () => {
    const f = fieldRef.current
    return f ? { x: f.clientWidth / 2, y: f.clientHeight / 2 } : { x: 0, y: 0 }
  }

  const begin = () => {
    setQueue(shuffled(lang))
    setI(0)
    setPos(0)
    setChain(0)
    setLongest(0)
    setScore(0)
    setLeft(ROUND_SEC)
    chars.current = 0
    errors.current = 0
    start.current = performance.now()
    setPhase('playing')
  }

  const finishRef = useRef(() => {})
  useEffect(() => {
    finishRef.current = () => {
      setPhase('over')
      onFinish({
        game: 'chain',
        score,
        chars: chars.current,
        accuracy: (chars.current / Math.max(1, chars.current + errors.current)) * 100,
        seconds: ROUND_SEC,
        extra: { chain: longest },
      })
    }
  })

  useEffect(() => {
    if (phase !== 'playing') return
    const id = setInterval(() => {
      const l = ROUND_SEC - Math.floor((performance.now() - start.current) / 1000)
      setLeft(Math.max(0, l))
      if (l <= 0) finishRef.current()
    }, 200)
    return () => clearInterval(id)
  }, [phase])

  const phrase = queue[i % queue.length]

  useKeys((k) => {
    if (phase !== 'playing') {
      if (k === 'Enter') begin()
      return
    }
    if (k.length !== 1) return
    if (k !== phrase[pos]) {
      errors.current++
      if (chain > 0) fx.current?.splash(mid().x, mid().y, FX_COLORS.red)
      setChain(0)
      setPos(0)
      setBroke((b) => b + 1)
      return
    }
    chars.current++
    if (pos + 1 < phrase.length) {
      setPos(pos + 1)
      return
    }
    const c = chain + 1
    fx.current?.burst(mid().x, mid().y, FX_COLORS.purple, phrase.replace(/ /g, ''), 0.8 + Math.min(c, 10) * 0.08)
    setChain(c)
    setLongest((l) => Math.max(l, c))
    setScore((s) => s + c)
    setI(i + 1)
    setPos(0)
  })

  return (
    <div className="game">
      <div className="game-head">
        <div>
          <h2>Phrase chain</h2>
          <p className="muted">
            Words that often go together. Each clean phrase adds a link and scores the chain length; a typo breaks it.
          </p>
        </div>
      </div>

      <div className="game-hud">
        <Stat value={left} label="seconds" />
        <Stat value={score} label="score" />
        <Stat value={chain} label="chain" />
        <Stat value={longest} label="longest" />
        <span className="muted">best {best}</span>
      </div>

      <div className="chain-field" ref={fieldRef}>
        <canvas className="fx" ref={canvas} aria-hidden />
        <div className="chain-links" aria-hidden key={broke}>
          {Array.from({ length: Math.min(chain, 20) }, (_, n) => (
            <span key={n} className="link-dot" />
          ))}
        </div>
        {phase === 'playing' && (
          <>
            <div className="chain-phrase">
              <span className="done">{phrase.slice(0, pos)}</span>
              <span className="cur">{phrase[pos] === ' ' ? '\u00a0' : phrase[pos]}</span>
              <span>{phrase.slice(pos + 1)}</span>
            </div>
            <div className="chain-next">
              {[1, 2].map((n) => (
                <span key={n}>{queue[(i + n) % queue.length]}</span>
              ))}
            </div>
          </>
        )}
        {phase === 'ready' && (
          <Overlay
            title="Ready"
            detail={`${ROUND_SEC} seconds. No need to type a space after a phrase.`}
            action="Start"
            onAction={begin}
          />
        )}
        {phase === 'over' && (
          <Overlay
            title={score > best && best > 0 ? 'New best' : 'Time'}
            big={score}
            detail={`longest chain ${longest}`}
            action="Play again"
            onAction={begin}
          />
        )}
      </div>
    </div>
  )
}
