import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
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
  const innerRef = useRef<HTMLDivElement>(null)
  const caretRef = useRef<HTMLSpanElement>(null)
  const caretPos = useRef({ x: 0, y: 0 })
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [focused, setFocused] = useState(true)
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

  const { target, typed, blocked, shiftMiss } = session
  const pos = typed.length
  const words = splitWords(target)

  // Caret and line scroll are written straight to the DOM after layout:
  // no extra React render per keystroke, and CSS transitions retarget from
  // the current on-screen position when keys come faster than they finish.
  useLayoutEffect(() => {
    const inner = innerRef.current
    const caret = caretRef.current
    if (!inner || !caret) return
    const ch = inner.querySelector<HTMLElement>(`[data-i="${pos}"]`)
    const last = inner.querySelector<HTMLElement>(`[data-i="${target.length - 1}"]`)
    // Work in whole lines: a char's offsetTop is its glyph box, which sits
    // inside the taller line box, so round down to the line it belongs to.
    const lineHeight = parseFloat(getComputedStyle(inner).lineHeight) || 1
    const ref = ch ?? last
    // At the very end the caret sits after the last char.
    const x = ch ? ch.offsetLeft : last ? last.offsetLeft + last.offsetWidth : 0
    const line = ref ? Math.floor((ref.offsetTop + 1) / lineHeight) : 0
    const y = line * lineHeight
    const lineChanged = y !== caretPos.current.y
    // Jump instead of sliding diagonally across the text when wrapping to a new line.
    caret.style.transition = lineChanged ? 'none' : ''
    caret.style.transform = `translate(${x}px, ${y}px)`
    caretPos.current = { x, y }
    // Keep the caret on the second visible line.
    inner.style.transform = `translateY(${-Math.max(0, line - 1) * lineHeight}px)`

    // Solid while typing, blinking only once idle.
    caret.classList.add('typing')
    clearTimeout(idleTimer.current)
    idleTimer.current = setTimeout(() => caret.classList.remove('typing'), 600)
  }, [pos, target])

  useEffect(() => () => clearTimeout(idleTimer.current), [])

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
        <div className="text-inner" ref={innerRef}>
          <span className={'caret' + (blocked ? ' blocked' : '')} ref={caretRef} aria-hidden />
          {words.map(({ text, start }) => (
            <Word
              key={start}
              text={text}
              start={start}
              marks={marks(text, start, typed, shiftMiss)}
              cursor={pos >= start && pos < start + text.length ? pos - start : -1}
              blocked={blocked && pos >= start && pos < start + text.length}
            />
          ))}
        </div>
      </div>
      {!focused && !disabled && <div className="focus-hint">Click here to focus</div>}
    </div>
  )
}

// Word plus its trailing space, with its offset in the full text.
function splitWords(text: string): { text: string; start: number }[] {
  const out: { text: string; start: number }[] = []
  const re = /\S*\s?/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) && m[0] !== '') out.push({ text: m[0], start: m.index })
  return out
}

// One letter per char: c correct, w wrong, m wrong Shift, p pending.
// A plain string so memo can compare words cheaply.
function marks(text: string, start: number, typed: string, shiftMiss: number[]): string {
  if (start >= typed.length) return ''
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const j = start + i
    if (j >= typed.length) out += 'p'
    else if (shiftMiss.includes(j)) out += 'm'
    else out += typed[j] === text[i] ? 'c' : 'w'
  }
  return out
}

const CLASS: Record<string, string> = { c: 'ch correct', w: 'ch wrong', m: 'ch shift-miss', p: 'ch pending' }

// Memoised so a keystroke only re-renders the word under the caret, not the whole text.
const Word = memo(function Word({
  text,
  start,
  marks,
  cursor,
  blocked,
}: {
  text: string
  start: number
  marks: string
  cursor: number
  blocked: boolean
}) {
  return (
    <span className="word">
      {[...text].map((exp, i) => {
        const m = marks[i] ?? 'p'
        let cls = CLASS[m]
        if (i === cursor) cls = blocked ? 'ch cursor blocked' : 'ch cursor'
        return (
          <span
            key={i}
            data-i={start + i}
            className={cls}
            title={m === 'm' ? 'Use the Shift key on the other hand' : undefined}
          >
            {exp === ' ' && m === 'w' ? '·' : exp}
          </span>
        )
      })}
    </span>
  )
})
