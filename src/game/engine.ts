import { CARDS, DECKS, HP_LABEL } from './cards'
import { rand } from './rng'
import { chooseManagerCard } from './ai'
import type { Ability, AbilityKind, Action, CardDef, CardInstance, GameState, RoundRecord, Side } from './types'

export const MAX_HP = 20
export const HAND_SIZE = 5
export const MIN_DAMAGE = 2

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

/**
 * Power the card has if `side` plays it in the current round.
 * Includes the play-second bonus and active lingering effects.
 */
export function effectivePower(s: GameState, side: Side, card: CardInstance): number {
  const def = cardDef(card)
  const second = side !== s.leader
  const bonus = second ? (ability(def, 'bonusIfSecond')?.amount ?? 0) : 0
  return def.power + bonus + effectBonus(s, side)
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

function checkGameOver(d: GameState): boolean {
  const dev = d.players.dev.hp
  const mgr = d.players.mgr.hp
  if (dev > 0 && mgr > 0) return false
  d.phase = 'over'
  // Both at zero on the same round? Management wins ties. HR has spoken.
  d.winner = mgr <= 0 && dev > 0 ? 'dev' : 'mgr'
  return true
}

function hurt(d: GameState, side: Side, amount: number): void {
  d.players[side].hp = Math.max(0, d.players[side].hp - amount)
}

function heal(d: GameState, side: Side, amount: number): void {
  d.players[side].hp = Math.min(MAX_HP, d.players[side].hp + amount)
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
      dev: { hp: MAX_HP, hand: [], drawPile: [], discard: [] },
      mgr: { hp: MAX_HP, hand: [], drawPile: [], discard: [] },
    },
    table: { dev: null, mgr: null },
    effects: [],
    history: [],
    lastRound: null,
    winner: null,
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

  const self = ability(def, 'selfDamageOnPlay')
  if (self) hurt(d, side, self.amount)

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
      drainOpponent: linger.effect.drainOpponent ?? 0,
    })
  }

  if (checkGameOver(d)) return d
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

  const damage: Record<Side, number> = { dev: 0, mgr: 0 }
  const parts: string[] = []

  if (winner) {
    const loser = other(winner)
    const loserDef = loser === 'dev' ? devDef : mgrDef
    const winnerDef = winner === 'dev' ? devDef : mgrDef
    const hit = ability(loserDef, 'shieldOnLoss') ? 0 : Math.max(MIN_DAMAGE, Math.abs(devPower - mgrPower))
    hurt(d, loser, hit)
    damage[loser] += hit
    if (winner === 'dev') parts.push(hit ? `You win. Gary −${hit} patience.` : 'You win, but Gary circled back. No damage.')
    else parts.push(hit ? `Gary wins. You −${hit} sanity.` : 'Gary wins, but it works on your machine.')
    const healOnWin = ability(winnerDef, 'healOnWin')
    if (healOnWin) {
      heal(d, winner, healOnWin.amount)
      parts.push(`${winner === 'dev' ? 'You' : 'Gary'} +${healOnWin.amount} ${HP_LABEL[winner]}.`)
    }
  } else {
    parts.push('Stalemate. Everyone schedules a follow-up.')
  }

  // Lingering effects tick at the end of the round.
  for (const e of d.effects) {
    if (e.drainOpponent > 0) {
      const target = other(e.owner)
      hurt(d, target, e.drainOpponent)
      damage[target] += e.drainOpponent
      parts.push(`${e.name}: ${target === 'dev' ? 'you' : 'Gary'} −${e.drainOpponent}.`)
    }
    e.roundsLeft -= 1
  }
  d.effects = d.effects.filter((e) => e.roundsLeft > 0)

  const record: RoundRecord = {
    round: d.round,
    leader: d.leader,
    dev: devCard,
    mgr: mgrCard,
    devPower,
    mgrPower,
    winner,
    devDamage: damage.dev,
    mgrDamage: damage.mgr,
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
