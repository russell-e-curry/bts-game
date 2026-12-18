export type Side = 'dev' | 'mgr'

/**
 * A change to the sprint. Signed: backlog −8 burns 8 points, debt +10 adds 10% tech debt,
 * days −1 takes a day off the sprint.
 */
export interface Impact {
  backlog?: number
  debt?: number
  days?: number
}

/** The shared sprint both players fight over. */
export interface Sprint {
  /** Story points left. You win when this reaches 0. */
  backlog: number
  /** Tech debt, 0–100%. Production goes down at 100%. */
  debt: number
  /** Days left in the sprint. Each round is a day; at 0 the deadline is missed. */
  daysLeft: number
}

/** A lasting effect a card leaves behind for a number of rounds. */
export interface EffectTemplate {
  name: string
  /** Rounds it lasts, counting the round the card is played in. */
  rounds: number
  /** Added to the owner's card power while active. */
  powerBonus?: number
  /** Applied to the sprint at the end of each round while active. */
  perRound?: Impact
  /** Short description shown on chips and previews. */
  description: string
}

export type Ability =
  | { kind: 'bonusIfSecond'; amount: number }
  | { kind: 'winsTies' }
  /** If this card loses, the winning card only has half its effect. */
  | { kind: 'shieldOnLoss' }
  | { kind: 'lingering'; effect: EffectTemplate }

export type AbilityKind = Ability['kind']

export interface CardDef {
  id: string
  side: Side
  title: string
  power: number
  /** Rules text, written from the player's point of view. */
  text: string
  flavor: string
  /** What the card does to the sprint: in full if it wins the round, half if it loses or ties. Debt it adds always lands in full. */
  impact: Impact
  /** URL of the card art (public/cards/...). Landscape images work best; they're cropped to fit. */
  image: string
  abilities: Ability[]
  /** How many copies go in the deck. */
  copies: number
}

export interface CardInstance {
  uid: number
  defId: string
}

export interface ActiveEffect {
  uid: number
  owner: Side
  /** uid of the card instance that created it. */
  sourceUid: number
  name: string
  description: string
  roundsLeft: number
  powerBonus: number
  perRound: Impact
}

export interface PlayerState {
  hand: CardInstance[]
  drawPile: CardInstance[]
  discard: CardInstance[]
}

export type Phase = 'lead' | 'respond' | 'result' | 'over'

export interface RoundRecord {
  round: number
  leader: Side
  dev: CardInstance
  mgr: CardInstance
  devPower: number
  mgrPower: number
  winner: Side | null
  /** Net change to the sprint this round, lingering effects included. */
  delta: Required<Impact>
  summary: string
}

export interface GameState {
  seed: number
  nextUid: number
  round: number
  leader: Side
  phase: Phase
  players: Record<Side, PlayerState>
  sprint: Sprint
  table: Record<Side, CardInstance | null>
  effects: ActiveEffect[]
  /** Newest first. */
  history: RoundRecord[]
  lastRound: RoundRecord | null
  winner: Side | null
  /** Why the game ended: you shipped, production went down, or the deadline passed. */
  ending: 'shipped' | 'outage' | 'deadline' | null
}

export type Action =
  | { type: 'play'; side: Side; uid: number }
  | { type: 'managerMove' }
  | { type: 'nextRound' }
  | { type: 'restart'; seed: number }
