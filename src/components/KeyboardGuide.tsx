import {
  activeLayout,
  fingerHint,
  keyPos,
  needsAltGr,
  requiredShift,
  type KeyDef,
  type ShiftState,
} from '../engine/keyboard'

// A key on screen: a layout key, or a modifier with its width in key units.
type Cap = { key?: KeyDef; label?: string; w?: number; id: string }

const mod = (id: string, label: string, w: number): Cap => ({ id, label, w })

// Rows with modifiers at their real widths; every row adds up to 15 units.
function caps(): Cap[][] {
  const { rows, iso } = activeLayout()
  const keys = rows.map((r) => r.map((key): Cap => ({ key, id: `${key.row}-${key.col}` })))
  if (iso) {
    return [
      [...keys[0], mod('bksp', 'delete', 2)],
      [mod('tab', 'tab', 1.5), ...keys[1], mod('ret1', 'return', 1.5)],
      [mod('caps', 'caps', 1.75), ...keys[2], mod('ret2', '', 1.25)],
      [mod('shiftL', 'shift', 1.25), ...keys[3], mod('shiftR', 'shift', 2.75)],
    ]
  }
  const r1 = keys[1].map((c, i, a) => (i === a.length - 1 ? { ...c, w: 1.5 } : c))
  return [
    [...keys[0], mod('bksp', 'delete', 2)],
    [mod('tab', 'tab', 1.5), ...r1],
    [mod('caps', 'caps', 1.75), ...keys[2], mod('ret', 'return', 2.25)],
    [mod('shiftL', 'shift', 2.25), ...keys[3], mod('shiftR', 'shift', 2.75)],
  ]
}

interface Props {
  next: string | null
  held: ShiftState
  // tint every key by the finger that types it
  fingers?: boolean
  // keys a lesson introduces, outlined
  highlight?: string[]
}

export function KeyboardGuide({ next, held, fingers, highlight }: Props) {
  const target = next === null ? undefined : keyPos(next)
  const req = next === null ? null : requiredShift(next)
  const altgr = next !== null && needsAltGr(next)
  const hint = next === null ? null : fingerHint(next)
  const marked = new Set((highlight ?? []).map((c) => keyPos(c)).filter(Boolean))
  const hasAltGr = activeLayout().id !== 'us'

  const isHeld = (id: string) =>
    (id === 'shiftL' && (held === 'L' || held === 'both')) || (id === 'shiftR' && (held === 'R' || held === 'both'))
  const isReq = (id: string) => (id === 'shiftL' && req === 'L') || (id === 'shiftR' && req === 'R')

  return (
    <div className={'guide' + (fingers ? ' by-finger' : '')} aria-hidden>
      <div className="guide-kb">
        {caps().map((row, i) => (
          <div className="guide-row" key={i}>
            {row.map((c) => {
              const cls = ['gk']
              const k = c.key
              if (k) {
                cls.push(`f-${k.finger}`)
                if (k === target) cls.push('target')
                if (marked.has(k)) cls.push('marked')
                if ((k.row === 2 && k.col === 3) || (k.row === 2 && k.col === 6)) cls.push('bump')
              } else {
                cls.push('mod')
                if (isReq(c.id)) cls.push('target')
                if (isHeld(c.id)) cls.push(isReq(c.id) || req === null ? 'held' : 'held wrong')
                if (highlight?.includes(c.id === 'shiftL' ? 'Shift L' : c.id === 'shiftR' ? 'Shift R' : ''))
                  cls.push('marked')
              }
              return (
                <span key={c.id} className={cls.join(' ')} style={{ flexGrow: c.w ?? 1 }}>
                  {k ? <KeyLabel k={k} /> : c.label}
                </span>
              )
            })}
          </div>
        ))}
        <div className="guide-row">
          <span className="gk space-pad" style={{ flexGrow: 3.75 }} />
          <span className={'gk thumb' + (next === ' ' ? ' target' : '')} style={{ flexGrow: 6.25 }} />
          <span className={'gk mod' + (altgr ? ' target' : '')} style={{ flexGrow: 1.25 }}>
            {hasAltGr ? 'AltGr' : 'alt'}
          </span>
          <span className="gk space-pad" style={{ flexGrow: 3.75 }} />
        </div>
      </div>
      <p className="guide-hint">{hint ?? '\u00a0'}</p>
    </div>
  )
}

function KeyLabel({ k }: { k: KeyDef }) {
  const letter = /\p{L}/u.test(k.base) && k.shift === k.base.toUpperCase()
  return (
    <>
      {!letter && <small>{k.shift}</small>}
      {letter ? k.base.toUpperCase() : k.base}
      {k.altgr && <small className="ag">{k.altgr}</small>}
    </>
  )
}
