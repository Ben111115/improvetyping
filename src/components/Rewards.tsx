import { useEffect } from 'react'
import { DAILY_GOAL_SEC, levelOf, streak, type Rewards } from '../game/rewards'

export interface Toast {
  id: number
  kind: 'level' | 'badge' | 'best' | 'streak'
  title: string
  body: string
}

export function Flame({ lit = true }: { lit?: boolean }) {
  return (
    <svg className={'flame' + (lit ? ' lit' : '')} viewBox="0 0 14 18" aria-hidden>
      <path d="M7 17c3.3 0 5.7-2.3 5.7-5.5 0-2.6-1.6-4.4-2.9-5.9-.3 1.4-1 2.3-1.9 2.6C8.3 5.3 7.2 2.5 4.6 1c.4 2.4-.6 3.9-1.9 5.6C1.6 8 1.3 9.5 1.3 11.5 1.3 14.7 3.7 17 7 17Z" />
    </svg>
  )
}

export function Star({ on }: { on: boolean }) {
  return (
    <svg className={'star' + (on ? ' on' : '')} viewBox="0 0 12 12" aria-hidden>
      <path d="M6 .9l1.5 3.2 3.5.4-2.6 2.4.7 3.5L6 8.7l-3.1 1.7.7-3.5L1 4.5l3.5-.4z" />
    </svg>
  )
}

export function Stars({ n, size }: { n: number; size?: 'lg' }) {
  return (
    <span className={'stars' + (size ? ` ${size}` : '')} aria-label={`${n} of 3 stars`}>
      <Star on={n >= 1} />
      <Star on={n >= 2} />
      <Star on={n >= 3} />
    </span>
  )
}

function Ring({ value, size = 28 }: { value: number; size?: number }) {
  const r = size / 2 - 2.5
  const c = 2 * Math.PI * r
  return (
    <svg className="chip-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        className="ring-fill"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  )
}

interface ChipProps {
  rewards: Rewards
  // last XP gain, shown as a short float-up; key changes per gain
  gain: { amount: number; key: number } | null
  onClick: () => void
}

// Level and streak at a glance; opens the Progress page.
export function RewardsChip({ rewards, gain, onClick }: ChipProps) {
  const { level, into, span } = levelOf(rewards.xp)
  const s = streak(rewards)
  const todayDone = s.today >= DAILY_GOAL_SEC
  return (
    <button
      className="rewards-chip"
      onClick={onClick}
      title={`Level ${level}: ${into}/${span} XP to the next level. Streak ${s.current} days; today ${Math.floor(s.today / 60)}/${DAILY_GOAL_SEC / 60} min.`}
    >
      <span className="chip-level">
        <Ring value={into / span} />
        <b>{level}</b>
      </span>
      <span className={'chip-streak' + (todayDone ? ' done' : '')}>
        <Flame lit={s.current > 0 || todayDone} />
        {s.current}
      </span>
      {gain && gain.amount > 0 && (
        <span className="xp-float" key={gain.key}>
          +{gain.amount} XP
        </span>
      )}
    </button>
  )
}

function ToastIcon({ kind }: { kind: Toast['kind'] }) {
  if (kind === 'streak') return <Flame />
  if (kind === 'level')
    return (
      <svg viewBox="0 0 16 16" aria-hidden>
        <path d="M8 2v12M3 7l5-5 5 5" />
      </svg>
    )
  if (kind === 'best')
    return (
      <svg viewBox="0 0 16 16" aria-hidden>
        <path d="M2 11l4-4 3 3 5-6M10 4h4v4" />
      </svg>
    )
  return <Star on />
}

// Banners that slide in under the top bar and leave on their own.
export function Toasts({ toasts, onDone }: { toasts: Toast[]; onDone: (id: number) => void }) {
  const first = toasts[0]
  useEffect(() => {
    if (!first) return
    const t = setTimeout(() => onDone(first.id), 3800)
    return () => clearTimeout(t)
  }, [first, onDone])
  return (
    <div className="toasts" aria-live="polite">
      {first && (
        <button className={`toast t-${first.kind}`} key={first.id} onClick={() => onDone(first.id)}>
          <span className="toast-icon">
            <ToastIcon kind={first.kind} />
          </span>
          <span className="toast-text">
            <b>{first.title}</b>
            <span>{first.body}</span>
          </span>
        </button>
      )}
    </div>
  )
}
