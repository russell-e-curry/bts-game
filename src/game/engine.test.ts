import { describe, expect, it } from 'vitest'
import { CARDS, DECKS } from './catalog'
import { BURNOUT_PER_DISCARD, HAND_SIZE, MAX_DEBT, SPRINT_DAYS, START_BACKLOG, canPlayCard, createGame, reducer, whoseTurn } from './engine'
import { chooseManagerCard } from './ai'
import type { CardDef, GameState, Impact, Side } from './types'

// The real cards come from JSON and change as they're written, so these tests use cards of their own.
function testCard(id: string, side: Side, impact: Impact, character = false, eliminates: CardDef['eliminates'] = null, data: Record<string, unknown> = {}) {
  CARDS[id] = {
    id, side, title: id, text: '', image: '',
    impact: { backlog: impact.backlog ?? 0, debt: impact.debt ?? 0, days: impact.days ?? 0, burnout: impact.burnout ?? 0 },
    character,
    eliminates,
    data,
  }
}
testCard('test/burn', 'dev', { backlog: -8, debt: 10 })
testCard('test/cleanup', 'dev', { debt: -20 })
testCard('test/ship', 'dev', { backlog: -500 })
testCard('test/scope', 'mgr', { backlog: 3 })
testCard('test/rush', 'mgr', { debt: 60 })
testCard('test/deadline', 'mgr', { days: -2 })
testCard('test/intern', 'dev', { backlog: -5, debt: -5 }, true)
testCard('test/nephew', 'mgr', { backlog: 10 }, true, null, { character: "VP's Nephew" })
testCard('test/fire-intern', 'mgr', {}, false, { kind: 'named', name: 'test/intern' })
testCard('test/lunch', 'dev', {}, false, { kind: 'named', name: 'VP’s Nephew' }) // matches the "character" field
testCard('test/reorg', 'dev', {}, false, { kind: 'latest' })
testCard('test/crunch', 'dev', { backlog: -5, burnout: 15 })
testCard('test/meeting', 'mgr', { burnout: 10 }, true)

/** A new game where you lead, for tests that need you to play first. (Real games start with the manager.) */
const devFirst = (seed: number): GameState => ({ ...createGame(seed), leader: 'dev' })

/** Replace both hands with specific cards so a round plays out predictably. */
function rig(s: GameState, dev: string[], mgr: string[]): GameState {
  const d = structuredClone(s)
  const hands: Record<Side, string[]> = { dev, mgr }
  for (const side of ['dev', 'mgr'] as const) {
    d.players[side].hand = hands[side].map((defId) => ({ uid: d.nextUid++, defId }))
  }
  return d
}
const withSprint = (s: GameState, sprint: Partial<GameState['sprint']>): GameState => ({ ...s, sprint: { ...s.sprint, ...sprint } })

const devPlay = (s: GameState, defId: string) =>
  reducer(s, { type: 'play', side: 'dev', uid: s.players.dev.hand.find((c) => c.defId === defId)!.uid })
const mgrPlay = (s: GameState, defId: string) =>
  reducer(s, { type: 'play', side: 'mgr', uid: s.players.mgr.hand.find((c) => c.defId === defId)!.uid })

/** The first card in your hand you're allowed to play. */
const firstPlayable = (s: GameState) => s.players.dev.hand.find((c) => canPlayCard(s, 'dev', c))!

/** Play a whole game with the first playable card in your hand each time. */
function playOut(seed: number): GameState {
  let s = createGame(seed)
  for (let i = 0; i < 500 && s.phase !== 'over'; i++) {
    if (whoseTurn(s) === 'dev') s = reducer(s, { type: 'play', side: 'dev', uid: firstPlayable(s).uid })
    else if (whoseTurn(s) === 'mgr') s = reducer(s, { type: 'managerMove' })
    else s = reducer(s, { type: 'nextRound' })
  }
  return s
}

describe('decks', () => {
  it('builds each side’s deck from its folder, one of each finished card', () => {
    for (const side of ['dev', 'mgr'] as const) {
      expect(DECKS[side].length).toBeGreaterThan(HAND_SIZE)
      expect(new Set(DECKS[side]).size).toBe(DECKS[side].length)
      for (const id of DECKS[side]) {
        expect(CARDS[id].side).toBe(side)
        expect(id.startsWith(side === 'dev' ? 'player/' : 'manager/')).toBe(true)
        expect(CARDS[id].title.toUpperCase().startsWith('TODO')).toBe(false)
      }
    }
  })

  it('reshuffles the discard pile when the draw pile runs out', () => {
    let s = rig(devFirst(7), ['test/burn'], ['test/scope'])
    const total = (side: Side) => {
      const p = s.players[side]
      return p.hand.length + p.drawPile.length + p.discard.length + (s.table[side] ? 1 : 0)
    }
    const before = total('dev')
    // Everything left in your deck goes to the discard pile, so drawing has to reshuffle it.
    s = { ...s, players: { ...s.players, dev: { ...s.players.dev, discard: [...s.players.dev.drawPile], drawPile: [] } } }
    s = reducer(mgrPlay(devPlay(s, 'test/burn'), 'test/scope'), { type: 'nextRound' })
    expect(s.players.dev.hand).toHaveLength(HAND_SIZE)
    expect(s.players.dev.discard).toHaveLength(0)
    expect(total('dev')).toBe(before)
  })
})

describe('setup', () => {
  it('deals a full hand to each side and has the manager lead first', () => {
    const s = createGame(1)
    expect(s.players.dev.hand).toHaveLength(HAND_SIZE)
    expect(s.players.mgr.hand).toHaveLength(HAND_SIZE)
    expect(s.sprint).toEqual({ backlog: START_BACKLOG, debt: 0, daysLeft: SPRINT_DAYS, burnout: 0 })
    expect(whoseTurn(s)).toBe('mgr')
  })

  it('is reproducible from a seed', () => {
    expect(createGame(42)).toEqual(createGame(42))
    expect(playOut(42)).toEqual(playOut(42))
  })
})

describe('turn order', () => {
  it('ignores plays out of turn', () => {
    const s = devFirst(1)
    expect(reducer(s, { type: 'play', side: 'mgr', uid: s.players.mgr.hand[0].uid })).toBe(s)
  })

  it('alternates who leads each day', () => {
    let s = rig(devFirst(1), ['test/burn'], ['test/scope'])
    s = devPlay(s, 'test/burn')
    expect(whoseTurn(s)).toBe('mgr')
    s = mgrPlay(s, 'test/scope')
    expect(s.phase).toBe('result')
    s = reducer(s, { type: 'nextRound' })
    expect(whoseTurn(s)).toBe('mgr')
    expect(s.players.dev.hand).toHaveLength(HAND_SIZE)
  })
})

describe('discarding', () => {
  it('trashes a card and draws a new one, without using your play', () => {
    let s = devFirst(3)
    const card = s.players.dev.hand[0]
    const drawPile = s.players.dev.drawPile.length
    s = reducer(s, { type: 'discard', side: 'dev', uid: card.uid })
    expect(s.players.dev.hand).toHaveLength(HAND_SIZE)
    expect(s.players.dev.hand).not.toContainEqual(card)
    expect(s.players.dev.discard).toContainEqual(card)
    expect(s.players.dev.drawPile).toHaveLength(drawPile - 1)
    expect(whoseTurn(s)).toBe('dev') // still your move
  })

  it('puts the new card where the trashed one was', () => {
    const s = devFirst(3)
    const before = s.players.dev.hand.map((c) => c.uid)
    const after = reducer(s, { type: 'discard', side: 'dev', uid: before[1] }).players.dev.hand.map((c) => c.uid)
    expect(before).not.toContain(after[1])
    expect(after).toEqual([before[0], after[1], ...before.slice(2)])
  })

  it('can be done as often as you like on your turn, for burnout each time', () => {
    let s = devFirst(3)
    for (let i = 1; i <= 3; i++) {
      s = reducer(s, { type: 'discard', side: 'dev', uid: s.players.dev.hand[0].uid })
      expect(s.sprint.burnout).toBe(i * BURNOUT_PER_DISCARD)
      expect(s.discards).toBe(i)
    }
    s = reducer(s, { type: 'play', side: 'dev', uid: firstPlayable(s).uid })
    expect(whoseTurn(s)).toBe('mgr')
    expect(reducer(s, { type: 'discard', side: 'dev', uid: s.players.dev.hand[0].uid })).toBe(s) // not your turn
  })

  it('burns you out at 100%', () => {
    let s = withSprint(devFirst(3), { burnout: 100 - BURNOUT_PER_DISCARD })
    s = reducer(s, { type: 'discard', side: 'dev', uid: s.players.dev.hand[0].uid })
    expect(s.sprint.burnout).toBe(100)
    expect(s.phase).toBe('over')
    expect(s.ending).toBe('burnout')
    expect(s.winner).toBe('mgr')
  })
})

describe('resolving a day', () => {
  it('applies both cards in full and uses up a day', () => {
    let s = withSprint(rig(devFirst(1), ['test/burn'], ['test/scope']), { debt: 5 })
    s = mgrPlay(devPlay(s, 'test/burn'), 'test/scope')
    expect(s.lastRound?.delta).toEqual({ backlog: -8 + 3, debt: 10, days: 0, burnout: 0 })
    expect(s.sprint).toEqual({ backlog: START_BACKLOG - 5, debt: 15, daysLeft: SPRINT_DAYS - 1, burnout: 0 })
  })

  it('keeps tech debt between 0 and 100%', () => {
    let s = withSprint(rig(devFirst(1), ['test/cleanup'], ['test/scope']), { debt: 5 })
    s = mgrPlay(devPlay(s, 'test/cleanup'), 'test/scope')
    expect(s.sprint.debt).toBe(0)
  })

  it('applies changes to the days left', () => {
    let s = rig(devFirst(1), ['test/burn'], ['test/deadline'])
    s = mgrPlay(devPlay(s, 'test/burn'), 'test/deadline')
    expect(s.sprint.daysLeft).toBe(SPRINT_DAYS - 2 - 1)
  })
})

describe('burnout', () => {
  it('changes by the burnout on both cards, and characters repeat it', () => {
    let s = rig(devFirst(1), ['test/crunch'], ['test/meeting'])
    s = mgrPlay(devPlay(s, 'test/crunch'), 'test/meeting')
    expect(s.sprint.burnout).toBe(25)
    s = rig(reducer(s, { type: 'nextRound' }), ['test/cleanup'], ['test/scope'])
    s = whoseTurn(s) === 'dev' ? mgrPlay(devPlay(s, 'test/cleanup'), 'test/scope') : devPlay(mgrPlay(s, 'test/scope'), 'test/cleanup')
    expect(s.sprint.burnout).toBe(35) // the meeting character repeats its +10
  })
})

describe('characters', () => {
  /** Play one more day with harmless cards. */
  const quietDay = (s: GameState) => {
    s = rig(reducer(s, { type: 'nextRound' }), ['test/cleanup'], ['test/scope'])
    return whoseTurn(s) === 'dev' ? mgrPlay(devPlay(s, 'test/cleanup'), 'test/scope') : devPlay(mgrPlay(s, 'test/scope'), 'test/cleanup')
  }

  it('apply once when played, then repeat every later day while on the board', () => {
    let s = withSprint(rig(devFirst(1), ['test/intern'], ['test/nephew']), { debt: 50 })
    s = mgrPlay(devPlay(s, 'test/intern'), 'test/nephew')
    expect(s.lastRound?.delta).toEqual({ backlog: -5 + 10, debt: -5, days: 0, burnout: 0 })
    expect(s.effects.map((e) => e.name).sort()).toEqual(['test/intern', 'test/nephew'])
    s = quietDay(s)
    // The day's cards (cleanup −20% debt, scope +3) plus both characters again.
    expect(s.lastRound?.delta).toEqual({ backlog: 3 - 5 + 10, debt: -20 - 5, days: 0, burnout: 0 })
    s = quietDay(s)
    expect(s.lastRound?.delta).toEqual({ backlog: 3 - 5 + 10, debt: -20 - 5, days: 0, burnout: 0 })
  })

  it('stay on the board instead of going back into the deck', () => {
    let s = rig(devFirst(1), ['test/intern'], ['test/scope'])
    const intern = s.players.dev.hand[0]
    s = reducer(mgrPlay(devPlay(s, 'test/intern'), 'test/scope'), { type: 'nextRound' })
    expect(s.players.dev.discard).not.toContainEqual(intern)
    expect(s.players.dev.drawPile).not.toContainEqual(intern)
    expect(s.effects.find((e) => e.sourceUid === intern.uid)?.roundsLeft).toBeNull()
  })

  it('ordinary cards don’t stay on the board', () => {
    let s = rig(devFirst(1), ['test/burn'], ['test/scope'])
    s = mgrPlay(devPlay(s, 'test/burn'), 'test/scope')
    expect(s.effects).toHaveLength(0)
  })
})

describe('elimination', () => {
  const nextDay = (s: GameState, dev: string, mgr: string) => {
    s = rig(reducer(s, { type: 'nextRound' }), [dev], [mgr])
    return whoseTurn(s) === 'dev' ? mgrPlay(devPlay(s, dev), mgr) : devPlay(mgrPlay(s, mgr), dev)
  }
  const onBoard = (s: GameState) => s.effects.map((e) => e.name).sort()

  it('takes a named character off the board for good, so it stops repeating', () => {
    let s = rig(devFirst(1), ['test/intern'], ['test/scope'])
    s = mgrPlay(devPlay(s, 'test/intern'), 'test/scope')
    const intern = s.history[0].dev
    s = nextDay(s, 'test/cleanup', 'test/fire-intern')
    expect(onBoard(s)).toEqual([])
    expect(s.lastRound?.eliminated).toEqual([intern.uid])
    expect(s.lastRound?.delta).toEqual({ backlog: 0, debt: -20, days: 0, burnout: 0 }) // the intern didn't repeat
    s = reducer(s, { type: 'nextRound' })
    const p = s.players.dev
    expect([...p.hand, ...p.drawPile, ...p.discard]).not.toContainEqual(intern)
  })

  it('matches a target against the character field too', () => {
    let s = rig(devFirst(1), ['test/cleanup'], ['test/nephew'])
    s = mgrPlay(devPlay(s, 'test/cleanup'), 'test/nephew')
    s = nextDay(s, 'test/lunch', 'test/scope')
    expect(onBoard(s)).toEqual([])
  })

  it('catches a character played the same day', () => {
    let s = rig(devFirst(1), ['test/intern'], ['test/fire-intern'])
    s = mgrPlay(devPlay(s, 'test/intern'), 'test/fire-intern')
    expect(onBoard(s)).toEqual([])
    expect(s.eliminated).toEqual([s.history[0].dev.uid])
  })

  it('“latest” takes the other side’s most recent character', () => {
    let s = rig(devFirst(1), ['test/intern'], ['test/nephew'])
    s = mgrPlay(devPlay(s, 'test/intern'), 'test/nephew')
    s = nextDay(s, 'test/reorg', 'test/scope')
    expect(onBoard(s)).toEqual(['test/intern'])
  })

  it('can’t be played until the other side has played its target', () => {
    let s = rig(devFirst(1), ['test/lunch', 'test/burn'], ['test/scope'])
    const lunch = s.players.dev.hand[0]
    expect(canPlayCard(s, 'dev', lunch)).toBe(false)
    expect(reducer(s, { type: 'play', side: 'dev', uid: lunch.uid })).toBe(s)
    // The manager plays the nephew; the next day Team Lunch can be played.
    s = rig(s, ['test/burn'], ['test/nephew'])
    s = mgrPlay(devPlay(s, 'test/burn'), 'test/nephew')
    s = rig(reducer(s, { type: 'nextRound' }), ['test/lunch', 'test/burn'], ['test/scope'])
    expect(canPlayCard(s, 'dev', s.players.dev.hand[0])).toBe(true)
  })

  it('can answer a character played the same day', () => {
    let s = rig(devFirst(1), ['test/intern'], ['test/fire-intern', 'test/scope'])
    expect(canPlayCard(s, 'mgr', s.players.mgr.hand[0])).toBe(false)
    s = devPlay(s, 'test/intern')
    expect(canPlayCard(s, 'mgr', s.players.mgr.hand[0])).toBe(true)
  })

  it('lets anything be played when nothing else can, so the game never gets stuck', () => {
    const s = rig(devFirst(1), ['test/lunch', 'test/reorg'], ['test/scope'])
    expect(s.players.dev.hand.every((c) => canPlayCard(s, 'dev', c))).toBe(true)
  })

  it('the manager never plays an elimination whose target isn’t in play', () => {
    for (let round = 1; round <= 20; round++) {
      const s = { ...rig(devFirst(round), ['test/burn'], ['test/fire-intern', 'test/scope', 'test/rush']), round }
      expect(chooseManagerCard(s)?.defId).not.toBe('test/fire-intern')
    }
  })

  it('does nothing when its target isn’t on the board', () => {
    let s = rig(devFirst(1), ['test/burn'], ['test/fire-intern'])
    s = mgrPlay(devPlay(s, 'test/burn'), 'test/fire-intern')
    expect(s.lastRound?.eliminated).toEqual([])
    expect(s.lastRound?.delta).toEqual({ backlog: -8, debt: 10, days: 0, burnout: 0 })
  })
})

describe('ending the sprint', () => {
  it('ships when the backlog reaches 0', () => {
    let s = rig(devFirst(1), ['test/ship'], ['test/scope'])
    s = mgrPlay(devPlay(s, 'test/ship'), 'test/scope')
    expect(s.phase).toBe('over')
    expect(s.ending).toBe('shipped')
    expect(s.winner).toBe('dev')
  })

  it('goes down when tech debt reaches 100%, even on the day you ship', () => {
    let s = withSprint(rig(devFirst(1), ['test/ship'], ['test/rush']), { debt: MAX_DEBT - 50 })
    s = mgrPlay(devPlay(s, 'test/ship'), 'test/rush')
    expect(s.sprint.debt).toBe(MAX_DEBT)
    expect(s.ending).toBe('outage')
    expect(s.winner).toBe('mgr')
  })

  it('misses the deadline when the days run out', () => {
    let s = withSprint(rig(devFirst(1), ['test/burn'], ['test/scope']), { daysLeft: 1 })
    s = mgrPlay(devPlay(s, 'test/burn'), 'test/scope')
    expect(s.ending).toBe('deadline')
    expect(s.winner).toBe('mgr')
  })

  it('always ends when played out with the real cards', () => {
    for (const seed of [1, 2, 3, 123]) {
      const s = playOut(seed)
      expect(s.phase).toBe('over')
      expect(s.ending).not.toBeNull()
    }
  })
})

describe('manager AI', () => {
  it('plays a card from his hand, the same one every time for the same game', () => {
    const s = devFirst(5)
    const pick = chooseManagerCard({ ...s, phase: 'respond' })
    expect(s.players.mgr.hand).toContainEqual(pick)
    expect(chooseManagerCard({ ...s, phase: 'respond' })).toEqual(pick)
  })
})
