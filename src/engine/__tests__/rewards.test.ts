import { describe, expect, it } from 'vitest'
import { buildPath } from '../../course/curriculum'
import { emptyCourse, recordRun, targetWpm } from '../../course/lessons'
import {
  DAILY_GOAL_SEC,
  addPractice,
  applyGame,
  emptyRewards,
  grantBadges,
  lessonStars,
  levelOf,
  newBadges,
  runXp,
  streak,
} from '../../game/rewards'

const day = (s: string) => new Date(`${s}T12:00:00`).getTime()

describe('rewards', () => {
  it('weights xp by accuracy and adds bonuses', () => {
    expect(runXp(250, 100)).toBe(50)
    expect(runXp(250, 90)).toBe(41)
    expect(runXp(250, 100, 15)).toBe(65)
    expect(runXp(0, 50)).toBe(1)
  })

  it('maps xp to growing levels', () => {
    expect(levelOf(0)).toEqual({ level: 1, into: 0, span: 50 })
    expect(levelOf(49).level).toBe(1)
    expect(levelOf(50)).toEqual({ level: 2, into: 0, span: 100 })
    expect(levelOf(2250).level).toBe(10)
  })

  it('counts days in a row that met the daily goal', () => {
    let r = emptyRewards()
    for (const d of ['2026-12-20', '2026-12-21', '2026-12-22']) r = addPractice(r, DAILY_GOAL_SEC, day(d))
    r = addPractice(r, 60, day('2026-12-23'))
    // today (23rd) is still open, so the streak of three holds
    expect(streak(r, day('2026-12-23'))).toEqual({ current: 3, best: 3, today: 60 })
    r = addPractice(r, DAILY_GOAL_SEC, day('2026-12-23'))
    expect(streak(r, day('2026-12-23')).current).toBe(4)
    // a missed day breaks it
    expect(streak(r, day('2026-12-25')).current).toBe(0)
    expect(streak(r, day('2026-12-25')).best).toBe(4)
  })

  it('gives stars for passing, clean passing and goal speed', () => {
    const path = buildPath('en')
    const l = path.lessons[30]
    let c = { ...emptyCourse(20), goalWpm: 60 }
    expect(lessonStars(c, path, l)).toBe(0)
    c = recordRun(c, path, l, targetWpm(l, 20), 95)
    expect(lessonStars(c, path, l)).toBe(1)
    c = recordRun(c, path, l, targetWpm(l, 20), 99)
    expect(lessonStars(c, path, l)).toBe(2)
    c = recordRun(c, path, l, targetWpm(l, 60), 99)
    expect(lessonStars(c, path, l)).toBe(3)
  })

  it('keeps game records, flags new bests and adds practice time', () => {
    const g = { game: 'rain' as const, score: 100, chars: 250, accuracy: 100, seconds: 60 }
    const first = applyGame(emptyRewards(), g)
    expect(first.newBest).toBe(false)
    expect(first.rewards.games.rain).toEqual({ best: 100, plays: 1 })
    expect(first.rewards.xp).toBe(50)
    const second = applyGame(first.rewards, { ...g, score: 150 })
    expect(second.newBest).toBe(true)
    expect(second.xp).toBe(60)
    expect(Object.values(second.rewards.days)[0]).toBe(120)
  })

  it('grants each badge once', () => {
    const path = buildPath('en')
    const l = path.lessons[0]
    const course = recordRun(emptyCourse(20), path, l, 50, 100)
    const sessions = [{ wpm: 42, accuracy: 100, chars: 120 }] as never[]
    let rewards = emptyRewards()
    const got = newBadges({ rewards, sessions, course, path }).map((b) => b.id)
    expect(got).toEqual(expect.arrayContaining(['lessons-1', 'flawless', 'wpm-30', 'wpm-40']))
    expect(got).not.toContain('wpm-50')
    rewards = grantBadges(rewards, newBadges({ rewards, sessions, course, path }))
    expect(newBadges({ rewards, sessions, course, path })).toEqual([])
    const game = { game: 'rain' as const, score: 1, chars: 1, accuracy: 100, seconds: 1, extra: { level: 10 } }
    expect(newBadges({ rewards, sessions, course, path, game }).map((b) => b.id)).toContain('rain-10')
  })
})
