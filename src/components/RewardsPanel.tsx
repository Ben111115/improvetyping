import { useState } from 'react'
import { BADGES, DAILY_GOAL_SEC, calendar, levelOf, streak, type GameId, type Rewards } from '../game/rewards'
import { Flame, Star } from './Rewards'

const GAME_NAMES: Record<GameId, { name: string; unit: string }> = {
  rain: { name: 'Word rain', unit: 'points' },
  sprint: { name: 'Sprint race', unit: 'wpm' },
  survival: { name: 'Survival', unit: 's' },
  hunt: { name: 'Key hunt', unit: 'keys' },
  chain: { name: 'Phrase chain', unit: 'points' },
  daily: { name: 'Daily challenge', unit: 'wpm' },
}

const WEEKS = 16

// One cell per day, Monday first, today in the last column.
function Calendar({ rewards }: { rewards: Rewards }) {
  const cells = calendar(rewards, WEEKS)
  return (
    <div className="calendar" role="img" aria-label="Practice per day, last 16 weeks">
      {cells.map((c) => (
        <span
          key={c.key}
          className={`cal-day l${c.level}`}
          title={c.level < 0 ? undefined : `${c.key}: ${Math.round(c.sec / 60)} min`}
        />
      ))}
    </div>
  )
}

export function RewardsPanel({ rewards }: { rewards: Rewards }) {
  const { level, into, span } = levelOf(rewards.xp)
  const s = streak(rewards)
  const earned = BADGES.filter((b) => rewards.badges[b.id])
  const todayMin = Math.floor(s.today / 60)
  const goalMin = DAILY_GOAL_SEC / 60

  return (
    <section className="rewards">
      <div className="rewards-top">
        <div className="card reward-card">
          <span className="group-label">Level</span>
          <div className="reward-big">
            <b>{level}</b>
            <span className="muted">
              {into}/{span} XP
            </span>
          </div>
          <div className="xp-bar" aria-hidden>
            <span style={{ transform: `scaleX(${into / span})` }} />
          </div>
          <span className="muted small">
            {rewards.xp} XP in total. A word typed is worth 1 XP, less with errors; passing and goal speed add more.
          </span>
        </div>

        <div className="card reward-card">
          <span className="group-label">Streak</span>
          <div className="reward-big">
            <Flame lit={s.current > 0} />
            <b>{s.current}</b>
            <span className="muted">
              {s.current === 1 ? 'day' : 'days'} · best {s.best}
            </span>
          </div>
          <div className="xp-bar today" aria-hidden>
            <span style={{ transform: `scaleX(${Math.min(1, s.today / DAILY_GOAL_SEC)})` }} />
          </div>
          <span className="muted small">
            Today {Math.min(todayMin, goalMin)}/{goalMin} min. Lessons, practice and games all count.
          </span>
          <Calendar rewards={rewards} />
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3>Badges</h3>
          <span className="muted">
            {earned.length}/{BADGES.length}
          </span>
        </div>
        <div className="badges">
          {BADGES.map((b) => {
            const at = rewards.badges[b.id]
            return (
              <div className={'badge' + (at ? ' earned' : '')} key={b.id} title={b.description}>
                <span className={`badge-medal g-${b.group}`}>
                  <Star on={!!at} />
                </span>
                <b>{b.title}</b>
                <span>{b.description}</span>
              </div>
            )
          })}
        </div>
      </div>

      <div className="card">
        <h3>Game records</h3>
        <div className="game-records">
          {(Object.keys(GAME_NAMES) as GameId[]).map((g) => {
            const r = rewards.games[g]
            return (
              <div key={g} className="game-record">
                <span>{GAME_NAMES[g].name}</span>
                <b>
                  {r ? Math.round(r.best) : '–'}
                  {r && <small> {GAME_NAMES[g].unit}</small>}
                </b>
                <span className="muted small">{r ? `${r.plays} played` : 'not played yet'}</span>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

// Wipes all progress after an inline confirmation; settings such as the layout stay.
export function StartOver({ onConfirm }: { onConfirm: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <section className="card start-over">
      <div>
        <h3>Start over</h3>
        <p className="muted">
          Clears lessons, pace, runs, key statistics, XP, streak, badges and game records. Your settings and keyboard
          layout stay.
        </p>
      </div>
      {asking ? (
        <div className="start-over-actions">
          <button className="btn" onClick={() => setAsking(false)}>
            Cancel
          </button>
          <button
            className="btn destructive"
            onClick={() => {
              setAsking(false)
              onConfirm()
            }}
          >
            Delete everything
          </button>
        </div>
      ) : (
        <button className="btn" onClick={() => setAsking(true)}>
          Start over…
        </button>
      )}
    </section>
  )
}
