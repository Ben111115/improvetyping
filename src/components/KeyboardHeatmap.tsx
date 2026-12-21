import { useState } from 'react'
import { avgLatency, errorRate, globalAvgLatency } from '../engine/metrics'
import type { KeyStat, StatMap } from '../types'
import { Segmented } from './Segmented'

// US QWERTY: [base, shifted]
const ROWS: [string, string][][] = [
  '`~ 1! 2@ 3# 4$ 5% 6^ 7& 8* 9( 0) -_ =+'.split(' ').map((p) => [p[0], p[1]]),
  'qQ wW eE rR tT yY uU iI oO pP [{ ]} \\|'.split(' ').map((p) => [p[0], p[1]]),
  'aA sS dD fF gG hH jJ kK lL ;: \'"'.split(' ').map((p) => [p[0], p[1]]),
  'zZ xX cC vV bB nN mM ,< .> /?'.split(' ').map((p) => [p[0], p[1]]),
]
// AltGr layer from the user's mapping.
const ALTGR: Record<string, string> = { a: 'ä', o: 'ö', u: 'ü' }
const ROW_INDENT = [0, 0.75, 1.1, 1.6]

type Metric = 'errors' | 'speed'

function combine(map: StatMap, keys: string[]): KeyStat | null {
  const out: KeyStat = { attempts: 0, errors: 0, totalLatency: 0, latencyCount: 0 }
  for (const k of keys) {
    const s = map[k]
    if (!s) continue
    out.attempts += s.attempts
    out.errors += s.errors
    out.totalLatency += s.totalLatency
    out.latencyCount += s.latencyCount
  }
  return out.attempts >= 1 ? out : null
}

// Single-hue sequential ramp between theme-aware endpoints defined in CSS.
function rampColor(t: number): string {
  const x = Math.max(0, Math.min(1, t))
  return `color-mix(in oklch, var(--heat-high) ${Math.round(x * 100)}%, var(--heat-low))`
}

function heatStyle(t: number) {
  return { background: rampColor(t), color: t > 0.55 ? '#fff' : 'var(--text)' }
}

function weakness(s: KeyStat, metric: Metric, globalLat: number | null): number {
  if (metric === 'errors') return errorRate(s) / 0.12
  const lat = avgLatency(s)
  if (!lat || !globalLat) return 0
  // 0 at global average or faster, 1 at 1.8x average.
  return (lat / globalLat - 1) / 0.8
}

function describe(label: string, s: KeyStat | null): string {
  if (!s) return `${label}: no data`
  const lat = avgLatency(s)
  return `${label}: ${(errorRate(s) * 100).toFixed(1)}% errors, ${lat ? Math.round(lat) + ' ms' : 'n/a'}, ${Math.round(s.attempts)} presses`
}

export function KeyboardHeatmap({ keyStats, shiftStats = {} }: { keyStats: StatMap; shiftStats?: StatMap }) {
  const [metric, setMetric] = useState<Metric>('errors')
  const g = globalAvgLatency(keyStats)

  const keyCell = (base: string, shifted: string) => {
    const s = combine(keyStats, [base, shifted])
    const alt = ALTGR[base]
    const altStat = alt ? combine(keyStats, [alt]) : null
    return (
      <div
        key={base}
        className={'kb-key' + (s ? '' : ' nodata')}
        style={s ? heatStyle(weakness(s, metric, g)) : undefined}
        title={describe(base, s)}
      >
        <span className="kb-main">{/[a-z]/.test(base) ? base.toUpperCase() : base}</span>
        {!/[a-z]/.test(base) && <span className="kb-shift">{shifted}</span>}
        {alt && (
          <span
            className={'kb-alt' + (altStat ? '' : ' nodata')}
            style={altStat ? heatStyle(weakness(altStat, metric, g)) : undefined}
            title={describe(`AltGr+${base} (${alt})`, altStat)}
          >
            {alt}
          </span>
        )}
      </div>
    )
  }

  // Shift keys are coloured by capitals and symbols that needed them, wrong-hand Shift counting as an error.
  const shiftCell = (side: 'L' | 'R') => {
    const st = shiftStats[side]
    const s = st && st.attempts >= 1 ? st : null
    const label = side === 'L' ? 'Left Shift' : 'Right Shift'
    return (
      <div
        key={side}
        className={'kb-key kb-shift-key' + (s ? '' : ' nodata')}
        style={s ? heatStyle(weakness(s, metric, g)) : undefined}
        title={describe(label, s)}
      >
        <span className="kb-main">shift</span>
      </div>
    )
  }

  const space = combine(keyStats, [' '])

  return (
    <div className="heatmap">
      <div className="heatmap-head">
        <h3>Keyboard</h3>
        <Segmented
          small
          label="Metric"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'errors', label: 'Error rate' },
            { value: 'speed', label: 'Slowness' },
          ]}
        />
      </div>
      <div className="kb">
        {ROWS.map((row, i) => (
          <div className="kb-row" key={i} style={{ paddingLeft: i === 3 ? 0 : `${ROW_INDENT[i] * 3}rem` }}>
            {i === 3 && shiftCell('L')}
            {row.map(([b, s]) => keyCell(b, s))}
            {i === 3 && shiftCell('R')}
          </div>
        ))}
        <div className="kb-row" style={{ paddingLeft: '11rem' }}>
          <div
            className={'kb-key kb-space' + (space ? '' : ' nodata')}
            style={space ? heatStyle(weakness(space, metric, g)) : undefined}
            title={describe('space', space)}
          />
        </div>
      </div>
      <div className="legend">
        <span>{metric === 'errors' ? '0% errors' : 'avg speed or faster'}</span>
        <span
          className="legend-bar"
          style={{ background: `linear-gradient(90deg, ${rampColor(0)}, ${rampColor(1)})` }}
        />
        <span>{metric === 'errors' ? '12%+ errors' : '1.8x slower'}</span>
        <span className="legend-nodata">no data</span>
      </div>
    </div>
  )
}
