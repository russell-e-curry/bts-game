import { CARDS, DECKS } from './catalog'
import { rand } from './rng'
import { chooseManagerCard } from './ai'
import type { Action, CardDef, CardInstance, GameState, Impact, RoundRecord, Side } from './types'

export const HAND_SIZE = 5
/** Story points in the backlog at the start of the sprint. */
export const START_BACKLOG = 100
/** Days in the sprint. Each round is one day. */
export const SPRINT_DAYS = 10
/** Production goes down when tech debt reaches this. */
export const MAX_DEBT = 100

export const other = (side: Side): Side => (side === 'dev' ? 'mgr' : 'dev')

export function cardDef(card: CardInstance): CardDef {
  const def = CARDS[card.defId]
  if (!def) throw new Error(`Unknown card: ${card.defId}`)
  return def
}

/** Whose move it is, or null when nobody can play. */
export function whoseTurn(s: GameState): Side | null {
  if (s.phase === 'lead') return s.leader
  if (s.phase === 'respond') return other(s.leader)
  return null
}

const full = (impact: Impact): Required<Impact> => ({ backlog: impact.backlog ?? 0, debt: impact.debt ?? 0, days: impact.days ?? 0 })

// ---------------------------------------------------------------------------
// Internal helpers. They mutate a draft that the reducer has already cloned.

function random(d: GameState): number {
  const [value, next] = rand(d.seed)
  d.seed = next
  return value
}

function shuffle(d: GameState, cards: CardInstance[]): void {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(random(d) * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
}

function drawUpTo(d: GameState, side: Side, size: number): void {
  const p = d.players[side]
  while (p.hand.length < size) {
    if (p.drawPile.length === 0) {
      if (p.discard.length === 0) return
      p.drawPile = p.discard
      p.discard = []
      shuffle(d, p.drawPile)
    }
    p.hand.push(p.drawPile.pop()!)
  }
}

function addImpact(total: Required<Impact>, impact: Required<Impact>): void {
  total.backlog += impact.backlog
  total.debt += impact.debt
  total.days += impact.days
}

/** Applies a round's combined change, so the order the cards resolve in doesn't matter. */
function applyImpact(d: GameState, impact: Required<Impact>): void {
  const sp = d.sprint
  sp.backlog = Math.max(0, sp.backlog + impact.backlog)
  sp.debt = Math.min(MAX_DEBT, Math.max(0, sp.debt + impact.debt))
  sp.daysLeft = Math.max(0, sp.daysLeft + impact.days)
}

/** Ends the game if the sprint is over. Production going down beats shipping on the same day. */
function checkGameOver(d: GameState): boolean {
  const sp = d.sprint
  if (sp.debt >= MAX_DEBT) d.ending = 'outage'
  else if (sp.backlog <= 0) d.ending = 'shipped'
  else if (sp.daysLeft <= 0) d.ending = 'deadline'
  else return false
  d.phase = 'over'
  d.winner = d.ending === 'shipped' ? 'dev' : 'mgr'
  return true
}

// ---------------------------------------------------------------------------

export function createGame(seed: number): GameState {
  const d: GameState = {
    seed,
    nextUid: 1,
    round: 1,
    leader: 'dev',
    phase: 'lead',
    players: {
      dev: { hand: [], drawPile: [], discard: [], discardedToday: false },
      mgr: { hand: [], drawPile: [], discard: [], discardedToday: false },
    },
    sprint: { backlog: START_BACKLOG, debt: 0, daysLeft: SPRINT_DAYS },
    table: { dev: null, mgr: null },
    effects: [],
    history: [],
    lastRound: null,
    winner: null,
    ending: null,
  }
  for (const side of ['dev', 'mgr'] as const) {
    const pile: CardInstance[] = []
    for (const id of DECKS[side]) {
      pile.push({ uid: d.nextUid++, defId: id })
    }
    shuffle(d, pile)
    d.players[side].drawPile = pile
    drawUpTo(d, side, HAND_SIZE)
  }
  return d
}

function playCard(state: GameState, side: Side, uid: number): GameState {
  if (whoseTurn(state) !== side) return state
  const idx = state.players[side].hand.findIndex((c) => c.uid === uid)
  if (idx < 0) return state

  const d = structuredClone(state)
  const [card] = d.players[side].hand.splice(idx, 1)
  d.table[side] = card

  if (d.phase === 'lead') {
    d.phase = 'respond'
    return d
  }
  resolveRound(d)
  return d
}

/** Both cards apply in full, characters on the board repeat their changes, and the day ends. */
function resolveRound(d: GameState): void {
  const devCard = d.table.dev!
  const mgrCard = d.table.mgr!

  const delta: Required<Impact> = { backlog: 0, debt: 0, days: 0 }
  addImpact(delta, cardDef(devCard).impact)
  addImpact(delta, cardDef(mgrCard).impact)

  // Effects already on the board (characters played on earlier days) tick at the end of the round.
  for (const e of d.effects) {
    addImpact(delta, full(e.perRound))
    if (e.roundsLeft !== null) e.roundsLeft -= 1
  }
  d.effects = d.effects.filter((e) => e.roundsLeft === null || e.roundsLeft > 0)
  applyImpact(d, delta)

  // A character played today joins the board: from tomorrow its changes repeat every day.
  for (const [side, card] of [['dev', devCard], ['mgr', mgrCard]] as const) {
    const def = cardDef(card)
    if (!def.character) continue
    d.effects.push({
      uid: d.nextUid++,
      owner: side,
      sourceUid: card.uid,
      name: def.title,
      description: 'Repeats every day while on the board',
      roundsLeft: null,
      perRound: def.impact,
    })
  }

  // The day is over.
  d.sprint.daysLeft = Math.max(0, d.sprint.daysLeft - 1)

  const sp = d.sprint
  const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)
  const record: RoundRecord = {
    round: d.round,
    leader: d.leader,
    dev: devCard,
    mgr: mgrCard,
    delta,
    summary: `Backlog ${sp.backlog} points (${signed(delta.backlog)}), tech debt ${sp.debt}% (${signed(delta.debt)}), ${sp.daysLeft} ${sp.daysLeft === 1 ? 'day' : 'days'} left.`,
  }
  d.history.unshift(record)
  d.lastRound = record
  if (!checkGameOver(d)) d.phase = 'result'
}

/** Trash a card from hand and draw a replacement. Once a day, on your own turn; it doesn't use your play. */
function discardCard(state: GameState, side: Side, uid: number): GameState {
  if (whoseTurn(state) !== side || state.players[side].discardedToday) return state
  const idx = state.players[side].hand.findIndex((c) => c.uid === uid)
  if (idx < 0) return state
  const d = structuredClone(state)
  const p = d.players[side]
  const [card] = p.hand.splice(idx, 1)
  // Draw before the trashed card goes on the discard pile, so it can't come straight back.
  drawUpTo(d, side, HAND_SIZE)
  p.discard.push(card)
  p.discardedToday = true
  return d
}

function nextRound(state: GameState): GameState {
  if (state.phase !== 'result') return state
  const d = structuredClone(state)
  for (const side of ['dev', 'mgr'] as const) {
    const card = d.table[side]
    // A character stays on the board instead of going back into the deck.
    const onBoard = card && d.effects.some((e) => e.sourceUid === card.uid)
    if (card && !onBoard) d.players[side].discard.push(card)
    d.table[side] = null
  }
  d.round += 1
  d.leader = other(d.leader)
  d.players.dev.discardedToday = false
  d.players.mgr.discardedToday = false
  d.phase = 'lead'
  d.lastRound = null
  drawUpTo(d, 'dev', HAND_SIZE)
  drawUpTo(d, 'mgr', HAND_SIZE)
  return d
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'play':
      return playCard(state, action.side, action.uid)
    case 'discard':
      return discardCard(state, action.side, action.uid)
    case 'managerMove': {
      if (whoseTurn(state) !== 'mgr') return state
      const card = chooseManagerCard(state)
      return card ? playCard(state, 'mgr', card.uid) : state
    }
    case 'nextRound':
      return nextRound(state)
    case 'restart':
      return createGame(action.seed)
  }
}
