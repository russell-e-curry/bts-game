export type Side = 'dev' | 'mgr'

/** A lasting effect a card leaves behind for a number of rounds. */
export interface EffectTemplate {
  name: string
  /** Rounds it lasts, counting the round the card is played in. */
  rounds: number
  /** Added to the owner's card power while active. */
  powerBonus?: number
  /** Damage dealt to the owner's opponent at the end of each round while active. */
  drainOpponent?: number
  /** Short description shown on chips and previews. */
  description: string
}

export type Ability =
  | { kind: 'bonusIfSecond'; amount: number }
  | { kind: 'winsTies' }
  | { kind: 'shieldOnLoss' }
  | { kind: 'healOnWin'; amount: number }
  | { kind: 'selfDamageOnPlay'; amount: number }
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
  drainOpponent: number
}

export interface PlayerState {
  hp: number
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
  /** Total damage each side took this round, lingering drains included. */
  devDamage: number
  mgrDamage: number
  summary: string
}

export interface GameState {
  seed: number
  nextUid: number
  round: number
  leader: Side
  phase: Phase
  players: Record<Side, PlayerState>
  table: Record<Side, CardInstance | null>
  effects: ActiveEffect[]
  /** Newest first. */
  history: RoundRecord[]
  lastRound: RoundRecord | null
  winner: Side | null
}

export type Action =
  | { type: 'play'; side: Side; uid: number }
  | { type: 'managerMove' }
  | { type: 'nextRound' }
  | { type: 'restart'; seed: number }
