import { useEffect, useMemo, useRef, useState } from 'react'
import { activeLayout, fingerHint, lessonChar } from '../../engine/keyboard'
import type { GameResult } from '../../game/rewards'
import { Segmented } from '../Segmented'
import { Overlay, Stat } from './common'
import { FX_COLORS, Fx } from './fx'
import { useKeys } from './input'

interface Props {
  best: number
  onFinish: (r: GameResult) => void
}

type Set = 'letters' | 'numbers' | 'symbols' | 'all'

const ROUND_SEC = 60

// Every char the active layout can type, sorted into the four sets.
function charsFor(set: Set): string[] {
  const all = activeLayout()
    .rows.flat()
    .flatMap((k) => [k.base, k.shift, k.altgr])
    .filter((c) => c && c !== ' ' && lessonChar(c))
  const uniq = [...new Set(all)]
  const letters = uniq.filter((c) => /\p{Ll}/u.test(c))
  const numbers = uniq.filter((c) => /\d/.test(c))
  const symbols = uniq.filter((c) => !/[\p{L}\d]/u.test(c))
  return set === 'letters' ? letters : set === 'numbers' ? numbers : set === 'symbols' ? symbols : uniq
}

type Phase = 'ready' | 'playing' | 'over'

// One key at a time, as fast as you can find it without looking.
export function KeyHunt({ best, onFinish }: Props) {
  const [set, setSet] = useState<Set>('letters')
  const pool = useMemo(() => charsFor(set), [set])
  const [phase, setPhase] = useState<Phase>('ready')
  const [target, setTarget] = useState(() => pool[0])
  const [hits, setHits] = useState(0)
  const [misses, setMisses] = useState(0)
  const [missed, setMissed] = useState(false)
  const [left, setLeft] = useState(ROUND_SEC)
  const [pop, setPop] = useState(0)
  const shownAt = useRef(0)
  const [reaction, setReaction] = useState({ sum: 0, n: 0 })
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

  const blast = (color: string) => {
    const f = fieldRef.current
    if (f) fx.current?.burst(f.clientWidth / 2, f.clientHeight / 2 - 16, color, '', 1.2)
  }

  const pick = (prev?: string) => {
    let c = pool[Math.floor(Math.random() * pool.length)]
    while (pool.length > 1 && c === prev) c = pool[Math.floor(Math.random() * pool.length)]
    shownAt.current = performance.now()
    setMissed(false)
    setTarget(c)
    setPop((p) => p + 1)
  }

  const begin = () => {
    setHits(0)
    setMisses(0)
    setLeft(ROUND_SEC)
    setReaction({ sum: 0, n: 0 })
    start.current = performance.now()
    setPhase('playing')
    pick()
  }

  const finishRef = useRef(() => {})
  useEffect(() => {
    finishRef.current = () => {
      setPhase('over')
      onFinish({
        game: 'hunt',
        score: hits,
        chars: hits,
        accuracy: (hits / Math.max(1, hits + misses)) * 100,
        seconds: ROUND_SEC,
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

  useKeys((k) => {
    if (phase !== 'playing') {
      if (k === 'Enter') begin()
      return
    }
    if (k.length !== 1 || k === ' ') return
    if (k === target) {
      const ms = performance.now() - shownAt.current
      setReaction((r) => ({ sum: r.sum + ms, n: r.n + 1 }))
      setHits((h) => h + 1)
      blast(FX_COLORS.orange)
      pick(target)
    } else {
      setMisses((m) => m + 1)
      setMissed(true)
    }
  })

  const avg = reaction.n ? Math.round(reaction.sum / reaction.n) : null

  return (
    <div className="game">
      <div className="game-head">
        <div>
          <h2>Key hunt</h2>
          <p className="muted">One key at a time. Find it without looking down; after a miss the finger is shown.</p>
        </div>
        <Segmented
          small
          label="Keys"
          value={set}
          onChange={(s) => {
            setSet(s)
            setPhase('ready')
          }}
          options={[
            { value: 'letters', label: 'Letters' },
            { value: 'numbers', label: 'Numbers' },
            { value: 'symbols', label: 'Symbols' },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>

      <div className="game-hud">
        <Stat value={left} label="seconds" />
        <Stat value={hits} label="hits" />
        <Stat value={misses} label="misses" />
        <Stat value={avg ?? '–'} label="ms average" />
        <span className="muted">best {best}</span>
      </div>

      <div className="hunt-field" ref={fieldRef}>
        <canvas className="fx" ref={canvas} aria-hidden />
        {phase === 'playing' && (
          <>
            <span className={'hunt-key' + (missed ? ' missed' : '')} key={pop}>
              {target}
            </span>
            <span className="hunt-hint">{missed ? fingerHint(target) : '\u00a0'}</span>
          </>
        )}
        {phase === 'ready' && (
          <Overlay
            title="Ready"
            detail={`${ROUND_SEC} seconds, ${pool.length} keys in this set.`}
            action="Start"
            onAction={begin}
          />
        )}
        {phase === 'over' && (
          <Overlay
            title={hits > best && best > 0 ? 'New best' : 'Time'}
            big={
              <>
                {hits}
                <small> keys</small>
              </>
            }
            detail={`${misses} misses · ${avg ?? '–'} ms per key`}
            action="Play again"
            onAction={begin}
          />
        )}
      </div>
    </div>
  )
}
