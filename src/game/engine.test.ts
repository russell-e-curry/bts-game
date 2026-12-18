import { describe, expect, it } from 'vitest'
import { HAND_SIZE, MAX_HP, createGame, effectivePower, reducer, whoseTurn } from './engine'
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
    expect(s.players.dev.hp).toBe(MAX_HP)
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

describe('resolving a round', () => {
  it('deals the power difference, with a minimum of 2', () => {
    let s = rig(createGame(1), ['refactor'], ['synergy']) // 6 vs 5
    s = mgrPlay(devPlay(s, 'refactor'), 'synergy')
    expect(s.lastRound?.winner).toBe('dev')
    expect(s.players.mgr.hp).toBe(MAX_HP - 2)
  })

  it('gives the +3 bonus only to the card played second', () => {
    let s = rig(createGame(1), ['refactor'], ['pmle']) // 6 vs 6+3
    s = devPlay(s, 'refactor')
    expect(effectivePower(s, 'mgr', s.players.mgr.hand[0])).toBe(9)
    s = mgrPlay(s, 'pmle')
    expect(s.lastRound?.winner).toBe('mgr')
    expect(s.players.dev.hp).toBe(MAX_HP - 3)
  })

  it('lets a shield card lose without taking damage', () => {
    let s = rig(createGame(1), ['wom'], ['deadline'])
    s = mgrPlay(devPlay(s, 'wom'), 'deadline')
    expect(s.lastRound?.winner).toBe('mgr')
    expect(s.players.dev.hp).toBe(MAX_HP)
  })

  it('breaks ties with “wins ties”', () => {
    let s = rig(createGame(1), ['est'], ['synergy']) // 5 vs 5
    s = mgrPlay(devPlay(s, 'est'), 'synergy')
    expect(s.lastRound?.winner).toBe('dev')
  })

  it('applies self-damage when the card is played', () => {
    let s = rig(createGame(1), ['force'], ['synergy'])
    s = devPlay(s, 'force')
    expect(s.players.dev.hp).toBe(MAX_HP - 2)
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

  it('drains the opponent at the end of each round', () => {
    let s = rig(createGame(1), ['wom'], ['status'])
    s = mgrPlay(devPlay(s, 'wom'), 'status') // 3 vs 2+3: Gary wins, shield blocks, drain hits
    expect(s.players.dev.hp).toBe(MAX_HP - 1)
    expect(s.lastRound?.devDamage).toBe(1)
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
