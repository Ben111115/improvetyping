import { useEffect, useRef, useState } from 'react'
import { langData } from '../../course/generate'
import type { PathLang } from '../../course/lessons'
import type { GameResult } from '../../game/rewards'
import { Hearts, Overlay, Stat, Ticker } from './common'
import { useKeys, wpmOf } from './input'

interface Props {
  lang: PathLang
  best: number
  onFinish: (r: GameResult) => void
}

const LIVES = 3
const START_WPM = 20
// The wall speeds up by 1 wpm every 4 seconds: 35 wpm at one minute, 50 at two.
const RAMP = 4
// Head start in chars before the wall reaches the text.
const GRACE = 14

const required = (sec: number) => START_WPM + sec / RAMP
// Chars the wall has covered after sec seconds: the integral of required(t) * 5 / 60.
const wallAt = (sec: number) => (5 / 60) * (START_WPM * sec + (sec * sec) / (2 * RAMP)) - GRACE

function words(lang: PathLang, n: number): string {
  const pool = langData(lang).freq.slice(0, 300)
  return Array.from({ length: n }, () => pool[Math.floor(Math.random() * pool.length)].toLowerCase()).join(' ')
}

type Phase = 'ready' | 'playing' | 'over'

export function Survival({ lang, best, onFinish }: Props) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [text, setText] = useState(() => words(lang, 60))
  const [pos, setPos] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [lives, setLives] = useState(LIVES)
  const [errors, setErrors] = useState(0)
  const [sec, setSec] = useState(0)
  const [cause, setCause] = useState<'wall' | 'lives'>('wall')
  const start = useRef(0)
  const posRef = useRef(0)
  const ended = useRef(false)

  const end = (why: 'wall' | 'lives', at: number) => {
    if (ended.current) return
    ended.current = true
    setCause(why)
    setPhase('over')
    onFinish({
      game: 'survival',
      score: Math.round(at),
      chars: posRef.current,
      accuracy: (posRef.current / Math.max(1, posRef.current + errors)) * 100,
      seconds: at,
    })
  }

  const reset = () => {
    setText(words(lang, 60))
    setPos(0)
    posRef.current = 0
    setLives(LIVES)
    setErrors(0)
    setSec(0)
    setWrong(false)
    ended.current = false
    start.current = 0
    setPhase('ready')
  }

  // The wall moves on its own clock once the first key is typed.
  const endRef = useRef(end)
  useEffect(() => {
    endRef.current = end
  })
  useEffect(() => {
    if (phase !== 'playing') return
    let raf = 0
    const tick = () => {
      if (start.current) {
        const s = (performance.now() - start.current) / 1000
        setSec(s)
        if (wallAt(s) >= posRef.current) {
          endRef.current('wall', s)
          return
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  useKeys((k) => {
    if (k === 'Enter') {
      if (phase === 'over') reset()
      else if (phase === 'ready') setPhase('playing')
      return
    }
    if (phase === 'over' || k.length !== 1) return
    if (phase === 'ready') setPhase('playing')
    if (!start.current) start.current = performance.now()
    if (k !== text[pos]) {
      setErrors((e) => e + 1)
      setWrong(true)
      const left = lives - 1
      setLives(left)
      if (left === 0) end('lives', (performance.now() - start.current) / 1000)
      return
    }
    setWrong(false)
    const next = pos + 1
    posRef.current = next
    setPos(next)
    // Endless: keep a few dozen words ahead.
    if (text.length - next < 150) setText((t) => `${t} ${words(lang, 30)}`)
  })

  const wall = phase === 'ready' ? undefined : wallAt(sec)
  const gap = wall === undefined ? null : Math.floor(pos - wall)
  const yours = sec > 2 ? Math.round(wpmOf(pos, sec * 1000)) : null

  return (
    <div className="game">
      <div className="game-head">
        <div>
          <h2>Survival</h2>
          <p className="muted">
            A wall follows your text and speeds up every few seconds. Stay ahead of it; three typos and you are out.
          </p>
        </div>
      </div>

      <div className="game-hud">
        <Stat value={Math.floor(sec)} label="seconds" />
        <Stat value={Math.round(required(sec))} label="wpm wall" />
        <Stat value={yours ?? '–'} label="wpm you" />
        <Hearts lives={lives} max={LIVES} />
        <span className={'ghost-lead' + (gap !== null && gap < 8 ? ' behind' : '')}>
          {gap === null ? `best ${best} s` : `${Math.max(0, gap)} chars ahead of the wall`}
        </span>
      </div>

      <div className="race-field">
        <Ticker text={text} pos={pos} wrong={wrong} wall={wall} />
        {phase === 'ready' && (
          <Overlay
            title="Ready"
            detail={`The wall starts at ${START_WPM} wpm and gains 1 wpm every ${RAMP} seconds.`}
            action="Start"
            onAction={() => setPhase('playing')}
          />
        )}
        {phase === 'over' && (
          <Overlay
            title={cause === 'wall' ? 'Caught by the wall' : 'Out of lives'}
            big={
              <>
                {Math.floor(sec)}
                <small> s</small>
              </>
            }
            detail={`The wall was at ${Math.round(required(sec))} wpm · ${Math.round(wpmOf(pos, sec * 1000))} wpm average${sec > best && best > 0 ? ' · new best' : ''}`}
            action="Try again"
            onAction={reset}
          />
        )}
      </div>
    </div>
  )
}
