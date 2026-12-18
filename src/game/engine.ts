import { CARDS, DECKS } from './cards'
import { rand } from './rng'
import { chooseManagerCard } from './ai'
import type { Ability, AbilityKind, Action, CardDef, CardInstance, GameState, Impact, RoundRecord, Side } from './types'

export const HAND_SIZE = 5
/** Story points in the backlog at the start of the sprint. */
export const START_BACKLOG = 30
/** Days in the sprint. Each round is one day. */
export const SPRINT_DAYS = 10
/** Production goes down when tech debt reaches this. */
export const MAX_DEBT = 100
/** Your cards lose 1 power for every this-much tech debt. */
export const DEBT_PER_PENALTY = 25

export const other = (side: Side): Side => (side === 'dev' ? 'mgr' : 'dev')

export function cardDef(card: CardInstance): CardDef {
  const def = CARDS[card.defId]
  if (!def) throw new Error(`Unknown card: ${card.defId}`)
  return def
}

export function ability<K extends AbilityKind>(def: CardDef, kind: K): Extract<Ability, { kind: K }> | undefined {
  return def.abilities.find((a) => a.kind === kind) as Extract<Ability, { kind: K }> | undefined
}

/** Whose move it is, or null when nobody can play. */
export function whoseTurn(s: GameState): Side | null {
  if (s.phase === 'lead') return s.leader
  if (s.phase === 'respond') return other(s.leader)
  return null
}

/** Power bonus a side gets from its active lingering effects. */
export function effectBonus(s: GameState, side: Side): number {
  return s.effects.filter((e) => e.owner === side).reduce((n, e) => n + e.powerBonus, 0)
}

/** Power your cards lose to tech debt: 1 for every 25%. The manager doesn't care. */
export function debtPenalty(s: GameState, side: Side): number {
  return side === 'dev' ? Math.floor(s.sprint.debt / DEBT_PER_PENALTY) : 0
}

/**
 * Power the card has if `side` plays it in the current round.
 * Includes the play-second bonus, active lingering effects and the tech-debt penalty.
 */
export function effectivePower(s: GameState, side: Side, card: CardInstance): number {
  const def = cardDef(card)
  const second = side !== s.leader
  const bonus = second ? (ability(def, 'bonusIfSecond')?.amount ?? 0) : 0
  return Math.max(0, def.power + bonus + effectBonus(s, side) - debtPenalty(s, side))
}

/**
 * The part of a card's impact that lands, given how much of it counts (1 = won, 0.5 = lost or tied).
 * Halves round toward zero. Debt a card adds always lands in full: shortcuts cost you either way.
 */
export function scaleImpact(impact: Impact, factor: number): Required<Impact> {
  const part = (n = 0) => Math.trunc(n * factor) || 0
  const debt = impact.debt ?? 0
  return { backlog: part(impact.backlog), debt: debt > 0 ? debt : part(debt), days: part(impact.days) }
}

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
      dev: { hand: [], drawPile: [], discard: [] },
      mgr: { hand: [], drawPile: [], discard: [] },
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
    for (const def of DECKS[side]) {
      for (let i = 0; i < def.copies; i++) pile.push({ uid: d.nextUid++, defId: def.id })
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
  const def = cardDef(card)

  const linger = ability(def, 'lingering')
  if (linger) {
    d.effects.push({
      uid: d.nextUid++,
      owner: side,
      sourceUid: card.uid,
      name: linger.effect.name,
      description: linger.effect.description,
      roundsLeft: linger.effect.rounds,
      powerBonus: linger.effect.powerBonus ?? 0,
      perRound: linger.effect.perRound ?? {},
    })
  }

  if (d.phase === 'lead') {
    d.phase = 'respond'
    return d
  }
  resolveRound(d)
  return d
}

function resolveRound(d: GameState): void {
  const devCard = d.table.dev!
  const mgrCard = d.table.mgr!
  const devDef = cardDef(devCard)
  const mgrDef = cardDef(mgrCard)
  const devPower = effectivePower(d, 'dev', devCard)
  const mgrPower = effectivePower(d, 'mgr', mgrCard)

  let winner: Side | null = devPower > mgrPower ? 'dev' : mgrPower > devPower ? 'mgr' : null
  if (!winner) {
    const devTies = !!ability(devDef, 'winsTies')
    const mgrTies = !!ability(mgrDef, 'winsTies')
    if (devTies && !mgrTies) winner = 'dev'
    else if (mgrTies && !devTies) winner = 'mgr'
  }

  // The winner's card lands in full (half if the loser shields); the loser's lands at half.
  const factor: Record<Side, number> = { dev: 0.5, mgr: 0.5 }
  if (winner) {
    const loserDef = winner === 'dev' ? mgrDef : devDef
    factor[winner] = ability(loserDef, 'shieldOnLoss') ? 0.5 : 1
  }
  const delta: Required<Impact> = { backlog: 0, debt: 0, days: 0 }
  addImpact(delta, scaleImpact(devDef.impact, factor.dev))
  addImpact(delta, scaleImpact(mgrDef.impact, factor.mgr))

  // Lingering effects tick at the end of the round.
  for (const e of d.effects) {
    addImpact(delta, scaleImpact(e.perRound, 1))
    e.roundsLeft -= 1
  }
  d.effects = d.effects.filter((e) => e.roundsLeft > 0)
  applyImpact(d, delta)

  // The day is over.
  d.sprint.daysLeft = Math.max(0, d.sprint.daysLeft - 1)

  const sp = d.sprint
  const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)
  const parts = [winner === 'dev' ? 'You win the round.' : winner === 'mgr' ? 'The manager wins the round.' : 'Tie: both cards land at half.']
  parts.push(`Backlog ${sp.backlog} points (${signed(delta.backlog)}), tech debt ${sp.debt}% (${signed(delta.debt)}), ${sp.daysLeft} ${sp.daysLeft === 1 ? 'day' : 'days'} left.`)

  const record: RoundRecord = {
    round: d.round,
    leader: d.leader,
    dev: devCard,
    mgr: mgrCard,
    devPower,
    mgrPower,
    winner,
    delta,
    summary: parts.join(' '),
  }
  d.history.unshift(record)
  d.lastRound = record
  if (!checkGameOver(d)) d.phase = 'result'
}

function nextRound(state: GameState): GameState {
  if (state.phase !== 'result') return state
  const d = structuredClone(state)
  for (const side of ['dev', 'mgr'] as const) {
    const card = d.table[side]
    if (card) d.players[side].discard.push(card)
    d.table[side] = null
  }
  d.round += 1
  d.leader = other(d.leader)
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
