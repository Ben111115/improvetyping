import { useLayoutEffect, useRef, useState } from 'react'

export interface SegOption<T> {
  value: T
  label: string
  title?: string
}

interface Props<T> {
  value: T
  options: SegOption<T>[]
  onChange: (v: T) => void
  small?: boolean
  label?: string
}

// Segmented control whose selection thumb slides from the old segment to the
// new one, so the eye can follow the change instead of seeing a jump.
export function Segmented<T extends string | number>({ value, options, onChange, small, label }: Props<T>) {
  const ref = useRef<HTMLDivElement>(null)
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null)
  const [animate, setAnimate] = useState(false)
  const index = options.findIndex((o) => o.value === value)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const btn = el.querySelectorAll('button')[index]
      setThumb(btn ? { x: btn.offsetLeft, w: btn.offsetWidth } : null)
    }
    measure()
    // Widths change when the font loads or the layout reflows.
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [index, options.length])

  // Enable the slide only after the first placement, so it does not fly in on mount.
  useLayoutEffect(() => {
    if (thumb && !animate) requestAnimationFrame(() => setAnimate(true))
  }, [thumb, animate])

  return (
    <div className={'seg' + (small ? ' small' : '')} ref={ref} role="radiogroup" aria-label={label}>
      {thumb && (
        <span
          className={'seg-thumb' + (animate ? ' animate' : '')}
          style={{ transform: `translateX(${thumb.x}px)`, width: thumb.w }}
          aria-hidden
        />
      )}
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === value}
          className={o.value === value ? 'active' : ''}
          title={o.title}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
