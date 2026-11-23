import { useEffect, useState } from 'react'
import { Practice } from './components/Practice'
import { SettingsPanel } from './components/SettingsPanel'
import { Stats } from './components/Stats'
import {
  bigramStatsFrom,
  errorKindsFrom,
  keyStatsFrom,
  mergeCounts,
  mergeStats,
  transitionStatsFrom,
  trigramStatsFrom,
} from './engine/metrics'
import { clear, emptyData, load, save } from './storage/store'
import type { Keystroke, SessionRecord } from './types'

type Tab = 'practice' | 'stats'

export default function App() {
  const [data, setData] = useState(load)
  const [tab, setTab] = useState<Tab>('practice')
  // Bumped to force a fresh run after settings change or data reset.
  const [runKey, setRunKey] = useState(0)

  useEffect(() => save(data), [data])

  const onComplete = (record: SessionRecord, strokes: Keystroke[]) => {
    setData((d) => ({
      ...d,
      sessions: [...d.sessions, record],
      keyStats: mergeStats(d.keyStats, keyStatsFrom(strokes)),
      bigramStats: mergeStats(d.bigramStats, bigramStatsFrom(strokes)),
      trigramStats: mergeStats(d.trigramStats, trigramStatsFrom(strokes)),
      transitionStats: mergeStats(d.transitionStats, transitionStatsFrom(strokes)),
      errorKinds: mergeCounts(d.errorKinds, errorKindsFrom(strokes)),
    }))
  }

  const best = data.sessions.reduce((m, s) => Math.max(m, s.wpm), 0)

  return (
    <div className="app">
      <header>
        <h1>
          type<span>drill</span>
        </h1>
        <nav className="seg">
          <button className={tab === 'practice' ? 'active' : ''} onClick={() => setTab('practice')}>
            Practice
          </button>
          <button className={tab === 'stats' ? 'active' : ''} onClick={() => setTab('stats')}>
            Stats
          </button>
        </nav>
      </header>

      <main>
        {tab === 'practice' ? (
          <>
            <SettingsPanel
              settings={data.settings}
              onChange={(settings) => {
                setData((d) => ({ ...d, settings }))
                setRunKey((k) => k + 1)
              }}
            />
            <Practice
              key={runKey}
              settings={data.settings}
              keyStats={data.keyStats}
              bigramStats={data.bigramStats}
              trigramStats={data.trigramStats}
              best={best}
              onComplete={onComplete}
            />
          </>
        ) : (
          <Stats
            sessions={data.sessions}
            keyStats={data.keyStats}
            bigramStats={data.bigramStats}
            trigramStats={data.trigramStats}
            transitionStats={data.transitionStats}
            errorKinds={data.errorKinds}
            onReset={() => {
              clear()
              setData({ ...emptyData(), settings: data.settings })
              setRunKey((k) => k + 1)
            }}
          />
        )}
      </main>
    </div>
  )
}
