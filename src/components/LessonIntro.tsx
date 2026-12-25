import { fingerName, keyPos, needsAltGr, requiredShift } from '../engine/keyboard'

interface Props {
  keys: string[]
  // the very first lesson also explains the home position
  first?: boolean
}

function describe(k: string): { cap: string; finger: string; color: string; extra?: string } {
  if (k === 'Shift L' || k === 'Shift R') {
    const left = k === 'Shift L'
    return {
      cap: 'shift',
      finger: `${left ? 'Left' : 'Right'} pinky`,
      color: 'pinky',
      extra: `Hold it for capitals typed with the ${left ? 'right' : 'left'} hand`,
    }
  }
  const p = keyPos(k)
  if (!p) return { cap: k, finger: '', color: '' }
  const req = requiredShift(k)
  const extras = [
    needsAltGr(k) ? 'with AltGr (right thumb)' : '',
    req ? `with ${req === 'L' ? 'Left' : 'Right'} Shift` : '',
  ]
  return {
    cap: /\p{L}/u.test(k) ? k.toUpperCase() : k,
    finger: fingerName(p),
    color: p.finger,
    extra: extras.filter(Boolean).join(', ') || undefined,
  }
}

// Shown above an intro lesson: each new key with the finger that types it.
export function LessonIntro({ keys, first }: Props) {
  return (
    <div className="intro">
      {first && (
        <p className="intro-tip">
          Rest your left fingers on <b>A S D F</b> and your right fingers on <b>J K L</b> and the key next to L. Feel
          the bumps on F and J with your index fingers: that is home. Thumbs rest on the space bar. Return to home after
          every key, and keep your eyes on the screen.
        </p>
      )}
      <div className="intro-keys">
        {keys.map((k) => {
          const d = describe(k)
          return (
            <div className="intro-key" key={k}>
              <span className={`intro-cap f-${d.color}`}>{d.cap}</span>
              <span className="intro-finger">
                <b>{d.finger}</b>
                {d.extra && <span>{d.extra}</span>}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
