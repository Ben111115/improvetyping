import { useEffect, useMemo, useRef, useState } from 'react'
import { hashId, langData, lessonText, seeded } from '../../course/generate'
import type { Lesson, PathLang } from '../../course/lessons'
import { activeLayout } from '../../engine/keyboard'
import { dayKey, type GameResult, type Rewards } from '../../game/rewards'
import { Segmented } from '../Segmented'
import { Overlay, Stat, Ticker } from './common'
import { useKeys, wpmOf } from './input'

interface Props {
  lang: PathLang
  rewards: Rewards
  onFinish: (r: GameResult) => void
  // the daily challenge: one text per day, raced against your best of the day
  daily?: boolean
}

const TRACKS = [1, 2, 3, 4, 5]

function trackText(lang: PathLang, n: number): string {
  const rng = seeded(hashId(`sprint:${lang}:${n}`))
  const words = langData(lang).freq.slice(0, 200)
  return Array.from({ length: 25 + n * 5 }, () => words[Math.floor(rng() * words.length)].toLowerCase()).join(' ')
}

function dailyText(lang: PathLang, day: string): string {
  const lesson = {
    id: `daily-${day}`,
    n: 0,
    title: '',
    focus: '',
    source: { kind: 'sentences' },
    speed: 1,
    accuracy: 95,
    words: 40,
    kind: 'practice',
    lang,
  } as Lesson
  return lessonText(lesson, seeded(hashId(`daily:${lang}:${day}`)))
}

type Phase = 'ready' | 'playing' | 'done'

// Race a ghost: the stored timeline of your best run on the same text.
export function SprintRace({ lang, rewards, onFinish, daily }: Props) {
  const [track, setTrack] = useState(1)
  const today = dayKey()
  const text = useMemo(() => (daily ? dailyText(lang, today) : trackText(lang, track)), [daily, lang, track, today])
  const ghostKey = daily
    ? `daily:${today}:${lang}:${activeLayout().id}`
    : `sprint:${lang}:${activeLayout().id}:${track}`
  const ghost = rewards.ghosts[ghostKey]

  const [phase, setPhase] = useState<Phase>('ready')
  const [pos, setPos] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [errors, setErrors] = useState(0)
  const [now, setNow] = useState(0)
  const start = useRef(0)
  const times = useRef<number[]>([])
  const [result, setResult] = useState<{ ms: number; wpm: number; acc: number; beat: number | null } | null>(null)

  const reset = () => {
    setPhase('ready')
    setPos(0)
    setErrors(0)
    setWrong(false)
    setNow(0)
    times.current = []
    start.current = 0
  }

  // A clock for the ghost and the live figures; stops when the race ends.
  useEffect(() => {
    if (phase !== 'playing') return
    let raf = 0
    const tick = () => {
      if (start.current) setNow(performance.now() - start.current)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  useKeys((k) => {
    if (k === 'Enter') {
      if (phase === 'done') reset()
      else if (phase === 'ready') setPhase('playing')
      return
    }
    if (k === 'Escape') {
      reset()
      return
    }
    if (phase === 'done' || k.length !== 1) return
    if (phase === 'ready') setPhase('playing')
    const t = performance.now()
    if (!start.current) start.current = t
    if (k !== text[pos]) {
      setErrors((e) => e + 1)
      setWrong(true)
      return
    }
    setWrong(false)
    times.current.push(Math.round(t - start.current))
    const next = pos + 1
    setPos(next)
    if (next < text.length) return
    const ms = t - start.current
    const wpm = wpmOf(text.length, ms)
    const acc = (text.length / (text.length + errors)) * 100
    const ghostMs = ghost?.[ghost.length - 1]
    const beat = ghostMs !== undefined ? ghostMs - ms : null
    setResult({ ms, wpm, acc, beat })
    setPhase('done')
    onFinish({
      game: daily ? 'daily' : 'sprint',
      score: Math.round(wpm),
      chars: text.length,
      accuracy: acc,
      seconds: ms / 1000,
      extra: { beatGhost: beat !== null && beat > 0 ? 1 : 0 },
      ghost: { key: ghostKey, times: [...times.current] },
    })
  })

  // Ghost position: how many chars your best run had typed at this moment.
  let ghostPos: number | undefined
  if (ghost && phase !== 'ready') {
    let lo = 0
    while (lo < ghost.length && ghost[lo] <= now) lo++
    ghostPos = lo
  }
  const lead = ghostPos !== undefined ? pos - ghostPos : null
  const liveWpm = now > 1500 ? Math.round(wpmOf(pos, now)) : null
  const past = Object.entries(rewards.daily)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .slice(0, 7)

  return (
    <div className="game">
      <div className="game-head">
        <div>
          <h2>{daily ? 'Daily challenge' : 'Sprint race'}</h2>
          <p className="muted">
            {daily
              ? `A new text every day. Race your best run of today${rewards.daily[today] ? ` (${rewards.daily[today]} wpm)` : ''}.`
              : 'Race the ghost of your best run on the same text. Beat it and it becomes the new ghost.'}
          </p>
        </div>
        {!daily && (
          <Segmented
            small
            label="Track"
            value={track}
            onChange={(t) => {
              setTrack(t)
              reset()
            }}
            options={TRACKS.map((t) => ({ value: t, label: `Track ${t}` }))}
          />
        )}
      </div>

      <div className="game-hud">
        <Stat value={liveWpm ?? '–'} label="wpm" />
        <Stat value={`${Math.round((pos / text.length) * 100)}%`} label="done" />
        <Stat value={errors} label="errors" />
        {ghost ? (
          <span className={'ghost-lead' + (lead !== null && lead < 0 ? ' behind' : '')}>
            {lead === null ? 'Ghost ready' : lead >= 0 ? `${lead} ahead of ghost` : `${-lead} behind ghost`}
          </span>
        ) : (
          <span className="muted">No ghost yet: your first run sets it.</span>
        )}
      </div>

      <div className="race-field">
        <Ticker text={text} pos={pos} wrong={wrong} ghost={ghostPos} />
        <div className="race-progress" aria-hidden>
          <span className="you" style={{ transform: `scaleX(${pos / text.length})` }} />
          {ghostPos !== undefined && (
            <span className="ghost" style={{ transform: `translateX(${(ghostPos / text.length) * 100}%)` }} />
          )}
        </div>
        {phase === 'ready' && (
          <Overlay
            title={ghost ? 'Ghost loaded' : 'Ready'}
            detail="Start typing to begin. Mistakes have to be fixed before the cursor moves on."
            action="Start"
            onAction={() => setPhase('playing')}
          />
        )}
        {phase === 'done' && result && (
          <Overlay
            title={result.beat === null ? 'First run' : result.beat > 0 ? 'Ghost beaten' : 'Ghost wins'}
            big={
              <>
                {Math.round(result.wpm)}
                <small> wpm</small>
              </>
            }
            detail={
              <>
                {(result.ms / 1000).toFixed(1)} s · {result.acc.toFixed(1)}% accuracy
                {result.beat !== null &&
                  ` · ${Math.abs(result.beat / 1000).toFixed(1)} s ${result.beat > 0 ? 'faster' : 'slower'} than the ghost`}
              </>
            }
            action="Race again"
            onAction={reset}
          />
        )}
      </div>

      {daily && past.length > 0 && (
        <div className="daily-history">
          {past.map(([d, w]) => (
            <span key={d} className={d === today ? 'today' : ''}>
              <b>{w}</b> wpm
              <small>{d === today ? 'today' : d.slice(5)}</small>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
