import { useEffect, useLayoutEffect, useRef } from 'react'
import { accuracy, correctChars, wpm } from '../engine/metrics'
import type { SessionState } from '../engine/session'

interface Props {
  session: SessionState
  // null when the run is not timed
  timeLimitMs: number | null
  wordsDone: number
  wordTarget: number | null
}

// Below this, WPM is mostly noise (two quick keys read as 150 wpm).
const WARMUP_MS = 2000
const WARMUP_CHARS = 8
// Time constant of the smoothing: the shown value covers ~63% of a change in this time.
const TAU_MS = 600

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function LiveStats({ session, timeLimitMs, wordsDone, wordTarget }: Props) {
  const wpmRef = useRef<HTMLElement>(null)
  const timeRef = useRef<HTMLElement>(null)
  // Latest session for the frame loop, without restarting it on every key.
  const sessionRef = useRef(session)
  useLayoutEffect(() => {
    sessionRef.current = session
  })

  const running = session.startTime !== null && session.endTime === null

  // One rAF loop drives WPM and the clock. Values go straight into the DOM so
  // the 60 fps updates never re-render React, and WPM eases toward the measured
  // value instead of jumping each tick.
  useEffect(() => {
    const wpmEl = wpmRef.current
    const timeEl = timeRef.current
    if (!wpmEl || !timeEl) return
    if (!running) {
      wpmEl.textContent = '–'
      timeEl.textContent = timeLimitMs !== null ? String(Math.round(timeLimitMs / 1000)) : '0'
      return
    }
    let shown: number | null = null
    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const s = sessionRef.current
      const elapsed = now - (s.startTime ?? now)
      const correct = correctChars(s.target, s.typed, s.shiftMiss)
      if (elapsed >= WARMUP_MS && s.typed.length >= WARMUP_CHARS) {
        const measured = wpm(correct, elapsed)
        const dt = now - last
        // Start from the measured value, then follow it with exponential smoothing.
        shown = shown === null || reduceMotion() ? measured : shown + (measured - shown) * (1 - Math.exp(-dt / TAU_MS))
        const text = String(Math.round(shown))
        if (wpmEl.textContent !== text) wpmEl.textContent = text
      }
      const secs =
        timeLimitMs !== null ? Math.max(0, Math.ceil((timeLimitMs - elapsed) / 1000)) : Math.floor(elapsed / 1000)
      const t = String(secs)
      if (timeEl.textContent !== t) timeEl.textContent = t
      last = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running, timeLimitMs])

  const started = session.strokes.length > 0

  return (
    <div className="live">
      <span className="stat">
        <b ref={wpmRef}>–</b>
        wpm
      </span>
      <span className="stat">
        <b>{started ? `${Math.round(accuracy(session.strokes))}%` : '–'}</b>
        acc
      </span>
      <span className="stat">
        <b ref={timeRef} />s
      </span>
      {wordTarget !== null && (
        <span className="stat">
          <b>{wordsDone}</b>/{wordTarget}
        </span>
      )}
    </div>
  )
}
