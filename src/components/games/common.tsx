import { useEffect, useRef, useState, type ReactNode } from 'react'

interface TickerProps {
  text: string
  pos: number
  // the char at pos was just mistyped
  wrong?: boolean
  // ghost cursor position in chars
  ghost?: number
  // everything before this char index is covered by the wall
  wall?: number
}

const BEHIND = 40
const AHEAD = 110

// One line of monospace text that slides left as you type, so the cursor stays
// put and the eye can rest. With a monospace font every char is 1ch wide, so
// positions are plain ch offsets and need no measuring.
export function Ticker({ text, pos, wrong, ghost, wall }: TickerProps) {
  const start = Math.max(0, pos - BEHIND)
  const end = Math.min(text.length, pos + AHEAD)
  const chars: ReactNode[] = []
  for (let i = start; i < end; i++) {
    const cls = i < pos ? 'done' : i === pos ? (wrong ? 'cur wrong' : 'cur') : 'next'
    chars.push(
      <span key={i} className={`tk ${cls}`}>
        {text[i] === ' ' ? '\u00a0' : text[i]}
      </span>,
    )
  }
  return (
    <div className="ticker">
      <div className="ticker-line" style={{ transform: `translateX(calc(var(--anchor) - ${pos}ch))` }}>
        {wall !== undefined && wall > start && <span className="ticker-wall" style={{ width: `${wall}ch` }} />}
        <span className="ticker-pad" style={{ width: `${start}ch` }} />
        {chars}
        {ghost !== undefined && (
          <span className="ticker-ghost" style={{ transform: `translateX(${ghost}ch)` }} aria-hidden />
        )}
        <span className="ticker-caret" style={{ transform: `translateX(${pos}ch)` }} aria-hidden />
      </div>
    </div>
  )
}

export function Hearts({ lives, max }: { lives: number; max: number }) {
  return (
    <span className="lives" aria-label={`${lives} of ${max} lives left`}>
      {Array.from({ length: max }, (_, i) => (
        <svg key={i} viewBox="0 0 16 14" className={i < lives ? 'on' : ''} aria-hidden>
          <path d="M8 13.2C3.2 9.6.8 7.1.8 4.5A3.7 3.7 0 0 1 8 2.9a3.7 3.7 0 0 1 7.2 1.6c0 2.6-2.4 5.1-7.2 8.7z" />
        </svg>
      ))}
      <span className="lives-label">lives</span>
    </span>
  )
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <span className="game-stat">
      <b>{value}</b> {label}
    </span>
  )
}

interface OverlayProps {
  title: string
  big?: ReactNode
  detail?: ReactNode
  action: string
  onAction: () => void
}

// Start and end screen, frosted over the playing field.
export function Overlay({ title, big, detail, action, onAction }: OverlayProps) {
  return (
    <div className="game-overlay">
      <span className="group-label">{title}</span>
      {big !== undefined && <span className="game-score">{big}</span>}
      {detail && <span className="muted overlay-detail">{detail}</span>}
      <button className="btn primary" onClick={onAction}>
        {action} <kbd className="on-accent">Enter</kbd>
      </button>
    </div>
  )
}

// Counts up to a new value over a moment, so score jumps read as gains.
export function Count({ value }: { value: number }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 400)
      const v = Math.round(a + (value - a) * (1 - (1 - t) ** 3))
      from.current = v
      setShown(v)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{shown}</>
}
