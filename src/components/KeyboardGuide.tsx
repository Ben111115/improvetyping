import { fingerHint, requiredShift, type ShiftState } from '../engine/keyboard'

// [base, shifted] pairs, US QWERTY, with modifier keys at their real widths (in key units).
type Key = { base: string; shifted?: string; label?: string; w?: number; id?: string }

const pairs = (s: string): Key[] => s.split(' ').map((p) => ({ base: p[0], shifted: p[1] }))

const ROWS: Key[][] = [
  [...pairs('`~ 1! 2@ 3# 4$ 5% 6^ 7& 8* 9( 0) -_ =+'), { base: '', label: 'delete', w: 2, id: 'bksp' }],
  [
    { base: '', label: 'tab', w: 1.5, id: 'tab' },
    ...pairs('qQ wW eE rR tT yY uU iI oO pP [{ ]}'),
    { base: '\\', shifted: '|', w: 1.5 },
  ],
  [
    { base: '', label: 'caps', w: 1.75, id: 'caps' },
    ...pairs('aA sS dD fF gG hH jJ kK lL ;: \'"'),
    { base: '', label: 'return', w: 2.25, id: 'ret' },
  ],
  [
    { base: '', label: 'shift', w: 2.25, id: 'shiftL' },
    ...pairs('zZ xX cC vV bB nN mM ,< .> /?'),
    { base: '', label: 'shift', w: 2.75, id: 'shiftR' },
  ],
]

// Umlauts sit on their AltGr base key.
const BASE_OF: Record<string, string> = { ä: 'a', ö: 'o', ü: 'u', Ä: 'a', Ö: 'o', Ü: 'u' }

function baseKey(ch: string): string {
  return BASE_OF[ch] ?? ch.toLowerCase()
}

interface Props {
  next: string | null
  held: ShiftState
}

export function KeyboardGuide({ next, held }: Props) {
  const target = next === null ? null : baseKey(next)
  const shiftedTarget = next !== null ? ROWS.flat().find((k) => k.shifted === next) : undefined
  const req = next === null ? null : requiredShift(next)
  const hint = next === null ? null : fingerHint(next)

  const isTarget = (k: Key) => k.base !== '' && (k === shiftedTarget || k.base === target)
  const isHeld = (k: Key) =>
    (k.id === 'shiftL' && (held === 'L' || held === 'both')) || (k.id === 'shiftR' && (held === 'R' || held === 'both'))
  const isReq = (k: Key) => (k.id === 'shiftL' && req === 'L') || (k.id === 'shiftR' && req === 'R')

  return (
    <div className="guide" aria-hidden>
      <div className="guide-kb">
        {ROWS.map((row, i) => (
          <div className="guide-row" key={i}>
            {row.map((k) => {
              const cls = ['gk']
              if (k.label) cls.push('mod')
              if (isTarget(k)) cls.push('target')
              if (isReq(k)) cls.push('target')
              if (isHeld(k)) cls.push(isReq(k) || req === null ? 'held' : 'held wrong')
              if (k.base === 'f' || k.base === 'j') cls.push('bump')
              return (
                <span key={k.id ?? k.base} className={cls.join(' ')} style={{ flexGrow: k.w ?? 1 }}>
                  {k.label ??
                    (/[a-z]/.test(k.base) ? (
                      k.base.toUpperCase()
                    ) : (
                      <>
                        <small>{k.shifted}</small>
                        {k.base}
                      </>
                    ))}
                </span>
              )
            })}
          </div>
        ))}
        <div className="guide-row">
          <span className="gk space-pad" style={{ flexGrow: 3.75 }} />
          <span className={'gk' + (next === ' ' ? ' target' : '')} style={{ flexGrow: 6.25 }} />
          <span className="gk space-pad" style={{ flexGrow: 5 }} />
        </div>
      </div>
      <p className="guide-hint">{hint ?? '\u00a0'}</p>
    </div>
  )
}
