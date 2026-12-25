import { useEffect, useLayoutEffect, useRef } from 'react'

// Window key handling for games: single characters (space included) and
// Backspace/Enter. Escape belongs to the games hub, which uses it to leave.
// Inputs inside dialogs never reach here.
export function useKeys(handler: (key: string, e: KeyboardEvent) => void, active = true) {
  const ref = useRef(handler)
  useLayoutEffect(() => {
    ref.current = handler
  })
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.repeat) return
      if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return
      const k = e.key
      if (k.length !== 1 && k !== 'Backspace' && k !== 'Enter') return
      e.preventDefault()
      ref.current(k, e)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])
}

export const wpmOf = (chars: number, ms: number) => (ms > 0 ? chars / 5 / (ms / 60000) : 0)
