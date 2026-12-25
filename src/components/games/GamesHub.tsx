import { useEffect, useState, type ReactNode } from 'react'
import type { PathLang } from '../../course/lessons'
import { dayKey, type GameId, type GameResult, type Rewards } from '../../game/rewards'
import { Segmented } from '../Segmented'
import { KeyHunt } from './KeyHunt'
import { PhraseChain } from './PhraseChain'
import { SprintRace } from './SprintRace'
import { Survival } from './Survival'
import { WordRain } from './WordRain'

interface Props {
  rewards: Rewards
  defaultLang: PathLang
  onFinish: (r: GameResult) => void
}

interface GameInfo {
  id: GameId
  name: string
  blurb: string
  trains: string
  unit: string
  icon: ReactNode
}

const ICON = {
  rain: <path d="M5 3v6M10 6v8M15 2v5M5 13v2M15 11v5" />,
  sprint: <path d="M3 15h14M5 15l3-9 3 5 2-3 2 7" />,
  survival: <path d="M3 4h3v12H3zM9 10h8M13 6l4 4-4 4" />,
  hunt: <path d="M10 3v3M10 14v3M3 10h3M14 10h3M10 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6" />,
  chain: <path d="M7.5 12.5l5-5M6 9.5l-1.5 1.5a2.8 2.8 0 0 0 4 4L10 13.5M14 10.5l1.5-1.5a2.8 2.8 0 0 0-4-4L10 6.5" />,
  daily: <path d="M4 5h12v11H4zM4 8h12M7 3v3M13 3v3M8 12l1.5 1.5L12.5 10.5" />,
}

const GAMES: GameInfo[] = [
  {
    id: 'rain',
    name: 'Word rain',
    blurb: 'Clear falling words before they land. Combos, slow time and boss words.',
    trains: 'Word recognition, speed',
    unit: 'points',
    icon: ICON.rain,
  },
  {
    id: 'sprint',
    name: 'Sprint race',
    blurb: 'Race the ghost of your own best run on the same text.',
    trains: 'Steady top speed',
    unit: 'wpm',
    icon: ICON.sprint,
  },
  {
    id: 'survival',
    name: 'Survival',
    blurb: 'Stay ahead of a wall that keeps speeding up. Three typos and you are out.',
    trains: 'Accuracy under pressure',
    unit: 's',
    icon: ICON.survival,
  },
  {
    id: 'hunt',
    name: 'Key hunt',
    blurb: 'Single keys, numbers or symbols. Find each one without looking.',
    trains: 'Symbols, number row, reach',
    unit: 'keys',
    icon: ICON.hunt,
  },
  {
    id: 'chain',
    name: 'Phrase chain',
    blurb: 'Common word pairs in a row. One typo breaks the chain.',
    trains: 'Word combinations, rhythm',
    unit: 'points',
    icon: ICON.chain,
  },
]

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg className="game-icon" viewBox="0 0 20 20" aria-hidden>
      {children}
    </svg>
  )
}

export function GamesHub({ rewards, defaultLang, onFinish }: Props) {
  const [open, setOpen] = useState<GameId | null>(null)
  const [lang, setLang] = useState<PathLang>(defaultLang)
  const best = (g: GameId) => rewards.games[g]?.best ?? 0
  const todayBest = rewards.daily[dayKey()]

  // Esc always leaves the game; a run in progress is dropped, not recorded.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      setOpen(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (open) {
    const props = { lang, best: best(open), onFinish }
    return (
      <div className="game-run">
        <button className="back" onClick={() => setOpen(null)}>
          <span aria-hidden>‹</span> Games <kbd className="back-key">Esc</kbd>
        </button>
        {open === 'rain' && <WordRain {...props} />}
        {open === 'sprint' && <SprintRace lang={lang} rewards={rewards} onFinish={onFinish} />}
        {open === 'daily' && <SprintRace lang={lang} rewards={rewards} onFinish={onFinish} daily />}
        {open === 'survival' && <Survival {...props} />}
        {open === 'hunt' && <KeyHunt best={best('hunt')} onFinish={onFinish} />}
        {open === 'chain' && <PhraseChain {...props} />}
      </div>
    )
  }

  return (
    <div className="games">
      <div className="games-head">
        <div>
          <h2>Games</h2>
          <p className="muted">Every game counts toward your XP and your daily streak.</p>
        </div>
        <Segmented
          small
          label="Game language"
          value={lang}
          onChange={setLang}
          options={[
            { value: 'en', label: 'English' },
            { value: 'de', label: 'Deutsch' },
          ]}
        />
      </div>

      <button className="daily-card" onClick={() => setOpen('daily')}>
        <Icon>{ICON.daily}</Icon>
        <span className="daily-text">
          <span className="group-label">Daily challenge</span>
          <b>{todayBest ? `Today: ${todayBest} wpm. Beat it?` : "Today's text is waiting"}</b>
          <span className="muted">One new text a day. Race your best run of the day.</span>
        </span>
        <span className="chevron" aria-hidden>
          ›
        </span>
      </button>

      <div className="game-cards">
        {GAMES.map((g) => {
          const r = rewards.games[g.id]
          return (
            <button key={g.id} className={`game-card g-${g.id}`} onClick={() => setOpen(g.id)}>
              <Icon>{g.icon}</Icon>
              <b>{g.name}</b>
              <span className="game-blurb">{g.blurb}</span>
              <span className="game-meta">
                <span>{g.trains}</span>
                <span>
                  {r ? (
                    <>
                      best <b>{Math.round(r.best)}</b> {g.unit}
                    </>
                  ) : (
                    'new'
                  )}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
