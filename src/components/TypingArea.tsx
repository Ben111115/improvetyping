import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ShiftState } from '../engine/keyboard'
import type { SessionState } from '../engine/session'

interface Props {
  session: SessionState
  onChar: (ch: string, shift: ShiftState) => void
  onBackspace: () => void
  onShift?: (shift: ShiftState) => void
  disabled: boolean
}

function shiftState(held: { L: boolean; R: boolean }): ShiftState {
  if (held.L && held.R) return 'both'
  return held.L ? 'L' : held.R ? 'R' : 'none'
}

export function TypingArea({ session, onChar, onBackspace, onShift, disabled }: Props) {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const cursorRef = useRef<HTMLSpanElement>(null)
  const [focused, setFocused] = useState(true)
  const [offset, setOffset] = useState(0)
  const handlers = useRef({ onChar, onBackspace, onShift })
  useLayoutEffect(() => {
    handlers.current = { onChar, onBackspace, onShift }
  })

  // Text is read from beforeinput/compositionend instead of keydown so that
  // characters produced by AltGr mappings, remappers and dead keys arrive as
  // the final character (e.g. "ä") rather than the physical key.
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    // Which physical Shift keys are down. beforeinput carries no key info,
    // so this is tracked from keydown/keyup on the same element.
    const held = { L: false, R: false }
    const publish = () => handlers.current.onShift?.(shiftState(held))
    const onKey = (e: KeyboardEvent) => {
      const down = e.type === 'keydown'
      if (e.code === 'ShiftLeft') held.L = down
      else if (e.code === 'ShiftRight') held.R = down
      // Recover from a keyup that never arrived (e.g. released while the window was unfocused).
      else if (!e.getModifierState('Shift')) held.L = held.R = false
      publish()
    }
    const onBlur = () => {
      held.L = held.R = false
      publish()
    }
    const onBeforeInput = (e: InputEvent) => {
      if (e.inputType === 'insertCompositionText') return
      e.preventDefault()
      if (e.inputType === 'deleteContentBackward') {
        handlers.current.onBackspace()
        return
      }
      if (e.inputType === 'insertText' && e.data) {
        for (const ch of e.data) handlers.current.onChar(ch, shiftState(held))
      }
    }
    const onCompositionEnd = (e: CompositionEvent) => {
      if (e.data) for (const ch of e.data) handlers.current.onChar(ch, shiftState(held))
      el.value = ''
    }
    el.addEventListener('keydown', onKey)
    el.addEventListener('keyup', onKey)
    el.addEventListener('blur', onBlur)
    el.addEventListener('beforeinput', onBeforeInput)
    el.addEventListener('compositionend', onCompositionEnd)
    return () => {
      el.removeEventListener('keydown', onKey)
      el.removeEventListener('keyup', onKey)
      el.removeEventListener('blur', onBlur)
      el.removeEventListener('beforeinput', onBeforeInput)
      el.removeEventListener('compositionend', onCompositionEnd)
    }
  }, [])

  useEffect(() => {
    if (!disabled) inputRef.current?.focus()
  }, [disabled, session.target])

  // Scroll so the cursor's line is always the second visible line.
  useLayoutEffect(() => {
    const c = cursorRef.current
    if (!c) return
    const lineHeight = c.offsetHeight || 1
    setOffset(Math.max(0, c.offsetTop - lineHeight))
  }, [session.typed.length, session.target])

  const { target, typed, blocked, shiftMiss } = session
  const pos = typed.length
  const missed = new Set(shiftMiss)

  const chars = []
  for (let i = 0; i < target.length; i++) {
    const exp = target[i]
    let cls = 'ch pending'
    if (i < pos) cls = missed.has(i) ? 'ch shift-miss' : typed[i] === exp ? 'ch correct' : 'ch wrong'
    else if (i === pos) cls = blocked ? 'ch cursor blocked' : 'ch cursor'
    const shown = exp === ' ' && i < pos && typed[i] !== exp ? '·' : exp
    chars.push(
      <span key={i} ref={i === pos ? cursorRef : undefined} className={cls + (exp === ' ' ? ' space' : '')}>
        {shown}
      </span>,
    )
  }

  return (
    <div className={'typing-area' + (focused ? '' : ' unfocused')} onClick={() => inputRef.current?.focus()}>
      <textarea
        ref={inputRef}
        className="hidden-input"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-label="Typing input"
      />
      <div className="text-window">
        <div className="text-inner" style={{ transform: `translateY(-${offset}px)` }}>
          {chars}
        </div>
      </div>
      {!focused && !disabled && <div className="focus-hint">Click here to focus</div>}
    </div>
  )
}
