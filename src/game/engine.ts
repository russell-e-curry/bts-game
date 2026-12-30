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
/** You're burned out when burnout reaches this. */
export const MAX_BURNOUT = 100
/** Burnout each discard costs. */
export const BURNOUT_PER_DISCARD = 10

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

/** The card with this uid, wherever it was played (on the table today, or in the history). */
function cardDefByUid(s: GameState, uid: number): CardDef | null {
  for (const side of ['dev', 'mgr'] as const) {
    const t = s.table[side]
    if (t?.uid === uid) return cardDef(t)
  }
  for (const r of s.history) {
    if (r.dev.uid === uid) return cardDef(r.dev)
    if (r.mgr.uid === uid) return cardDef(r.mgr)
  }
  return null
}

const full = (impact: Impact): Required<Impact> => ({ backlog: impact.backlog ?? 0, debt: impact.debt ?? 0, days: impact.days ?? 0, burnout: impact.burnout ?? 0 })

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
  total.burnout += impact.burnout
}

/** Applies a round's combined change, so the order the cards resolve in doesn't matter. */
function applyImpact(d: GameState, impact: Required<Impact>): void {
  const sp = d.sprint
  sp.backlog = Math.max(0, sp.backlog + impact.backlog)
  sp.debt = Math.min(MAX_DEBT, Math.max(0, sp.debt + impact.debt))
  sp.daysLeft = Math.max(0, sp.daysLeft + impact.days)
  sp.burnout = Math.min(MAX_BURNOUT, Math.max(0, sp.burnout + impact.burnout))
}

/** Ends the game if the sprint is over. Production going down, or burning out, beats shipping on the same day. */
function checkGameOver(d: GameState): boolean {
  const sp = d.sprint
  if (sp.debt >= MAX_DEBT) d.ending = 'outage'
  else if (sp.burnout >= MAX_BURNOUT) d.ending = 'burnout'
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
    leader: 'mgr', // the manager always opens; after that the lead switches every day
    phase: 'lead',
    players: {
      dev: { hand: [], drawPile: [], discard: [] },
      mgr: { hand: [], drawPile: [], discard: [] },
    },
    sprint: { backlog: START_BACKLOG, debt: 0, daysLeft: SPRINT_DAYS, burnout: 0 },
    table: { dev: null, mgr: null },
    effects: [],
    discards: 0,
    eliminated: [],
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

/**
 * The other side's characters an elimination card could hit right now: those on the board, plus one
 * they put on the table today (when you're answering it).
 */
function targetableCharacters(s: GameState, side: Side): CardDef[] {
  const opp = other(side)
  const defs = s.effects
    .filter((e) => e.owner === opp)
    .map((e) => cardDefByUid(s, e.sourceUid))
    .filter((def): def is CardDef => def !== null && def.character)
  const today = s.table[opp]
  if (today && cardDef(today).character) defs.push(cardDef(today))
  return defs
}

/** Whether an elimination card has its target in play: the other side has played that character and it's still there. */
export function eliminationReady(s: GameState, side: Side, card: CardInstance): boolean {
  const target = cardDef(card).eliminates
  if (!target) return true
  const chars = targetableCharacters(s, side)
  return target.kind === 'named' ? chars.some((def) => isNamed(def, target.name)) : chars.length > 0
}

/**
 * Whether `side` may play this card now. An elimination card needs its target in play. If nothing in
 * the hand can be played (only eliminations with no targets), anything can, so the game never gets
 * stuck; an elimination with no target then does nothing.
 */
export function canPlayCard(s: GameState, side: Side, card: CardInstance): boolean {
  if (eliminationReady(s, side, card)) return true
  return !s.players[side].hand.some((c) => eliminationReady(s, side, c))
}

function playCard(state: GameState, side: Side, uid: number): GameState {
  if (whoseTurn(state) !== side) return state
  const idx = state.players[side].hand.findIndex((c) => c.uid === uid)
  if (idx < 0) return state
  if (!canPlayCard(state, side, state.players[side].hand[idx])) return state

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

/** Whether an elimination card's named target means this character (its title, or its "character" field). */
export function isNamed(def: CardDef, name: string): boolean {
  const norm = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase().replace(/^the\s+/, '').replace(/[’']/g, "'") : '')
  const want = norm(name)
  return want !== '' && (norm(def.title) === want || norm(def.data.character) === want)
}

/**
 * Both cards apply in full, eliminations take characters off the board, characters still on the
 * board repeat their changes, and the day ends.
 */
function resolveRound(d: GameState): void {
  const devCard = d.table.dev!
  const mgrCard = d.table.mgr!
  const played = [['dev', devCard], ['mgr', mgrCard]] as const

  const delta: Required<Impact> = { backlog: 0, debt: 0, days: 0, burnout: 0 }
  addImpact(delta, cardDef(devCard).impact)
  addImpact(delta, cardDef(mgrCard).impact)

  // Eliminations come first: a character taken off today doesn't repeat today. They can also catch a
  // character the other side plays today, before it joins the board.
  const eliminated: number[] = []
  const joining = played.filter(([, card]) => cardDef(card).character).map(([side, card]) => ({ side, card }))
  for (const [side, card] of played) {
    const target = cardDef(card).eliminates
    if (!target) continue
    // Candidates: the board, then today's characters (latest last), never your own side's for "latest".
    const onBoard = d.effects.map((e) => ({ side: e.owner, uid: e.sourceUid, def: cardDefByUid(d, e.sourceUid) }))
    const today = joining.map((j) => ({ side: j.side, uid: j.card.uid, def: cardDef(j.card) }))
    const candidates = [...onBoard, ...today].filter((c) => c.def && !eliminated.includes(c.uid))
    const hit =
      target.kind === 'named'
        ? candidates.find((c) => isNamed(c.def!, target.name))
        : candidates.filter((c) => c.side === other(side)).at(-1)
    if (hit) eliminated.push(hit.uid)
  }
  d.effects = d.effects.filter((e) => !eliminated.includes(e.sourceUid))
  d.eliminated.push(...eliminated)

  // Characters still on the board (played on earlier days) repeat their changes at the end of the round.
  for (const e of d.effects) {
    addImpact(delta, full(e.perRound))
    if (e.roundsLeft !== null) e.roundsLeft -= 1
  }
  d.effects = d.effects.filter((e) => e.roundsLeft === null || e.roundsLeft > 0)
  applyImpact(d, delta)

  // A character played today joins the board (unless it was just eliminated): from tomorrow its changes repeat every day.
  for (const { side, card } of joining) {
    if (eliminated.includes(card.uid)) continue
    const def = cardDef(card)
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
    eliminated,
    summary: `Backlog ${sp.backlog} points (${signed(delta.backlog)}), tech debt ${sp.debt}% (${signed(delta.debt)}), burnout ${sp.burnout}% (${signed(delta.burnout)}), ${sp.daysLeft} ${sp.daysLeft === 1 ? 'day' : 'days'} left.`,
  }
  d.history.unshift(record)
  d.lastRound = record
  if (!checkGameOver(d)) d.phase = 'result'
}

/**
 * Trash a card from hand and draw a replacement, on your own turn, as often as you like. It doesn't use
 * your play, but each one adds to your burnout (and can burn you out).
 */
function discardCard(state: GameState, side: Side, uid: number): GameState {
  if (whoseTurn(state) !== side) return state
  const idx = state.players[side].hand.findIndex((c) => c.uid === uid)
  if (idx < 0) return state
  const d = structuredClone(state)
  const p = d.players[side]
  const [card] = p.hand.splice(idx, 1)
  // Draw before the trashed card goes on the discard pile, so it can't come straight back.
  const kept = p.hand.length
  drawUpTo(d, side, HAND_SIZE)
  // The replacement takes the trashed card's place in the hand, so the other cards stay put.
  p.hand.splice(idx, 0, ...p.hand.splice(kept))
  p.discard.push(card)
  if (side === 'dev') {
    d.discards += 1
    d.sprint.burnout = Math.min(MAX_BURNOUT, d.sprint.burnout + BURNOUT_PER_DISCARD)
    checkGameOver(d)
  }
  return d
}

function nextRound(state: GameState): GameState {
  if (state.phase !== 'result') return state
  const d = structuredClone(state)
  for (const side of ['dev', 'mgr'] as const) {
    const card = d.table[side]
    // A character stays on the board instead of going back into the deck; an eliminated one is gone for good.
    const onBoard = card && d.effects.some((e) => e.sourceUid === card.uid)
    const gone = card && d.eliminated.includes(card.uid)
    if (card && !onBoard && !gone) d.players[side].discard.push(card)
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
