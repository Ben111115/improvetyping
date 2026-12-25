import { useEffect, useRef, type ReactNode } from 'react'
import { Stars } from './Rewards'

interface Props {
  open: boolean
  onClose: () => void
}

function Row({ sample, children }: { sample: ReactNode; children: ReactNode }) {
  return (
    <div className="help-row">
      <span className="help-sample">{sample}</span>
      <span>{children}</span>
    </div>
  )
}

const ch = (cls: string, text: string) => <span className={`ch ${cls}`}>{text}</span>
const key = (cls: string, text = '') => <span className={`gk help-key ${cls}`}>{text}</span>
const tile = (cls: string, n: number, stars = 0) => (
  <span className={`ltile help-tile ${cls}`}>
    <span className="tile-n">{n}</span>
    {stars > 0 && <Stars n={stars} />}
  </span>
)

// Explains every colour and mark in one place.
export function HelpSheet({ open, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="help"
      onClose={onClose}
      // Keeps Enter/Esc from reaching the page's own shortcuts behind the sheet.
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      aria-labelledby="help-title"
    >
      <div className="help-body">
        <header className="help-head">
          <h2 id="help-title">What the colours mean</h2>
          <button className="help-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 12 12" aria-hidden>
              <path d="M3 3l6 6M9 3l-6 6" />
            </svg>
          </button>
        </header>

        <section>
          <h3>In the text</h3>
          <Row sample={ch('pending', 'next')}>Still to type.</Row>
          <Row sample={ch('correct', 'done')}>Typed correctly.</Row>
          <Row sample={ch('wrong', 'x')}>Wrong key. Counts against accuracy.</Row>
          <Row sample={ch('shift-miss', 'A')}>
            Right key, wrong Shift: you held the Shift on the same hand. Hold the Shift on the other side with its
            pinky. Counts as an error.
          </Row>
          <Row sample={<span className="help-caret blocked" />}>
            Red cursor: <i>Stop on error</i> is on, fix the key before moving on.
          </Row>
        </section>

        <section>
          <h3>The Shift rule</h3>
          <p>
            Capitals and symbols need the Shift on the opposite hand: <b>A</b> (left hand) takes <b>Right Shift</b>,{' '}
            <b>J</b> (right hand) takes <b>Left Shift</b>. Holding one Shift through a whole word in capitals is fine.
            It is always on in Shift and symbol lessons, and a switch in Practice.
          </p>
        </section>

        <section>
          <h3>Keyboard guide</h3>
          <Row sample={key('target', 'F')}>The next key to press.</Row>
          <Row sample={key('mod target', 'shift')}>The Shift to hold for it.</Row>
          <Row sample={key('mod held', 'shift')}>Shift you are holding, correct side.</Row>
          <Row sample={key('mod held wrong', 'shift')}>Shift you are holding, wrong side.</Row>
          <Row sample={key('marked', 'J')}>New keys in this lesson.</Row>
          <Row
            sample={
              <span className="by-finger help-fingers">
                {key('f-pinky')}
                {key('f-ring')}
                {key('f-middle')}
                {key('f-index')}
              </span>
            }
          >
            Finger colours in beginner lessons: pinky, ring, middle, index. Thumbs take the space bar.
          </Row>
        </section>

        <section>
          <h3>Learning path</h3>
          <Row sample={tile('current', 4)}>Up next. Press Enter to start.</Row>
          <Row sample={tile('started', 5)}>Tried, not passed yet.</Row>
          <Row sample={tile('passed', 1, 1)}>Passed: speed and accuracy reached at your current pace.</Row>
          <Row sample={tile('passed', 2, 2)}>Second star: passed with 98% accuracy or more.</Row>
          <Row sample={tile('passed', 3, 3)}>Third star: typed at your goal speed. Something to come back for.</Row>
          <Row sample={tile('kind-test', 6)}>Test at the end of a unit.</Row>
          <p>
            A lesson passes with its accuracy (90-96%) and a target speed scaled from your <b>pace</b>. The pace rises
            1-2 wpm with each pass, up to your <b>goal</b>, and eases off after a few slow runs.
          </p>
        </section>

        <section>
          <h3>Word rain</h3>
          <Row
            sample={
              <span className="lives">
                <svg viewBox="0 0 16 14" className="on" aria-hidden>
                  <path d="M8 13.2C3.2 9.6.8 7.1.8 4.5A3.7 3.7 0 0 1 8 2.9a3.7 3.7 0 0 1 7.2 1.6c0 2.6-2.4 5.1-7.2 8.7z" />
                </svg>
              </span>
            }
          >
            Lives. A word that reaches the ground costs one; at zero the game ends.
          </Row>
          <Row
            sample={
              <span className="drop help-drop active">
                <span className="drop-done">wo</span>rd
              </span>
            }
          >
            The word you are typing. The first letter picks the lowest word starting with it.
          </Row>
          <p>Score is word length × level. Every 8 words the level goes up: faster, and longer words.</p>
        </section>

        <section>
          <h3>Keys</h3>
          <Row sample={<kbd>Enter</kbd>}>Start the next lesson, or go on after a result.</Row>
          <Row sample={<kbd>Tab</kbd>}>New text for the same lesson.</Row>
          <Row sample={<kbd>Esc</kbd>}>New text; in the game, let go of the word you are typing.</Row>
          <Row sample={<kbd>⌫</kbd>}>Fix a mistake (if allowed in Practice settings).</Row>
        </section>
      </div>
    </dialog>
  )
}
