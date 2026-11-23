import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { SessionState } from '../engine/session'

interface Props {
  session: SessionState
  onChar: (ch: string) => void
  onBackspace: () => void
  disabled: boolean
}

export function TypingArea({ session, onChar, onBackspace, disabled }: Props) {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const cursorRef = useRef<HTMLSpanElement>(null)
  const [focused, setFocused] = useState(true)
  const [offset, setOffset] = useState(0)
  const handlers = useRef({ onChar, onBackspace })
  useLayoutEffect(() => {
    handlers.current = { onChar, onBackspace }
  })

  // Text is read from beforeinput/compositionend instead of keydown so that
  // characters produced by AltGr mappings, remappers and dead keys arrive as
  // the final character (e.g. "ä") rather than the physical key.
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    const onBeforeInput = (e: InputEvent) => {
      if (e.inputType === 'insertCompositionText') return
      e.preventDefault()
      if (e.inputType === 'deleteContentBackward') {
        handlers.current.onBackspace()
        return
      }
      if (e.inputType === 'insertText' && e.data) {
        for (const ch of e.data) handlers.current.onChar(ch)
      }
    }
    const onCompositionEnd = (e: CompositionEvent) => {
      if (e.data) for (const ch of e.data) handlers.current.onChar(ch)
      el.value = ''
    }
    el.addEventListener('beforeinput', onBeforeInput)
    el.addEventListener('compositionend', onCompositionEnd)
    return () => {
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

  const { target, typed, blocked } = session
  const pos = typed.length

  const chars = []
  for (let i = 0; i < target.length; i++) {
    const exp = target[i]
    let cls = 'ch pending'
    if (i < pos) cls = typed[i] === exp ? 'ch correct' : 'ch wrong'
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
