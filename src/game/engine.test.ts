import { describe, expect, it } from 'vitest'
import { HAND_SIZE, SPRINT_DAYS, START_BACKLOG, createGame, effectivePower, reducer, whoseTurn } from './engine'
import { chooseManagerCard } from './ai'
import type { GameState, Side } from './types'

/** Replace both hands with specific cards so a round plays out predictably. */
function rig(s: GameState, dev: string[], mgr: string[]): GameState {
  const d = structuredClone(s)
  const hands: Record<Side, string[]> = { dev, mgr }
  for (const side of ['dev', 'mgr'] as const) {
    d.players[side].hand = hands[side].map((defId) => ({ uid: d.nextUid++, defId }))
  }
  return d
}

const devPlay = (s: GameState, defId: string) =>
  reducer(s, { type: 'play', side: 'dev', uid: s.players.dev.hand.find((c) => c.defId === defId)!.uid })
const mgrPlay = (s: GameState, defId: string) =>
  reducer(s, { type: 'play', side: 'mgr', uid: s.players.mgr.hand.find((c) => c.defId === defId)!.uid })

describe('setup', () => {
  it('deals a full hand to each side and lets you lead first', () => {
    const s = createGame(1)
    expect(s.players.dev.hand).toHaveLength(HAND_SIZE)
    expect(s.players.mgr.hand).toHaveLength(HAND_SIZE)
    expect(s.sprint).toEqual({ backlog: START_BACKLOG, debt: 0, daysLeft: SPRINT_DAYS })
    expect(whoseTurn(s)).toBe('dev')
  })

  it('is reproducible from a seed', () => {
    expect(createGame(42)).toEqual(createGame(42))
  })
})

describe('turn order', () => {
  it('ignores plays out of turn', () => {
    const s = createGame(1)
    const after = reducer(s, { type: 'play', side: 'mgr', uid: s.players.mgr.hand[0].uid })
    expect(after).toBe(s)
  })

  it('alternates who leads each round', () => {
    let s = rig(createGame(1), ['refactor'], ['synergy'])
    s = devPlay(s, 'refactor')
    expect(whoseTurn(s)).toBe('mgr')
    s = mgrPlay(s, 'synergy')
    expect(s.phase).toBe('result')
    s = reducer(s, { type: 'nextRound' })
    expect(s.leader).toBe('mgr')
    expect(whoseTurn(s)).toBe('mgr')
    expect(s.players.dev.hand).toHaveLength(HAND_SIZE)
  })
})

/** Set the sprint to a known state. */
const withSprint = (s: GameState, sprint: Partial<GameState['sprint']>): GameState => ({ ...s, sprint: { ...s.sprint, ...sprint } })

describe('resolving a round', () => {
  it('lands the winner in full and the loser at half, and uses up a day', () => {
    // Refactor (6: backlog −4, debt −20) beats Synergy (5: backlog +2, debt +10).
    let s = withSprint(rig(createGame(1), ['refactor'], ['synergy']), { debt: 20 }) // under 25%: no power penalty
    s = mgrPlay(devPlay(s, 'refactor'), 'synergy')
    expect(s.lastRound?.winner).toBe('dev')
    // −4 + 1 (half of +2) = −3 backlog; −20 + 10 (added debt always lands in full) = −10 debt.
    expect(s.lastRound?.delta).toEqual({ backlog: -3, debt: -10, days: 0 })
    expect(s.sprint).toEqual({ backlog: START_BACKLOG - 3, debt: 10, daysLeft: SPRINT_DAYS - 1 })
  })

  it('gives the +3 bonus only to the card played second', () => {
    let s = rig(createGame(1), ['refactor'], ['pmle']) // 6 vs 6+3
    s = devPlay(s, 'refactor')
    expect(effectivePower(s, 'mgr', s.players.mgr.hand[0])).toBe(9)
    s = mgrPlay(s, 'pmle')
    expect(s.lastRound?.winner).toBe('mgr')
  })

  it('halves the winner when the losing card shields', () => {
    // Works on My Machine (3: backlog −7, shield) loses to Moves the Deadline (7: days −2).
    let s = rig(createGame(1), ['wom'], ['deadline'])
    s = mgrPlay(devPlay(s, 'wom'), 'deadline')
    expect(s.lastRound?.winner).toBe('mgr')
    expect(s.lastRound?.delta).toEqual({ backlog: -3, debt: 0, days: -1 })
    expect(s.sprint.daysLeft).toBe(SPRINT_DAYS - 2) // the shielded card's day, plus the day itself
  })

  it('breaks ties with “wins ties”', () => {
    let s = rig(createGame(1), ['est'], ['synergy']) // 5 vs 5
    s = mgrPlay(devPlay(s, 'est'), 'synergy')
    expect(s.lastRound?.winner).toBe('dev')
  })

  it('takes 1 power off your cards for every 25% tech debt', () => {
    const s = withSprint(rig(createGame(1), ['refactor'], ['synergy']), { debt: 55 })
    expect(effectivePower(s, 'dev', s.players.dev.hand[0])).toBe(6 - 2)
    expect(effectivePower(s, 'mgr', s.players.mgr.hand[0])).toBe(5)
  })
})

describe('lingering effects', () => {
  it('adds power for three rounds, then expires', () => {
    let s = rig(createGame(1), ['tests'], ['synergy'])
    s = devPlay(s, 'tests')
    expect(s.effects).toHaveLength(1)
    expect(effectivePower(s, 'dev', s.table.dev!)).toBe(4) // 3 + 1 from itself
    s = mgrPlay(s, 'synergy')
    expect(s.effects[0].roundsLeft).toBe(2)
    for (let i = 0; i < 2; i++) {
      s = rig(reducer(s, { type: 'nextRound' }), ['so'], ['qq'])
      s = whoseTurn(s) === 'dev'
        ? reducer(devPlay(s, 'so'), { type: 'managerMove' })
        : devPlay(reducer(s, { type: 'managerMove' }), 'so')
      expect(s.phase).toBe('result')
    }
    expect(s.effects).toHaveLength(0)
  })

  it('changes the sprint at the end of each round', () => {
    // Status meetings: +2 backlog each day. Works on My Machine still burns its half.
    let s = rig(createGame(1), ['wom'], ['status'])
    s = mgrPlay(devPlay(s, 'wom'), 'status') // 3 vs 2: you win
    expect(s.lastRound?.delta.backlog).toBe(-7 + 0 + 2) // your −7 in full, half of +1, the meeting
  })
})

describe('ending the sprint', () => {
  it('ships when the backlog reaches 0', () => {
    let s = withSprint(rig(createGame(1), ['phones'], ['qq']), { backlog: 3 })
    s = mgrPlay(devPlay(s, 'phones'), 'qq')
    expect(s.phase).toBe('over')
    expect(s.ending).toBe('shipped')
    expect(s.winner).toBe('dev')
  })

  it('goes down when tech debt reaches 100%, even on the day you ship', () => {
    let s = withSprint(rig(createGame(1), ['force'], ['qq']), { backlog: 3, debt: 80 })
    s = mgrPlay(devPlay(s, 'force'), 'qq')
    expect(s.sprint.debt).toBe(100)
    expect(s.ending).toBe('outage')
    expect(s.winner).toBe('mgr')
  })

  it('misses the deadline when the days run out', () => {
    let s = withSprint(rig(createGame(1), ['wom'], ['qq']), { daysLeft: 1 })
    s = mgrPlay(devPlay(s, 'wom'), 'qq')
    expect(s.ending).toBe('deadline')
    expect(s.winner).toBe('mgr')
  })
})

describe('decks', () => {
  it('reshuffles the discard pile when the draw pile runs out', () => {
    let s = createGame(7)
    for (let i = 0; i < 30 && s.phase !== 'over'; i++) {
      if (whoseTurn(s) === 'dev') s = reducer(s, { type: 'play', side: 'dev', uid: s.players.dev.hand[0].uid })
      else if (whoseTurn(s) === 'mgr') s = reducer(s, { type: 'managerMove' })
      else s = reducer(s, { type: 'nextRound' })
    }
    const p = s.players.dev
    const total = p.hand.length + p.drawPile.length + p.discard.length + (s.table.dev ? 1 : 0)
    expect(total).toBe(15)
  })

  it('always ends with a winner when played out', () => {
    let s = createGame(123)
    for (let i = 0; i < 500 && s.phase !== 'over'; i++) {
      if (whoseTurn(s) === 'dev') s = reducer(s, { type: 'play', side: 'dev', uid: s.players.dev.hand[0].uid })
      else if (whoseTurn(s) === 'mgr') s = reducer(s, { type: 'managerMove' })
      else s = reducer(s, { type: 'nextRound' })
    }
    expect(s.phase).toBe('over')
    expect(s.winner).not.toBeNull()
    expect(s.ending).not.toBeNull()
  })
})

describe('manager AI', () => {
  it('responds with the weakest card that still wins', () => {
    let s = rig(createGame(1), ['refactor'], ['deadline', 'synergy', 'reorg', 'qq']) // needs > 6
    s = devPlay(s, 'refactor')
    // qq played second is 3+3 = 6 (tie, loses), deadline 7 wins and is weaker than reorg 8
    expect(chooseManagerCard(s)?.defId).toBe('deadline')
  })
})
